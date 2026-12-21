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
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pyopenjtalk

import tts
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
    # 数字は解析で漢数字(九十六 など)に読み替えられ表記が変わるので、同じ長さの英字に置き換えて解析する
    proxy = re.sub(r"[0-9０-９]", "a", text)
    for n in pyopenjtalk.run_frontend(proxy):
        s, pos = n["string"], n["pos"]
        glue = pos in ("助詞", "助動詞", "記号") or n.get("pos_group1") in ("接尾", "非自立")
        if out and (glue or s[0] in NO_HEAD):
            out[-1] += s
        else:
            out.append(s)
    # 解析で全角化などされた文字を元の表記に戻す(空白は解析で消えるので読み飛ばしつつ対応付け)
    if sum(len(t.replace(" ", "").replace("\u3000", "")) for t in out) == len(text.replace(" ", "").replace("\u3000", "")):
        res, i = [], 0
        for tok in out:
            n = len(tok.replace(" ", "").replace("\u3000", ""))
            j = i
            while j < len(text) and text[j] in " \u3000":
                j += 1
            k, c = j, 0
            while k < len(text) and c < n:
                if text[k] not in " \u3000":
                    c += 1
                k += 1
            res.append(text[i:k])
            i = k
        if i < len(text):
            res[-1] += text[i:]
        return _fix_number_tokens([r for r in res if r])
    return out or [text]


def _fix_number_tokens(toks: list[str]) -> list[str]:
    """句点・読点の後ろで区切り、語の末尾に付いた数字は次の語(単位など)の頭へ移す。"""
    split: list[str] = []
    for t in toks:
        split += [x for x in re.split(r"(?<=[。、！？])", t) if x]
    out: list[str] = []
    carry = ""
    for k, t in enumerate(split):
        t = carry + t
        carry = ""
        m = re.search(r"[0-9０-９][0-9０-９.,．]*$", t)
        if m and k + 1 < len(split) and not t.endswith(("。", "、")):
            carry, t = t[m.start():], t[:m.start()]
        if t.strip() in ("約", "およそ") and k + 1 < len(split):   # 「約」は数字と同じ行に
            carry, t = t + carry, ""
        if t.strip():
            out.append(t)
    if carry:
        out.append(carry)
    return out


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
            lines = ["".join(toks[a:b]).strip() for a, b in zip(idx, idx[1:])]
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
        x = tts.synth(p, SPEED)
        gap = SCENE_GAP if i == len(phrases) - 1 else PHRASE_GAP
        dur = len(x) / sr
        spans.append((t, t + dur + gap))
        chunks += [x, np.zeros(int(sr * gap))]
        t += dur + gap
    sf.write(wav, np.concatenate(chunks).astype(np.int16), sr)
    return spans


# ---------- 背景素材 ----------
# 優先順: Pexels動画(要キー) → 台本指定の写真(pexels:ID, キー不要) → Wikimedia Commons動画/写真 → グラデーション
# 写真はゆっくりズーム＋パン(ケン・バーンズ)で動かす
UA = "ShortsRenderer/1.0 (educational science shorts; contact via repository)"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"
# 動画全体に継承義務が及ばないよう、帰属表示だけで使えるライセンスに限定(CC BY-SA は使わない)
OK_LICENSE = re.compile(r"^(cc0|public domain|pd|cc by \d|cc-by-\d|cc by\s*$)", re.I)


@dataclass
class Bg:
    path: Path
    kind: str      # video / photo
    credit: str


def _get(url: str, params: dict | None = None, headers: dict | None = None, tries: int = 4):
    if params:
        url += "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
            return urllib.request.urlopen(req, timeout=60)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and i < tries - 1:
                time.sleep(5 * (i + 1))
                continue
            raise


def _download(url: str, dst: Path, headers: dict | None = None) -> Path:
    if not dst.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        with _get(url, headers=headers) as r, open(dst.with_suffix(".part"), "wb") as f:
            shutil.copyfileobj(r, f)
        dst.with_suffix(".part").rename(dst)
    return dst


