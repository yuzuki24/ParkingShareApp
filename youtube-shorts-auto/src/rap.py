"""ラップ形式のショートを生成する ("format": "rap" のエピソード)。

- 1行 = 1小節。歌詞の行頭を小節の頭(ダウンビート)に合わせ、小節に収まる速さで読み上げる
- ビートは beat.py で合成したオリジナル
- 歌詞の {…} で囲んだ部分(韻)をアクセント色で表示
- 背景は拍ごとに小さくズームが跳ねる(ビートに同期)
"""
from __future__ import annotations

import json
import re
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from PIL import ImageDraw

import beat as beatmod
import render as R
import tts

SR = 48000
FIT = 0.86          # 1小節のうち声が占める最大の割合
SPEED_MIN, SPEED_MAX = 0.95, 2.0


def frames_per_beat(bpm: float) -> int:
    """1拍が整数フレームになるようにBPMを丸める(映像と音のズレ防止)。"""
    return max(1, round(60.0 / bpm * R.FPS))


def plain(line: str) -> str:
    return line.replace("{", "").replace("}", "")


def highlight_mask(line: str) -> list[bool]:
    mask, on = [], False
    for ch in line:
        if ch == "{":
            on = True
        elif ch == "}":
            on = False
        else:
            mask.append(on)
    return mask


# ---------- 声 ----------
ADLIBS = ["イェー", "ヤー", "オーケー", "レッツゴー", "アー", "ブーン"]
_adlib_cache: dict = {}


def adlib(word: str) -> np.ndarray:
    """合いの手(洋楽ラップっぽい掛け声)。少し高め・速めで小さく重ねる。"""
    key = (tts.SPEAKER, word)
    if key not in _adlib_cache:
        _adlib_cache[key] = tts.synth(word, 1.4, 0.06, 1.6)
    return _adlib_cache[key]


def rap_voice(lines: list[str], bar: float, wav: Path, adlibs: bool = False) -> list[tuple[float, float]]:
    """各行を小節頭に置いた声トラックを作る。戻り値は各行の(開始,終了)秒。
    adlibs=True なら、行の後ろに空きがある小節に合いの手を入れる。"""
    total = (len(lines) + 1) * bar + 1.0   # 締めの1小節ぶんも無音で確保
    buf = np.zeros(int(total * SR))
    spans = []
    for i, line in enumerate(lines):
        text = plain(line)
        pitch = 0.04 if i % 2 else 0.0          # 行ごとに少し上げ下げしてフロウを付ける
        x = tts.synth(text, 1.1, pitch, tts.INTONATION)
        fit = 0.76 if adlibs else FIT     # 合いの手ありは少し速いフロウにして隙間を作る
        need = (len(x) / SR) / (bar * fit) * 1.1
        speed = float(np.clip(need, SPEED_MIN, SPEED_MAX))
        if abs(speed - 1.1) > 0.02:
            x = tts.synth(text, speed, pitch, tts.INTONATION)
        for _ in range(3):   # 速さと長さは比例しないので、収まるまで詰め直す
            if len(x) / SR <= bar * fit or speed >= SPEED_MAX:
                break
            speed = min(SPEED_MAX, speed * (len(x) / SR) / (bar * fit) * 1.02)
            x = tts.synth(text, speed, pitch, tts.INTONATION)
        dur = len(x) / SR
        if dur > bar * 0.98:
            print(f"  ! 行が長すぎます({dur:.2f}s > 小節{bar:.2f}s): {text}")
        start = i * bar
        a = int(start * SR)
        buf[a:a + len(x)] += x
        if adlibs:
            ad = adlib(ADLIBS[i % len(ADLIBS)])
            room = bar - dur - 0.08
            n_ad = getattr(rap_voice, "n_ad", 0)
            if room >= len(ad) / SR:
                rap_voice.n_ad = n_ad + 1
                b0 = int((start + bar - len(ad) / SR - 0.04) * SR)
                buf[b0:b0 + len(ad)] += ad * 0.55
        spans.append((start, start + bar))
    sf.write(wav, buf.astype(np.int16), SR)
    return spans


