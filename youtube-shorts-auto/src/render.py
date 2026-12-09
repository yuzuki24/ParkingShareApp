"""エピソードJSONから縦型ショート動画(1080x1920 mp4)を生成する。

- 背景: シーンごとに Pexels の実写動画 (PEXELS_API_KEY が必要。無い/取れない時はグラデーション)
- 音声: Open JTalk でフレーズ単位に合成 → 字幕をフレーズごとに正確に同期
- 画面: 上部に質問、中央にキーワード(ポップイン)、中下段に大きな字幕、上端に進捗バー

使い方:
    PEXELS_API_KEY=xxx python src/render.py episodes/001_octopus_hearts.json [--out out/]
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import textwrap
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
import pyopenjtalk
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache"
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf"
FONT_PATH = CACHE / "NotoSansJP.ttf"
W, H, FPS = 1080, 1920, 30
SPEED = 1.15           # 読み上げ速度
PHRASE_GAP = 0.08      # フレーズ間の間(秒)
SCENE_GAP = 0.22       # シーン末尾の間(秒)
FADE = 0.18            # シーン頭のフェード(秒)

THEMES = [  # (グラデ上, グラデ下, アクセント)
    ((18, 24, 58), (64, 32, 110), (255, 214, 64)),
    ((10, 48, 60), (16, 110, 120), (255, 240, 120)),
    ((60, 16, 30), (150, 40, 60), (255, 230, 180)),
    ((20, 20, 20), (60, 60, 70), (120, 220, 255)),
]


# ---------- 文字 ----------
def font(size: int, weight: str = "Bold") -> ImageFont.FreeTypeFont:
    if not FONT_PATH.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(FONT_URL, FONT_PATH)
    f = ImageFont.truetype(str(FONT_PATH), size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


NO_HEAD = "、。，．！？!?」』）)ーっゃゅょァィゥェォッャュョ…"


def wrap_ja(text: str, width: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        lines += textwrap.wrap(para, width=width, break_long_words=True) or [""]
    out: list[str] = []
    for line in lines:  # 禁則: 句読点などで行が始まらないようにする
        while out and line and line[0] in NO_HEAD:
            out[-1] += line[0]
            line = line[1:]
        if line:
            out.append(line)
    return out


def tokens(text: str) -> list[str]:
    """形態素単位に分け、助詞・助動詞・記号は直前の語にくっつける(文節に近い単位)。"""
    out: list[str] = []
    for n in pyopenjtalk.run_frontend(text):
        s, pos = n["string"], n["pos"]
        glue = pos in ("助詞", "助動詞", "記号") or n.get("pos_group1") in ("接尾", "非自立")
        if out and (glue or s[0] in NO_HEAD):
            out[-1] += s
        else:
            out.append(s)
    # 解析で全角化などされた文字を元の表記に戻す(長さが一致する場合のみ)
    if sum(map(len, out)) == len(text):
        res, i = [], 0
        for s in out:
            res.append(text[i:i + len(s)])
            i += len(s)
        return res
    return out or [text]


def balanced_wrap(text: str, width: int) -> list[str]:
    """文節の切れ目だけで改行し、各行の長さがなるべく揃う分け方を選ぶ。"""
    if len(text) <= width:
        return [text]
    toks = tokens(text)
    best, best_cost = None, None
    import itertools
    for rows in range(2, 5):
        for cuts in itertools.combinations(range(1, len(toks)), rows - 1):
            idx = (0, *cuts, len(toks))
            lines = ["".join(toks[a:b]) for a, b in zip(idx, idx[1:])]
            lens = [len(l) for l in lines]
            if max(lens) > width + 1:
                continue
            cost = rows * 100 + (max(lens) - min(lens))
            if best_cost is None or cost < best_cost:
                best, best_cost = lines, cost
        if best:
            return best
    return wrap_ja(text, width)


def text_block(d, lines, f, y, fill, stroke=0, stroke_fill=(0, 0, 0), spacing=1.25):
    lh = int(f.size * spacing)
    for i, line in enumerate(lines):
        tw = d.textlength(line, font=f)
        d.text(((W - tw) / 2, y + i * lh), line, font=f, fill=fill,
               stroke_width=stroke, stroke_fill=stroke_fill)
    return y + len(lines) * lh


def rgba_canvas() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def shadow_band(im: Image.Image, top: int, bottom: int, alpha: int, fade_down: bool):
    """上下に黒いグラデーションを敷いて、実写の上でも文字を読みやすくする。"""
    h = bottom - top
    t = np.linspace(1, 0, h) if fade_down else np.linspace(0, 1, h)
    a = (t ** 1.3 * alpha).astype(np.uint8)
    band = np.zeros((h, W, 4), np.uint8)
    band[..., 3] = a[:, None]
    im.alpha_composite(Image.fromarray(band, "RGBA"), (0, top))


def header_png(ep: dict, accent, idx: int, total: int, path: Path):
    im, d = rgba_canvas()
    shadow_band(im, 0, 620, 190, fade_down=True)
    shadow_band(im, 1000, H, 170, fade_down=False)
    d = ImageDraw.Draw(im)
    # 進捗バー(上端) ※下端はショートのUIに隠れるため
    d.rectangle((0, 0, W, 14), fill=(255, 255, 255, 90))
    d.rectangle((0, 0, int(W * (idx + 1) / total), 14), fill=accent + (255,))
    # シリーズ名
    f = font(44)
    label = ep["series"]
    tw = d.textlength(label, font=f)
    d.rounded_rectangle(((W - tw) / 2 - 36, 150, (W + tw) / 2 + 36, 222), radius=36, fill=accent + (255,))
    text_block(d, [label], f, 156, (20, 20, 20))
    # 質問(常時表示)
    text_block(d, balanced_wrap(ep["hook_title"], 12), font(76, "Black"), 262,
               (255, 255, 255), stroke=7)
    im.save(path)


def keyword_png(text: str, accent, path: Path):
    im, d = rgba_canvas()
    if text:
        f = font(140 if len(text) <= 6 else 112, "Black")
        text_block(d, balanced_wrap(text, 7), f, 610, accent + (255,), stroke=10)
    im.save(path)


def caption_png(text: str, path: Path):
    im, d = rgba_canvas()
    lines = balanced_wrap(text, 12)
    f = font(74, "Black")
    lh = int(74 * 1.3)
    y = 1180 - (len(lines) - 1) * lh // 2
    text_block(d, lines, f, y, (255, 255, 255), stroke=9, spacing=1.3)
    im.save(path)


# ---------- 音声 ----------
def split_phrases(say: str) -> list[str]:
    """句点で文に、長い文は読点で分けて字幕1枚ぶんにする。"""
    out: list[str] = []
    for sent in re.findall(r"[^。！？!?]+[。！？!?]?", say):
        sent = sent.strip()
        if not sent:
            continue
        if len(sent) <= 24:
            out.append(sent)
            continue
        buf = ""
        for part in re.findall(r"[^、]+、?", sent):
            if buf and len(buf) + len(part) > 24:
                out.append(buf)
                buf = ""
            buf += part
        if buf:
            out.append(buf)
    return out


def tts_scene(phrases: list[str], wav: Path) -> list[tuple[float, float]]:
    chunks, spans, t, sr = [], [], 0.0, 48000
    for i, p in enumerate(phrases):
        x, sr = pyopenjtalk.tts(p, speed=SPEED)
        gap = SCENE_GAP if i == len(phrases) - 1 else PHRASE_GAP
        dur = len(x) / sr
        spans.append((t, t + dur + gap))
        chunks += [x, np.zeros(int(sr * gap))]
        t += dur + gap
    sf.write(wav, np.concatenate(chunks).astype(np.int16), sr)
    return spans


# ---------- 背景素材 (Pexels) ----------
def pexels_video(query: str, min_dur: float, used: set[int]) -> Path | None:
    key = os.environ.get("PEXELS_API_KEY")
    if not key or not query:
        return None
    for orientation in ("portrait", ""):
        qs = {"query": query, "per_page": 15, "size": "medium"}
        if orientation:
            qs["orientation"] = orientation
        req = urllib.request.Request(
            "https://api.pexels.com/videos/search?" + urllib.parse.urlencode(qs),
            headers={"Authorization": key, "User-Agent": "shorts-renderer"})
        try:
            data = json.load(urllib.request.urlopen(req, timeout=30))
        except Exception as e:
            print(f"  pexels search failed ({query}): {e}")
            return None
        for v in data.get("videos", []):
            if v["id"] in used or v.get("duration", 0) < 3:
                continue
            files = [f for f in v["video_files"]
                     if f.get("file_type") == "video/mp4" and f.get("height") and f.get("width")]
            # 縦長で、高さ1920前後に近いものを優先(大きすぎるファイルは避ける)
            files.sort(key=lambda f: (f["height"] < f["width"], abs(f["height"] - 1920)))
            if not files:
                continue
            dst = CACHE / "footage" / f"{v['id']}.mp4"
            if not dst.exists():
                dst.parent.mkdir(parents=True, exist_ok=True)
                try:
                    urllib.request.urlretrieve(files[0]["link"], dst)
                except Exception as e:
                    print(f"  download failed {v['id']}: {e}")
                    continue
            used.add(v["id"])
            print(f"  bg '{query}' -> pexels #{v['id']} ({v.get('user', {}).get('name', '')})")
            return dst
    return None


def gradient_png(theme, path: Path):
    c1, c2, _ = theme
    t = np.linspace(0, 1, H)[:, None, None]
    arr = (np.array(c1) * (1 - t) + np.array(c2) * t).astype(np.uint8)
    Image.fromarray(np.repeat(arr, W, axis=1), "RGB").save(path)


# ---------- 合成 ----------
def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, args)], check=True)


def render_scene(ep, sc, idx, total, theme, td: Path, used: set[int]) -> Path:
    accent = theme[2]
    phrases = split_phrases(sc["say"])
    wav = td / f"s{idx}.wav"
    spans = tts_scene(phrases, wav)
    dur = spans[-1][1]

    header_png(ep, accent, idx, total, td / f"h{idx}.png")
    keyword_png(sc.get("big", ""), accent, td / f"k{idx}.png")
    caps = []
    for j, p in enumerate(phrases):
        cp = td / f"c{idx}_{j}.png"
        caption_png(p, cp)
        caps.append(cp)

    bg = pexels_video(sc.get("bg", ""), dur, used)
    inputs: list = []
    if bg:
        inputs += ["-stream_loop", "-1", "-i", bg]
        base = (f"[0:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
                f"setsar=1,fps={FPS},eq=brightness=-0.06:saturation=1.08,"
                f"zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}[bg]")
    else:
        g = td / f"g{idx}.png"
        gradient_png(theme, g)
        inputs += ["-loop", "1", "-i", g]
        base = (f"[0:v]fps={FPS},zoompan=z='1+0.0008*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
                f":d=1:s={W}x{H}:fps={FPS}[bg]")
    inputs += ["-loop", "1", "-i", td / f"h{idx}.png", "-loop", "1", "-i", td / f"k{idx}.png"]
    for cp in caps:
        inputs += ["-loop", "1", "-i", cp]
    inputs += ["-i", wav]
    a_idx = 3 + len(caps)

    fl = [base,
          "[2:v]format=rgba,fade=in:st=0:d=0.25:alpha=1[kw]",
          "[bg][1:v]overlay=0:0[v0]",
          # キーワードは少し下から浮き上がる
          "[v0][kw]overlay=x=0:y='if(lt(t,0.25),40*(1-t/0.25),0)'[v1]"]
    last = "v1"
    for j, (a, b) in enumerate(spans):
        fl.append(f"[{last}][{3 + j}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[c{j}]")
        last = f"c{j}"
    fl.append(f"[{last}]fade=in:st=0:d={FADE},format=yuv420p[out]")

    out = td / f"s{idx}.mp4"
    ffmpeg(*inputs, "-filter_complex", ";".join(fl), "-map", "[out]", "-map", f"{a_idx}:a",
           "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
           "-r", FPS, "-c:a", "aac", "-ar", 48000, "-ac", 2, "-b:a", "192k", out)
    return out


def render(ep_path: Path, out_dir: Path) -> Path:
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    theme = THEMES[int(ep.get("id", 0)) % len(THEMES)]
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{ep_path.stem}.mp4"
    used: set[int] = set()
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        parts = [render_scene(ep, sc, i, len(ep["scenes"]), theme, td, used)
                 for i, sc in enumerate(ep["scenes"])]
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        voice = td / "voice.mp4"
        ffmpeg("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", voice)
        bgm = ROOT / "assets" / "bgm.mp3"
        if bgm.exists():  # 任意: assets/bgm.mp3 があれば小さく敷く
            ffmpeg("-i", voice, "-stream_loop", "-1", "-i", bgm, "-filter_complex",
                   "[1:a]volume=0.12[b];[0:a][b]amix=inputs=2:duration=first:normalize=0[a]",
                   "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                   "-movflags", "+faststart", out)
        else:
            ffmpeg("-i", voice, "-c", "copy", "-movflags", "+faststart", out)
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
    if dur > 59:
        raise SystemExit(f"{out}: {dur:.1f}秒。ショートは60秒以内に収めてください")
    print(f"rendered {out} ({dur:.1f}s, real footage: {len(used)}/{len(ep['scenes'])} scenes)")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("episodes", nargs="+", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "out")
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg が必要です")
    if not os.environ.get("PEXELS_API_KEY"):
        print("PEXELS_API_KEY 未設定: 背景はグラデーションになります")
    for e in a.episodes:
        render(e, a.out)