def pexels_video(query: str, used: set) -> Bg | None:
    key = os.environ.get("PEXELS_API_KEY")
    if not key or not query:
        return None
    for orientation in ("portrait", ""):
        qs = {"query": query, "per_page": 15, "size": "medium"}
        if orientation:
            qs["orientation"] = orientation
        try:
            data = json.load(_get("https://api.pexels.com/videos/search", qs, {"Authorization": key}))
        except Exception as e:
            print(f"  pexels search failed ({query}): {e}")
            return None
        for v in data.get("videos", []):
            if ("pexels", v["id"]) in used or v.get("duration", 0) < 3:
                continue
            files = [f for f in v["video_files"]
                     if f.get("file_type") == "video/mp4" and f.get("height") and f.get("width")]
            files.sort(key=lambda f: (f["height"] < f["width"], abs(f["height"] - 1920)))
            if not files:
                continue
            try:
                dst = _download(files[0]["link"], CACHE / "pexels" / f"{v['id']}.mp4")
            except Exception as e:
                print(f"  download failed {v['id']}: {e}")
                continue
            used.add(("pexels", v["id"]))
            return Bg(dst, "video", f"{v.get('user', {}).get('name', '')} / Pexels")
    return None


def _strip_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s or "").strip()


def commons_media(query: str, used: set) -> Bg | None:
    if not query:
        return None
    for kind, filt in (("video", "filetype:video"), ("photo", "filetype:bitmap")):
        params = {
            "action": "query", "format": "json", "formatversion": 2, "maxlag": 5,
            "generator": "search", "gsrnamespace": 6, "gsrlimit": 20,
            "gsrsearch": f"{query} {filt}",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
            "iiextmetadatafilter": "LicenseShortName|Artist|Credit",
        }
        if kind == "photo":
            params["iiurlwidth"] = 2400   # 大きすぎる原寸ではなく縮小版を取得
        try:
            pages = json.load(_get(COMMONS_API, params)).get("query", {}).get("pages", [])
        except Exception as e:
            print(f"  commons search failed ({query}): {e}")
            return None
        pages.sort(key=lambda p: p.get("index", 99))
        for p in pages:
            ii = (p.get("imageinfo") or [{}])[0]
            meta = ii.get("extmetadata", {})
            lic = _strip_html(meta.get("LicenseShortName", {}).get("value", ""))
            if not OK_LICENSE.match(lic) or ("commons", p["pageid"]) in used:
                continue
            w, h = ii.get("width", 0), ii.get("height", 0)
            if kind == "video" and (h < 720 or not ii.get("mime", "").startswith(("video/", "application/ogg"))):
                continue
            if kind == "photo" and (min(w, h) < 1200 or ii.get("mime") not in ("image/jpeg", "image/png")):
                continue
            url = ii.get("thumburl") if kind == "photo" else ii["url"]
            ext = Path(urllib.parse.urlparse(url).path).suffix or ".bin"
            try:
                dst = _download(url, CACHE / "commons" / f"{p['pageid']}{ext}")
            except Exception as e:
                print(f"  download failed {p['title']}: {e}")
                continue
            used.add(("commons", p["pageid"]))
            artist = _strip_html(meta.get("Artist", {}).get("value", "")) or "Unknown"
            title = p["title"].removeprefix("File:")
            return Bg(dst, kind, f"{title} — {artist} ({lic}) / Wikimedia Commons")
    return None


def pinned_photo(ref: str) -> Bg | None:
    """台本で指定した写真 (例 "pexels:3046629")。キー不要で images.pexels.com から取得。"""
    if not ref or not ref.startswith("pexels:"):
        return None
    pid = ref.split(":", 1)[1]
    bundled = ROOT / "assets" / "photos" / f"{pid}.jpg"   # リポジトリ同梱の写真を優先
    if bundled.exists():
        return Bg(bundled, "photo", f"Photo: https://www.pexels.com/photo/{pid}/")
    url = f"https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg?auto=compress&cs=tinysrgb&w=2400"
    try:
        dst = _download(url, CACHE / "pexels" / f"photo_{pid}.jpg")
    except Exception as e:
        print(f"  photo {ref} failed: {e}")
        return None
    return Bg(dst, "photo", f"Photo: https://www.pexels.com/photo/{pid}/")