# ---------- 文字 ----------
def lyric_png(line: str, accent, path: Path):
    im, d = R.rgba_canvas()
    text, mask = plain(line), highlight_mask(line)
    lines = R.balanced_wrap(text, 11)
    f = R.font(84, "Black")
    lh = int(84 * 1.3)
    y = 1160 - (len(lines) - 1) * lh // 2
    k = 0  # text 中の位置
    for row in lines:
        x = (R.W - d.textlength(row, font=f)) / 2
        for ch in row:
            while k < len(text) and text[k] != ch:  # 折り返しで落ちた空白などを読み飛ばす
                k += 1
            hl = k < len(mask) and mask[k]
            d.text((x, y), ch, font=f, fill=(accent if hl else (255, 255, 255)) + (255,),
                   stroke_width=10, stroke_fill=(0, 0, 0))
            x += d.textlength(ch, font=f)
            k += 1
        y += lh
    im.save(path)


def note_png(text: str, accent, path: Path, top: int = 790):
    """場面ごとの解説パネル(大きなキーワードの下)。歌詞だけでは伝えきれない仕組み・数字・出典を出す。"""
    im, d = R.rgba_canvas()
    f = R.font(50, "Bold")
    lines = R.balanced_wrap(text, 17)[:3]
    lh = int(50 * 1.35)
    w = max(d.textlength(l, font=f) for l in lines)
    x0, x1 = (R.W - w) / 2 - 34, (R.W + w) / 2 + 34
    y1 = top + len(lines) * lh + 36
    d.rounded_rectangle((x0, top, x1, y1), radius=28, fill=(10, 10, 14, 200))
    d.rounded_rectangle((x0, top, x0 + 12, y1), radius=6, fill=accent + (255,))
    R.text_block(d, lines, f, top + 16, (255, 255, 255, 255), spacing=1.35)
    im.save(path)


def cta_png(text: str, path: Path, top: int = 1350):
    """最後の場面だけに出す登録の案内(声は入れない)。ショートの下部UIにかからない高さに置く。"""
    im, d = R.rgba_canvas()
    f = R.font(52, "Black")
    w = d.textlength(text, font=f)
    x0, x1 = (R.W - w) / 2 - 44, (R.W + w) / 2 + 44
    d.rounded_rectangle((x0, top, x1, top + 96), radius=48, fill=(230, 33, 23, 235))
    R.text_block(d, [text], f, top + 14, (255, 255, 255, 255))
    im.save(path)


def karaoke_png(line: str, toks: list[str], k: int, accent, path: Path):
    """k番目の言葉を今歌っている状態の歌詞画像。歌い終えた言葉は白、これからの言葉は半透明。"""
    im, d = R.rgba_canvas()
    text = plain(line)
    owner, ti, used = [], 0, 0
    for ch in text:                       # 文字→言葉 の対応
        if ch in " \u3000":
            owner.append(ti if used else max(0, ti - 1))
            continue
        while ti < len(toks) and used >= len(toks[ti].replace(" ", "").replace("\u3000", "")):
            ti, used = ti + 1, 0
        owner.append(min(ti, len(toks) - 1))
        used += 1
    lines = R.balanced_wrap(text, 11)
    f = R.font(88, "Black")
    lh = int(88 * 1.3)
    y = 1150 - (len(lines) - 1) * lh // 2
    pos = 0
    for row in lines:
        x = (R.W - d.textlength(row, font=f)) / 2
        for ch in row:
            while pos < len(text) and text[pos] != ch:
                pos += 1
            o = owner[pos] if pos < len(owner) else len(toks)
            if o < k:
                col, sw = (255, 255, 255, 255), 10
            elif o == k:
                col, sw = accent + (255,), 12
            else:
                col, sw = (255, 255, 255, 105), 8
            d.text((x, y), ch, font=f, fill=col, stroke_width=sw, stroke_fill=(0, 0, 0, 255 if o <= k else 120))
            x += d.textlength(ch, font=f)
            pos += 1
        y += lh
    im.save(path)


