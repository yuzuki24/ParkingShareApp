"""音声合成のバックエンド切り替え。

- VOICEVOX_URL が設定されていれば VOICEVOX エンジン(人間に近い自然な声)を使う
  GitHub Actions では公式Dockerイメージ voicevox/voicevox_engine をサービスとして起動している
- 無ければ Open JTalk (機械的な声・ローカル確認用)

VOICEVOX の各キャラクターは利用規約で「VOICEVOX:キャラ名」のクレジット表記が必要。
credit() の戻り値をアップロード時の説明欄に入れている。
"""
from __future__ import annotations

import io
import json
import os
import urllib.parse
import urllib.request

import numpy as np
import soundfile as sf

SR = 48000
URL = os.environ.get("VOICEVOX_URL", "").rstrip("/")
# "キャラ名/スタイル名"。既定は若々しくエネルギッシュな男性声
SPEAKER = os.environ.get("VOICEVOX_SPEAKER", "玄野武宏/ノーマル")
# イケボ調整: 声の高さ(マイナスで低く太く)と抑揚の強さ
PITCH = float(os.environ.get("VOICEVOX_PITCH", "-0.03"))
INTONATION = float(os.environ.get("VOICEVOX_INTONATION", "1.25"))
_speaker_id: int | None = None


def set_speaker(spec: str, pitch: float | None = None, intonation: float | None = None):
    """声を切り替える(サンプル比較用)。"""
    global SPEAKER, _speaker_id, PITCH, INTONATION
    SPEAKER, _speaker_id = spec, None
    if pitch is not None:
        PITCH = pitch
    if intonation is not None:
        INTONATION = intonation


def backend() -> str:
    return "voicevox" if URL else "openjtalk"


def credit() -> str:
    return f"VOICEVOX:{SPEAKER.split('/')[0]}" if URL else ""


def _post(path: str, params: dict, body: bytes | None = None, ctype="application/json"):
    req = urllib.request.Request(f"{URL}{path}?{urllib.parse.urlencode(params)}", data=body or b"",
                                 headers={"Content-Type": ctype}, method="POST")
    return urllib.request.urlopen(req, timeout=120).read()


def _sid() -> int:
    global _speaker_id
    if _speaker_id is None:
        name, _, style = SPEAKER.partition("/")
        speakers = json.load(urllib.request.urlopen(f"{URL}/speakers", timeout=60))
        for s in speakers:
            if s["name"] == name:
                for st in s["styles"]:
                    if not style or st["name"] == style:
                        _speaker_id = st["id"]
                        break
        if _speaker_id is None:
            names = ", ".join(f"{s['name']}/{st['name']}" for s in speakers for st in s["styles"])
            raise SystemExit(f"VOICEVOX_SPEAKER '{SPEAKER}' が見つかりません。候補: {names}")
    return _speaker_id


def synth(text: str, speed: float = 1.0, pitch: float = 0.0, intonation: float = 1.0) -> np.ndarray:
    """text を読み上げた int16 相当の float 配列 (48kHz, mono) を返す。"""
    if not URL:
        import pyopenjtalk
        x, sr = pyopenjtalk.tts(text, speed=speed, half_tone=pitch * 10)
        assert sr == SR
        return x
    sid = _sid()
    q = json.loads(_post("/audio_query", {"text": text, "speaker": sid}))
    q.update(speedScale=speed, pitchScale=PITCH + pitch, intonationScale=intonation,
             prePhonemeLength=0.03, postPhonemeLength=0.05, outputSamplingRate=SR, outputStereo=False)
    wav = _post("/synthesis", {"speaker": sid}, json.dumps(q).encode())
    x, sr = sf.read(io.BytesIO(wav), dtype="int16")
    assert sr == SR, sr
    return x.astype(np.float64)


# ---------- ラップのリズム合わせ / 歌 (VOICEVOX のみ) ----------
def synth_grid(text: str, beat: float, bar: float, pitch: float = 0.0, intonation: float = 1.3,
               max_fill: float = 0.9, grids=(4, 6, 8)) -> tuple[np.ndarray, float, list[str]] | None:
    """1モーラ=1音符になるよう発音の長さをビートの細かい刻み(16分/3連/32分)にそろえる。
    戻り値 (音声, 1音符の長さ秒, 各音符のかな[休符は「、」])。収まらなければ None。"""
    if not URL:
        return None
    sid = _sid()
    q = json.loads(_post("/audio_query", {"text": text, "speaker": sid}))
    slots = []
    for ap in q["accent_phrases"]:
        slots += ap["moras"]
        if ap.get("pause_mora"):
            slots.append(ap["pause_mora"])
    n = len(slots)
    for div in grids:
        slot = beat / div
        if n * slot <= bar * max_fill:
            break
    else:
        return None
    for m in slots:
        c = min(m.get("consonant_length") or 0.0, slot * 0.45) if m.get("consonant") else 0.0
        if m.get("consonant"):
            m["consonant_length"] = c
        m["vowel_length"] = slot - c
    q.update(speedScale=1.0, pitchScale=PITCH + pitch, intonationScale=intonation,
             prePhonemeLength=0.0, postPhonemeLength=0.12, outputSamplingRate=SR, outputStereo=False)
    wav = _post("/synthesis", {"speaker": sid}, json.dumps(q).encode())
    x, sr = sf.read(io.BytesIO(wav), dtype="int16")
    kana = ["、" if m.get("vowel") == "pau" else m["text"] for m in slots]
    return x.astype(np.float64), slot, kana


SING_QUERY_SPEAKER = 6000          # 歌の音程・長さを決めるモデル
FRAME = 256 / 24000                # VOICEVOX の歌のフレーム長(秒)


def sing(notes: list[tuple[str, int | None, float]], beat: float) -> np.ndarray | None:
    """notes = [(かな1文字, MIDI音程 or None=休符, 拍数)] を歌わせる。声は今の話者の歌唱スタイル。"""
    if not URL:
        return None
    name, _, style = SPEAKER.partition("/")
    singer = None
    for s in json.load(urllib.request.urlopen(f"{URL}/singers", timeout=60)):
        if s["name"] == name:
            for st in s["styles"]:
                if st.get("type") == "frame_decode" and (st["name"] == style or singer is None):
                    singer = st["id"]
    if singer is None:
        return None
    score, t_acc, f_acc = [{"key": None, "frame_length": 8, "lyric": ""}], 0.0, 0
    for kana, key, beats in notes:
        t_acc += beats * beat
        fl = round(t_acc / FRAME) - f_acc          # 累積で丸めてビートからずれないように
        f_acc += fl
        score.append({"key": key, "frame_length": fl, "lyric": kana if key is not None else ""})
    score.append({"key": None, "frame_length": 8, "lyric": ""})
    q = json.loads(_post("/sing_frame_audio_query", {"speaker": SING_QUERY_SPEAKER},
                         json.dumps({"notes": score}).encode()))
    q["outputSamplingRate"] = SR
    q["outputStereo"] = False
    wav = _post("/frame_synthesis", {"speaker": singer}, json.dumps(q).encode())
    x, sr = sf.read(io.BytesIO(wav), dtype="int16")
    return x.astype(np.float64)[int(8 * FRAME * SR):]   # 先頭の休符ぶんを削って拍頭に合わせる
