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
