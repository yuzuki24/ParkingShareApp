"""エピソードJSONから縦型ショート動画(1080x1920 mp4)を生成する。

使い方:
    python src/render.py episodes/001_octopus_hearts.json [--out out/]
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import tempfile
import textwrap
import urllib.request
from pathlib import Path

import numpy as np
import pyopenjtalk
import soundfile as sf
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf"
FONT_PATH = ROOT / ".cache" / "NotoSansJP.ttf"
W, H = 1080, 1920
FPS = 30
SPEED = 1.12          # 読み上げ速度
GAP = 0.25            # シーン間の無音(秒)

THEMES = [
    ((18, 24, 58), (64, 32, 110), (255, 214, 64)),    # 紺→紫 / 黄
    ((10, 48, 60), (16, 110, 120), (255, 240, 120)),  # 深緑→青緑 / 淡黄
    ((60, 16, 30), (150, 40, 60), (255, 230, 180)),   # 臙脂 / クリーム
    ((20, 20, 20), (60, 60, 70), (120, 220, 255)),    # 黒 / 水色
]


def font(size: int, weight: str = "Bold") -> ImageFont.FreeTypeFont:
    if not FONT_PATH.exists():
        FONT_PATH.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(FONT_URL, FONT_PATH)
    f = ImageFont.truetype(str(FONT_PATH), size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def wrap_ja(text: str, width: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        lines += textwrap.wrap(para, width=width, break_long_words=True) or [""]
    # 禁則: 句読点・閉じ括弧・小書き文字で行が始まらないよう前の行へ寄せる
    out: list[str] = []
    for line in lines:
        while out and line and line[0] in "、。，．！？!?」』）)ーっゃゅょァィゥェォッャュョ…":
            out[-1] += line[0]
            line = line[1:]
        if line:
            out.append(line)
    return out


def gradient(c1, c2) -> Image.Image:
    t = np.linspace(0, 1, H)[:, None, None]
    arr = (np.array(c1) * (1 - t) + np.array(c2) * t).astype(np.uint8)
    return Image.fromarray(np.repeat(arr, W, axis=1), "RGB")


def draw_centered(d: ImageDraw.ImageDraw, lines, f, y, fill, stroke=0, stroke_fill=(0, 0, 0), spacing=1.25):
    lh = int(f.size * spacing)
    for i, line in enumerate(lines):
        tw = d.textlength(line, font=f)
        d.text(((W - tw) / 2, y + i * lh), line, font=f, fill=fill,
               stroke_width=stroke, stroke_fill=stroke_fill)
    return y + len(lines) * lh


def make_slide(ep: dict, scene: dict, idx: int, total: int, theme) -> Image.Image:
    c1, c2, accent = theme
    img = gradient(c1, c2)
    d = ImageDraw.Draw(img)

    # 上部: シリーズ名と質問(常時表示 = 途中から見た人にも何の動画か分かる)
    d.rounded_rectangle((60, 150, W - 60, 230), radius=40, fill=accent)
    draw_centered(d, [ep["series"]], font(46), 160, (20, 20, 20))
    draw_centered(d, wrap_ja(ep["hook_title"], 13), font(68), 280, (255, 255, 255), stroke=4)

    # 中央: 大きな見出し(キーワード)
    big = scene.get("big", "")
    if big:
        draw_centered(d, wrap_ja(big, 8), font(150, "Black"), 720, accent, stroke=8)

    # 下部: 字幕(ナレーション全文)
    sub = wrap_ja(scene["say"], 15)
    f = font(58, "Bold")
    box_h = len(sub) * int(58 * 1.35) + 60
    top = 1330
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle((50, top, W - 50, top + box_h), radius=30, fill=(0, 0, 0, 150))
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
    d = ImageDraw.Draw(img)
    draw_centered(d, sub, f, top + 30, (255, 255, 255), spacing=1.35)

    # 進捗バー
    d.rectangle((0, H - 24, W, H), fill=(255, 255, 255))
    d.rectangle((0, H - 24, int(W * (idx + 1) / total), H), fill=accent)
    if scene.get("source"):
        draw_centered(d, [f"出典: {scene['source']}"], font(30, "Regular"), H - 90, (220, 220, 220))
    return img


def tts(text: str, path: Path) -> float:
    x, sr = pyopenjtalk.tts(text, speed=SPEED)
    pad = np.zeros(int(sr * GAP))
    x = np.concatenate([x, pad])
    sf.write(path, x.astype(np.int16), sr)
    return len(x) / sr


def render(ep_path: Path, out_dir: Path) -> Path:
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    theme = THEMES[int(ep.get("id", 0)) % len(THEMES)]
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{ep_path.stem}.mp4"
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        parts = []
        for i, sc in enumerate(ep["scenes"]):
            wav, png, mp4 = td / f"{i}.wav", td / f"{i}.png", td / f"{i}.mp4"
            dur = tts(sc["say"], wav)
            make_slide(ep, sc, i, len(ep["scenes"]), theme).save(png)
            # ゆっくりズームで静止画感を減らす
            zoom = f"zoompan=z='1+0.04*on/({dur}*{FPS})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}"
            subprocess.run([
                "ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", str(png), "-i", str(wav),
                "-vf", zoom, "-t", f"{dur:.3f}", "-c:v", "libx264", "-preset", "veryfast",
                "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-ar", "48000", "-b:a", "160k",
                str(mp4)], check=True)
            parts.append(mp4)
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                        "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(out)], check=True)
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)]))
    if dur > 59:
        raise SystemExit(f"{out}: {dur:.1f}秒。ショートは60秒以内に収めてください")
    print(f"rendered {out} ({dur:.1f}s)")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("episodes", nargs="+", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "out")
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg が必要です")
    for e in a.episodes:
        render(e, a.out)