def pinned_video(ref: str) -> Bg | None:
    """台本で指定した動画 (例 "pexels:15623347")。Pexels公式のダウンロードリンク
    (www.pexels.com/download/video/ID/) から縦1080x1920に近いサイズを取得。APIキー不要。"""
    if not ref or not ref.startswith("pexels:"):
        return None
    vid = ref.split(":", 1)[1]
    dst = CACHE / "pexels" / f"video_{vid}.mp4"
    if not dst.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        # 縦長1080p → 横長1080p → 720p → 指定なし の順に試す(素材にあるサイズしか取れないため)
        for q in ("?h=1920&w=1080", "?h=1080&w=1920", "?h=1280&w=720", "?h=720&w=1280", ""):
            url = f"https://www.pexels.com/download/video/{vid}/{q}"
            r = subprocess.run(["curl", "-sfL", "--retry", "2", "--max-time", "300", "-o", str(dst) + ".part", url])
            if r.returncode == 0:
                break
        if r.returncode != 0:
            print(f"  video {ref} failed (curl {r.returncode})")
            Path(str(dst) + ".part").unlink(missing_ok=True)
            return None
        Path(str(dst) + ".part").rename(dst)
    return Bg(dst, "video", f"Video: https://www.pexels.com/video/{vid}/")


def find_background(query: str, used: set, photo: str = "", video: str = "") -> Bg | None:
    for fn in (lambda q, u: pinned_video(video), pexels_video, lambda q, u: pinned_photo(photo), commons_media):
        bg = fn(query, used)
        if bg:
            print(f"  bg '{query}' -> {bg.kind}: {bg.credit}")
            return bg
    print(f"  bg '{query}' -> not found (gradient)")
    return None


def gradient_png(theme, path: Path):
    c1, c2, _ = theme
    t = np.linspace(0, 1, H)[:, None, None]
    arr = (np.array(c1) * (1 - t) + np.array(c2) * t).astype(np.uint8)
    Image.fromarray(np.repeat(arr, W, axis=1), "RGB").save(path)


# ---------- 合成 ----------
def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, args)], check=True)


def render_scene(ep, sc, idx, total, theme, td: Path, used: set, credits: list) -> Path:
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

    bg = find_background(sc.get("bg", ""), used, sc.get("photo", ""), sc.get("video", ""))
    cover = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1"
    frames = int(dur * FPS) + 1
    inputs: list = []
    if bg and bg.kind == "video":
        credits.append(bg.credit)
        inputs += ["-stream_loop", "-1", "-i", bg.path]
        base = (f"[0:v]fps={FPS},{cover},eq=brightness=-0.05:saturation=1.08,"
                f"zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS}[bg]")
    elif bg and bg.kind == "photo":
        credits.append(bg.credit)
        # ケン・バーンズ: 写真をゆっくりズームしながら横に流す(シーンごとに向きを交互に)
        sign = 1 if idx % 2 == 0 else -1
        inputs += ["-loop", "1", "-framerate", FPS, "-i", bg.path]
        base = (f"[0:v]scale={int(W*1.5)}:{int(H*1.5)}:force_original_aspect_ratio=increase,"
                f"crop={int(W*1.5)}:{int(H*1.5)},setsar=1,eq=brightness=-0.04:saturation=1.06,"
                f"zoompan=z='1.0+0.10*on/{frames}':"
                f"x='(iw-iw/zoom)/2+{sign}*(iw-iw/zoom)/2*(on/{frames}-0.5)':"
                f"y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS}[bg]")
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
    out_dir.mkdir(parents=True, exist_ok=True)
    if ep.get("format") in ("rap", "song"):
        import rap
        if ep["format"] == "song":
            return rap.render_song(ep, ep_path, out_dir)
        return rap.render_rap(ep, ep_path, out_dir)
    theme = THEMES[int(ep.get("id", 0)) % len(THEMES)]
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / f"{ep_path.stem}.mp4"
    used: set = set()
    credits: list[str] = []
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        parts = [render_scene(ep, sc, i, len(ep["scenes"]), theme, td, used, credits)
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
    # 素材の帰属表示(アップロード時に説明欄へ追記される)
    if tts.credit():
        credits.append(tts.credit())
    uniq = list(dict.fromkeys(credits))
    out.with_suffix(".credits.txt").write_text("\n".join(uniq) + ("\n" if uniq else ""), encoding="utf-8")
    print(f"rendered {out} ({dur:.1f}s, real footage: {len(credits)}/{len(ep['scenes'])} scenes)")
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("episodes", nargs="+", type=Path)
    ap.add_argument("--out", type=Path, default=ROOT / "out")
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg が必要です")
    print(f"voice: {tts.backend()}")
    if not os.environ.get("PEXELS_API_KEY"):
        print("PEXELS_API_KEY 未設定: 背景は Wikimedia Commons の素材を使います")
    for e in a.episodes:
        render(e, a.out)