# ---------- 映像 ----------
def scene_video(ep, sc, idx, total, theme, td: Path, used, credits, bars: int, fpb: int,
                spans: list[tuple[float, float]], hype: bool = False, timing: list | None = None) -> Path:
    accent = theme[2]
    beat_s = fpb / R.FPS
    frames = bars * 4 * fpb
    dur = frames / R.FPS
    R.header_png(ep, accent, idx, total, td / f"h{idx}.png")
    R.keyword_png(sc.get("big", ""), accent, td / f"k{idx}.png")
    lyr = []        # (画像, 表示開始, 表示終了, 跳ねるか)
    for j, line in enumerate(sc["lines"]):
        a, b = spans[j]
        tm = timing[j] if timing and j < len(timing) else None
        if tm:
            toks = [t for t, _ in tm]
            starts = [a + s_ for _, s_ in tm] + [b]
            if starts[0] > a + 0.01:
                p = td / f"l{idx}_{j}_pre.png"
                karaoke_png(line, toks, -1, accent, p)
                lyr.append((p, a, starts[0], True))
            for k in range(len(toks)):
                p = td / f"l{idx}_{j}_{k}.png"
                karaoke_png(line, toks, k, accent, p)
                lyr.append((p, starts[k], starts[k + 1], k == 0 and starts[0] <= a + 0.01))
        else:
            p = td / f"l{idx}_{j}.png"
            lyric_png(line, accent, p)
            lyr.append((p, a, b, True))

    bg = R.find_background(sc.get("bg", ""), used, sc.get("photo", ""), sc.get("video", ""))
    amp = 0.05 if hype else 0.025                 # サビは強めに跳ねる
    pulse = f"(1+{amp}*exp(-mod(on,{fpb})/3))"   # 拍頭で一瞬ズーム
    inputs: list = []
    if bg and bg.kind == "video":
        credits.append(bg.credit)
        inputs += ["-stream_loop", "-1", "-i", bg.path]
        base = (f"[0:v]fps={R.FPS},scale={R.W}:{R.H}:force_original_aspect_ratio=increase,"
                f"crop={R.W}:{R.H},setsar=1,eq=brightness=-0.05:saturation=1.1,"
                f"zoompan=z='{pulse}*if(mod(floor(on/{2 * fpb}),2),1.12,1.0)':"
                f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={R.W}x{R.H}:fps={R.FPS}[bg]")
    else:
        if bg:
            credits.append(bg.credit)
            src = bg.path
        else:
            src = td / f"g{idx}.png"
            R.gradient_png(theme, src)
        sign = 1 if idx % 2 == 0 else -1
        # 半小節ごとに「寄り」と「引き」を切り替えて、カットが変わったように見せる
        half = 2 * fpb
        cut = f"if(mod(floor(on/{half}),2),1.18,1.0)"
        shift = f"if(mod(floor(on/{half}),2),{-sign}*(iw-iw/zoom)*0.22,0)"
        inputs += ["-loop", "1", "-framerate", R.FPS, "-i", src]
        base = (f"[0:v]scale={int(R.W*1.5)}:{int(R.H*1.5)}:force_original_aspect_ratio=increase,"
                f"crop={int(R.W*1.5)}:{int(R.H*1.5)},setsar=1,eq=brightness=-0.05:saturation=1.1,"
                f"zoompan=z='(1.0+0.10*on/{frames})*{pulse}*{cut}':"
                f"x='(iw-iw/zoom)/2+{sign}*(iw-iw/zoom)/2*(on/{frames}-0.5)+{shift}':"
                f"y='(ih-ih/zoom)/2':d=1:s={R.W}x{R.H}:fps={R.FPS}[bg]")
    inputs += ["-loop", "1", "-i", td / f"h{idx}.png", "-loop", "1", "-i", td / f"k{idx}.png"]
    note = sc.get("note", "")
    if note:
        note_png(note, accent, td / f"n{idx}.png", 790 if len(sc.get("big", "")) <= 7 else 900)
        inputs += ["-loop", "1", "-i", td / f"n{idx}.png"]
    cta = sc.get("cta", "")
    if cta:
        cta_png(cta, td / f"cta{idx}.png")
        inputs += ["-loop", "1", "-i", td / f"cta{idx}.png"]
    first_lyr = 3 + bool(note) + bool(cta)
    for p, *_ in lyr:
        inputs += ["-loop", "1", "-i", p]
    fl = [base,
          "[2:v]format=rgba,fade=in:st=0:d=0.2:alpha=1[kw]",
          "[bg][1:v]overlay=0:0[v0]",
          f"[v0][kw]overlay=x=0:y='if(lt(t,0.2),50*(1-t/0.2),0)'[v1]"]
    last = "v1"
    if note:
        fl += ["[3:v]format=rgba,fade=in:st=0.25:d=0.25:alpha=1[nt]", "[v1][nt]overlay=0:0[v1n]"]
        last = "v1n"
    if cta:
        ci = 3 + bool(note)
        fl += [f"[{ci}:v]format=rgba,fade=in:st=0.6:d=0.3:alpha=1[ct]",
               f"[{last}][ct]overlay=x=0:y='if(lt(t,0.9),0,-12*abs(sin((t-0.9)*5)))'[vct]"]
        last = "vct"
    for j, (_, a, b, bounce) in enumerate(lyr):
        # 行が出る瞬間に下から跳ねる
        y = f"if(lt(t-{a:.3f},0.12),36*(1-(t-{a:.3f})/0.12),0)" if bounce else "0"
        fl.append(f"[{last}][{first_lyr + j}:v]overlay=x=0:y='{y}'"
                  f":enable='between(t,{a:.3f},{b - 0.001:.3f})'[c{j}]")
        last = f"c{j}"
    # 拍頭で白く一瞬フラッシュ(小節頭のみ)
    every = fpb if hype else 4 * fpb              # サビは毎拍フラッシュ
    fl.append(f"[{last}]eq=brightness='0.07*exp(-mod(n,{every})/2)':eval=frame,format=yuv420p[out]")
    out = td / f"s{idx}.mp4"
    R.ffmpeg(*inputs, "-filter_complex", ";".join(fl), "-map", "[out]", "-frames:v", frames,
             "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-r", R.FPS, "-an", out)
    return out


def mix_audio(voice_wav: Path, beat_wav: Path, total: float, out: Path):
    """ボーカル処理とビートのミックス。
    低域カット→こもり除去→胸の響き(イケボの太さ)→輪郭→コンプ→軽い歪み→左右ダブル→短い残響、
    声が出ている間はビートを自動で下げる。"""
    R.ffmpeg("-i", voice_wav, "-i", beat_wav, "-filter_complex",
             "[0:a]highpass=f=80,equalizer=f=160:t=q:w=1.0:g=1.5,equalizer=f=320:t=q:w=1.2:g=-2,"
             "equalizer=f=2800:t=q:w=1.2:g=2.5,equalizer=f=10000:t=h:w=3000:g=1.5,deesser=i=0.3,"
             "acompressor=threshold=-18dB:ratio=3:attack=8:release=120:makeup=3,"
             "aformat=channel_layouts=stereo,"
             "aecho=0.9:0.25:61|113|167:0.06|0.045|0.03,volume=1.6,asplit=2[vo1][vo2];"
             "[1:a]aformat=channel_layouts=stereo,volume=0.36[b];"
             "[b][vo1]sidechaincompress=threshold=0.04:ratio=4:attack=8:release=180[bd];"
             "[bd][vo2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.2:LRA=9,"
             f"afade=t=out:st={total - 0.05:.3f}:d=0.05[a]",
             "-map", "[a]", "-t", f"{total:.3f}", "-c:a", "aac", "-b:a", "192k", "-ar", SR, "-ac", 2, out)


def render_rap(ep: dict, ep_path: Path, out_dir: Path, suffix: str = "") -> Path:
    if ep.get("voice") and tts.URL and not suffix:
        v = ep["voice"]
        tts.set_speaker(v["speaker"], v.get("pitch"), v.get("intonation"))
    theme = R.THEMES[int(ep.get("id", 0)) % len(R.THEMES)]
    fpb = frames_per_beat(ep.get("bpm", 90))
    bar = 4 * fpb / R.FPS
    bpm = 60.0 * R.FPS / fpb
    all_lines = [l for sc in ep["scenes"] for l in sc["lines"]]
    bars = len(all_lines)
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{ep_path.stem}{suffix}.mp4"
    used: set = set()
    credits: list[str] = []
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        # 音: ビート + 声
        voice_wav, beat_wav, mix = td / "voice.wav", td / "beat.wav", td / "mix.m4a"
        rap_voice(all_lines, bar, voice_wav, ep.get("adlibs", False))
        sf.write(beat_wav, beatmod.make_beat(bpm, bars + 1, int(ep.get("id", 0)), ep.get("beat", "boombap")), SR)
        total = (bars + 1) * bar
        mix_audio(voice_wav, beat_wav, total, mix)
        # 映像: シーンごと(小節単位)
        parts, k = [], 0
        for i, sc in enumerate(ep["scenes"]):
            n = len(sc["lines"])
            spans = [(j * bar, (j + 1) * bar) for j in range(n)]
            parts.append(scene_video(ep, sc, i, len(ep["scenes"]), theme, td, used, credits, n, fpb, spans))
            k += n
        # 最後の1小節: ビートの締め。最後のシーンの最終フレームを伸ばす代わりに同じシーン画像を使う
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        video = td / "video.mp4"
        R.ffmpeg("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video)
        R.ffmpeg("-i", video, "-i", mix, "-filter_complex",
                 f"[0:v]tpad=stop_mode=clone:stop_duration={bar:.3f}[v]",
                 "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                 "-c:a", "copy", "-shortest", "-movflags", "+faststart", out)
    if tts.credit():
        credits.append(tts.credit())
    uniq = list(dict.fromkeys(credits))
    out.with_suffix(".credits.txt").write_text("\n".join(uniq) + ("\n" if uniq else ""), encoding="utf-8")
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
    if dur > 59:
        raise SystemExit(f"{out}: {dur:.1f}秒。ショートは60秒以内に収めてください")
    print(f"rendered RAP {out} ({dur:.1f}s, {bars} bars @ {bpm:.0f}bpm)")
    return out


# ---------- 曲構成 (イントロ=サビ → ヴァース → サビ → ヴァース → サビ でループ) ----------
# チャンネル共通の耳に残るフレーズ「なぜなぜ なぜなぜ」(8分音符, Amキー)
HOOK_SING = [("な", 76, .5), ("ぜ", 72, .5), ("な", 76, .5), ("ぜ", 72, .5),
             ("な", 76, .5), ("ぜ", 74, .5), ("な", 72, .5), ("ぜ", 69, .5)]
HOOK_SING_TEXT = "{なぜなぜ なぜなぜ}"


def song_plan(ep: dict) -> list[dict]:
    """セグメント(画面の単位)の並び。各 bars は (種類, 歌詞, ビートの展開)。"""
    sc = ep["scenes"]
    hook_line = ep["hook"]

    def hook(vis: dict, first: bool) -> dict:
        return {"hype": True, "sc": {"big": "なぜ？なぜ？", "photo": vis.get("photo", ""), "video": vis.get("video", ""), "bg": vis.get("bg", ""),
                                     "lines": [HOOK_SING_TEXT, hook_line]},
                "bars": [("sing", HOOK_SING_TEXT, "hook_a" if first else "hook"), ("rap", hook_line, "hook")]}

    def verse(scenes: list[dict], last_prehook: bool) -> list[dict]:
        out = []
        for i, x in enumerate(scenes):
            bars = [("rap", l, "verse") for l in x["lines"]]
            if last_prehook and i == len(scenes) - 1:
                bars[-1] = (bars[-1][0], bars[-1][1], "prehook")
            out.append({"hype": False, "sc": x, "bars": bars})
        return out

    if ep.get("answer"):
        # v2: 繰り返しを減らした構成。サビ(問い) → 8場面の解説を一気に → 答えのまとめ(ループで頭へ)
        intro = hook(sc[0], True)
        intro["sc"]["big"] = ep.get("teaser") or ep.get("intro_big", "なぜ？")
        if ep.get("intro_video"):
            intro["sc"]["video"] = ep["intro_video"]
        last = sc[-1]
        outro = {"hype": True,
                 "sc": {"big": ep.get("answer_big", "答え"), "note": ep.get("answer_note", ""),
                        "photo": last.get("photo", ""), "video": ep.get("answer_video") or last.get("video", ""),
                        "bg": last.get("bg", ""),
                        "lines": [HOOK_SING_TEXT, ep["answer"]],
                        "cta": ep.get("cta", "登録で毎日ひとつ賢くなる")},
                 "bars": [("sing", HOOK_SING_TEXT, "hook"), ("rap", ep["answer"], "hook")]}
        if ep.get("tight"):
            # v3(短尺): 「なぜなぜ」のジングルを外し、1小節目から問いを言う。答えも1小節。約37秒(6場面)
            intro["sc"]["lines"] = [hook_line]
            intro["bars"] = [("rap", hook_line, "hook_a")]
            outro["sc"]["lines"] = [ep["answer"]]
            outro["bars"] = [("rap", ep["answer"], "hook")]
        return [intro] + verse(sc, True) + [outro]
    return ([hook(sc[0], True)] + verse(sc[0:4], True) + [hook(sc[3], False)]
            + verse(sc[4:], True) + [hook(sc[0], False)])


SMALL = set("ャュョァィゥェォヮ")


def mora_count(tok: str) -> int:
    import pyopenjtalk
    k = pyopenjtalk.g2p(tok, kana=True)
    return max(1, sum(1 for c in k if c not in SMALL and c not in "、。？！?! 　"))


def token_times(text: str, starts: list[float], kana: list[str]) -> list[tuple[str, float]]:
    """カラオケ表示用: 文節ごとの歌い出し時刻(小節頭からの秒)。"""
    toks = R.tokens(text)
    out, i = [], 0
    for tok in toks:
        while i < len(kana) and kana[i] == "、":
            i += 1
        out.append((tok, starts[min(i, len(starts) - 1)]))
        i += mora_count(tok)
    return out


def song_voice(plan: list[dict], beat: float, wav: Path, adlibs: bool) -> None:
    bar = 4 * beat
    flat = [b for seg in plan for b in seg["bars"]]
    bar_index = []
    for seg in plan:
        seg["timing"] = [None] * len(seg["bars"])
        bar_index += [(seg, j) for j in range(len(seg["bars"]))]
    buf = np.zeros(int((len(flat) + 1) * bar * SR))

    def put(x, t, g=1.0):
        a = int(t * SR)
        n = min(len(x), len(buf) - a)
        buf[a:a + n] += x[:n] * g

    sung = tts.sing(HOOK_SING, beat)
    for i, (kind, line, sec) in enumerate(flat):
        t0 = i * bar
        seg_bar = bar_index[i]
        if kind == "sing":
            seg_bar[0]["timing"][seg_bar[1]] = [(c, k * beat) for k, c in enumerate(["なぜ", "なぜ", "なぜ", "なぜ"])]
            if sung is not None:
                put(sung, t0)
            else:
                put(tts.synth("なぜなぜ、なぜなぜ", 1.2), t0)
            continue
        text = plain(line)
        pitch = 0.04 if i % 2 else 0.0
        r = tts.synth_grid(text, beat, bar, pitch, tts.INTONATION)
        if r is None:   # Open JTalk など: 従来の速さ合わせ
            x = tts.synth(text, 1.2, pitch, tts.INTONATION)
            x = x[: int(bar * 0.95 * SR)]
        else:
            x = r[0]
            seg_bar[0]["timing"][seg_bar[1]] = token_times(text, r[1], r[2])
        put(x, t0)
        dur = len(x) / SR
        # 韻(行末の {…})に声を重ねて強調
        mask = highlight_mask(line)
        if any(mask):                              # 韻は少しだけ強く(声は重ねない)
            ratio = sum(mask) / max(1, len(mask))
            tail = int(len(x) * min(0.6, ratio + 0.05))
            put(x[-tail:], t0 + dur - tail / SR, 0.18)
        if sec == "hook":                          # サビの行は高めの声も重ねる
            r2 = tts.synth_grid(text, beat, bar, pitch + 0.05, tts.INTONATION * 1.1)
            if r2 is not None:
                put(r2[0], t0, 0.25)
        if adlibs and sec == "verse":
            ad = adlib(ADLIBS[i % len(ADLIBS)])
            if bar - dur - 0.06 >= len(ad) / SR:
                put(ad, t0 + bar - len(ad) / SR - 0.03, 0.55)
    sf.write(wav, np.clip(buf, -32767, 32767).astype(np.int16), SR)


def render_song(ep: dict, ep_path: Path, out_dir: Path, suffix: str = "") -> Path:
    if ep.get("voice") and tts.URL and not suffix:
        v = ep["voice"]
        tts.set_speaker(v["speaker"], v.get("pitch"), v.get("intonation"))
    theme = R.THEMES[int(ep.get("id", 0)) % len(R.THEMES)]
    fpb = frames_per_beat(ep.get("bpm", 90))
    beat = fpb / R.FPS
    bar = 4 * beat
    bpm = 60.0 / beat
    plan = song_plan(ep)
    sections = [b[2] for seg in plan for b in seg["bars"]]
    bars = len(sections)
    total = bars * bar
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{ep_path.stem}{suffix}.mp4"
    used: set = set()
    credits: list[str] = []
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        voice_wav, beat_wav, mix = td / "voice.wav", td / "beat.wav", td / "mix.m4a"
        song_voice(plan, beat, voice_wav, ep.get("adlibs", True))
        bt = beatmod.make_beat(bpm, bars + 1, int(ep.get("id", 0)), "trap", sections + ["hook_a"])
        t_seg = 0.0
        for seg in plan[:-1]:                      # 場面の切り替わりに「シュッ」
            t_seg += len(seg["bars"]) * bar
            beatmod.add(bt, beatmod.whoosh(), t_seg - 0.3, 0.9)
        sf.write(beat_wav, bt, SR)
        mix_audio(voice_wav, beat_wav, total + 0.6, mix)
        parts = []
        for i, seg in enumerate(plan):
            n = len(seg["bars"])
            spans = [(j * bar, (j + 1) * bar) for j in range(n)]
            parts.append(scene_video(ep, seg["sc"], i, len(plan), theme, td, used, credits, n, fpb,
                                     spans, hype=seg["hype"], timing=seg.get("timing")))
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        video = td / "video.mp4"
        R.ffmpeg("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video)
        # 最後はフェードせずにサビで終わる → ショートのループ再生で頭のサビへそのまま戻る
        R.ffmpeg("-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "copy",
                 "-t", f"{total:.3f}", "-movflags", "+faststart", out)
    if tts.credit():
        credits.append(tts.credit())
    uniq = list(dict.fromkeys(credits))
    out.with_suffix(".credits.txt").write_text("\n".join(uniq) + ("\n" if uniq else ""), encoding="utf-8")
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
    if dur > 59:
        raise SystemExit(f"{out}: {dur:.1f}秒。ショートは60秒以内に収めてください")
    print(f"rendered SONG {out} ({dur:.1f}s, {bars} bars @ {bpm:.0f}bpm)")
    return out
