"""声の聴き比べ動画を作る。同じ4小節のラップを候補の声で順に流し、画面に番号と声の名前を出す。

    VOICEVOX_URL=http://127.0.0.1:50021 python src/voice_samples.py out/voice_samples.mp4 [male|female] [boombap|trap]
"""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

import soundfile as sf
from PIL import Image, ImageDraw

import beat as beatmod
import rap
import render as R
import tts

LINES = ["タコの心臓 なんと{三つ}", "なぜ三つ？ 今から{解説}",
         "まず二つは {エラ心臓}", "エラに血を押し出す {専用ポンプ}"]
PHOTO = R.ROOT / "assets" / "photos" / "3046629.jpg"

# (表示名, "キャラ/スタイル", 高さ, 抑揚)
FEMALE = [
    ("四国めたん ノーマル", "四国めたん/ノーマル", 0.0, 1.3),
    ("四国めたん セクシー", "四国めたん/セクシー", -0.02, 1.25),
    ("四国めたん ツンツン", "四国めたん/ツンツン", 0.0, 1.3),
    ("九州そら ツンツン", "九州そら/ツンツン", 0.0, 1.3),
    ("九州そら セクシー", "九州そら/セクシー", -0.02, 1.25),
    ("波音リツ ノーマル", "波音リツ/ノーマル", 0.0, 1.3),
    ("波音リツ クイーン", "波音リツ/クイーン", 0.0, 1.3),
    ("冥鳴ひまり", "冥鳴ひまり/ノーマル", 0.0, 1.3),
    ("春日部つむぎ", "春日部つむぎ/ノーマル", 0.0, 1.3),
    ("No.7", "No.7/ノーマル", 0.0, 1.3),
]
MALE = [
    ("玄野武宏 ノーマル(今の声・低め)", "玄野武宏/ノーマル", -0.03, 1.25),
    ("玄野武宏 ツンギレ", "玄野武宏/ツンギレ", -0.03, 1.2),
    ("青山龍星 ノーマル", "青山龍星/ノーマル", 0.0, 1.2),
    ("青山龍星 熱血", "青山龍星/熱血", 0.0, 1.2),
    ("青山龍星 しっとり", "青山龍星/しっとり", 0.0, 1.3),
    ("剣崎雌雄", "剣崎雌雄/ノーマル", -0.02, 1.25),
    ("雀松朱司", "雀松朱司/ノーマル", -0.02, 1.25),
    ("麒ヶ島宗麟", "麒ヶ島宗麟/ノーマル", 0.0, 1.2),
    ("離途 シリアス", "離途/シリアス", -0.02, 1.25),
    ("白上虎太郎 (低め)", "白上虎太郎/ふつう", -0.05, 1.25),
]


def card(n: int, label: str, path: Path):
    bg = Image.open(PHOTO).convert("RGB")
    s = max(R.W / bg.width, R.H / bg.height)
    bg = bg.resize((int(bg.width * s), int(bg.height * s)))
    l, t = (bg.width - R.W) // 2, (bg.height - R.H) // 2
    bg = bg.crop((l, t, l + R.W, t + R.H)).point(lambda v: int(v * 0.45))
    d = ImageDraw.Draw(bg)
    R.text_block(d, ["声の聴き比べ"], R.font(60), 260, (255, 214, 64), stroke=6)
    R.text_block(d, [f"{n}"], R.font(300, "Black"), 520, (255, 255, 255), stroke=12)
    R.text_block(d, R.balanced_wrap(label, 10), R.font(84, "Black"), 1000, (255, 255, 255), stroke=8)
    R.text_block(d, ["VOICEVOX"], R.font(44), 1500, (220, 220, 220), stroke=4)
    bg.save(path)


def main(out: Path, cands=None, kind: str = "boombap"):
    cands = cands or MALE
    fpb = rap.frames_per_beat(82 if kind == "trap" else 86)
    bar = 4 * fpb / R.FPS
    bpm = 60.0 * R.FPS / fpb
    seg = (len(LINES) + 1) * bar
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        beat = td / "beat.wav"
        sf.write(beat, beatmod.make_beat(bpm, len(LINES) + 1, 0, kind), rap.SR)
        parts = []
        for n, (label, spec, pitch, inton) in enumerate(cands, 1):
            try:
                tts.set_speaker(spec, pitch, inton)
                tts._sid()
            except SystemExit as e:
                print(f"skip {spec}: {e}")
                continue
            v, m, c, mp4 = td / f"v{n}.wav", td / f"m{n}.m4a", td / f"c{n}.png", td / f"p{n}.mp4"
            rap.rap_voice(LINES, bar, v, adlibs=(kind == "trap"))
            rap.mix_audio(v, beat, seg, m)
            card(n, label, c)
            R.ffmpeg("-loop", "1", "-framerate", R.FPS, "-i", c, "-i", m, "-t", f"{seg:.3f}",
                     "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p",
                     "-c:a", "aac", "-b:a", "192k", "-ar", 48000, "-ac", 2, mp4)
            parts.append(mp4)
            print(f"{n}. {label}")
        lst = td / "list.txt"
        lst.write_text("".join(f"file '{p}'\n" for p in parts))
        R.ffmpeg("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out)
    print(f"wrote {out}")


if __name__ == "__main__":
    a = sys.argv[1:]
    main(Path(a[0] if a else "out/voice_samples.mp4"),
         FEMALE if len(a) > 1 and a[1] == "female" else MALE,
         a[2] if len(a) > 2 else "boombap")
