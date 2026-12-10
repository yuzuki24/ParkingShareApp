"""オリジナルのブーンバップ風ビートを numpy で合成する(サンプル音源は使わない＝著作権の心配なし)。

キック / スネア / ハイハット(スウィング) / 808風ベース / 柔らかいコードパッド。
"""
from __future__ import annotations

import numpy as np

SR = 48000

# コード進行(ルートのMIDI番号と和音) ※1小節1コード、4小節でループ
PROGRESSIONS = [
    [(45, [57, 60, 64]), (41, [53, 57, 60]), (48, [55, 60, 64]), (43, [55, 59, 62])],  # Am F C G
    [(40, [55, 59, 64]), (36, [55, 60, 64]), (43, [55, 59, 62]), (38, [54, 57, 62])],  # Em C G D
    [(38, [53, 57, 62]), (46, [53, 58, 62]), (41, [53, 57, 60]), (45, [52, 57, 61])],  # Dm Bb F A
]


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def env(n: int, decay: float, attack: float = 0.002) -> np.ndarray:
    t = np.arange(n) / SR
    a = np.clip(t / attack, 0, 1)
    return a * np.exp(-t / decay)


def kick(n=int(0.45 * SR)):
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    click = np.random.default_rng(1).normal(0, 1, n) * np.exp(-t * 400) * 0.25
    return (np.sin(ph) * env(n, 0.16) + click) * 1.0


def snare(n=int(0.3 * SR)):
    t = np.arange(n) / SR
    rng = np.random.default_rng(2)
    noise = rng.normal(0, 1, n)
    noise = noise - np.convolve(noise, np.ones(6) / 6, mode="same")  # 低域を削って明るく
    tone = np.sin(2 * np.pi * 185 * t) * env(n, 0.05)
    return (noise * env(n, 0.09) * 0.55 + tone * 0.6)


def hat(n=int(0.08 * SR), open_=False):
    rng = np.random.default_rng(3)
    x = rng.normal(0, 1, n if not open_ else int(0.25 * SR))
    x = x - np.convolve(x, np.ones(3) / 3, mode="same")
    return x * env(len(x), 0.02 if not open_ else 0.08) * 0.15


def bass_note(midi: int, n: int):
    t = np.arange(n) / SR
    f = hz(midi)
    x = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return np.tanh(1.6 * x) * env(n, 0.55, 0.004) * 0.55


def pad_chord(notes, n: int):
    t = np.arange(n) / SR
    x = np.zeros(n)
    for m in notes:
        for det in (-0.08, 0.08):
            f = hz(m + det)
            x += np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)
    a = np.clip(t / 0.25, 0, 1) * np.clip((n / SR - t) / 0.3, 0, 1)
    return x * a * 0.035


def add(buf: np.ndarray, x: np.ndarray, at: float, gain: float = 1.0):
    i = int(round(at * SR))
    if i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[: j - i] * gain


# ---------- トラップ(洋楽ヒップホップ風) ----------
TRAP_PROGRESSIONS = [
    [(45, [57, 60, 64]), (41, [57, 60, 65]), (38, [57, 62, 65]), (40, [56, 59, 64])],  # Am F Dm E
    [(40, [52, 55, 59]), (36, [52, 55, 60]), (43, [50, 55, 59]), (42, [50, 54, 57])],  # Em C G D/F#
    [(38, [50, 53, 57]), (46, [50, 53, 58]), (43, [50, 55, 58]), (45, [49, 52, 57])],  # Dm Bb Gm A
]


def clap(n=int(0.25 * SR)):
    rng = np.random.default_rng(4)
    x = rng.normal(0, 1, n)
    x = x - np.convolve(x, np.ones(8) / 8, mode="same")
    t = np.arange(n) / SR
    e = np.zeros(n)
    for d in (0.0, 0.011, 0.022):            # 手拍子らしい細かい3連アタック
        e += np.where(t >= d, np.exp(-(t - d) / 0.012), 0) * 0.5
    e += np.where(t >= 0.03, np.exp(-(t - 0.03) / 0.09), 0)
    return x * e * 0.5


def bass808(midi: int, n: int, glide_to: int | None = None):
    t = np.arange(n) / SR
    f0 = hz(midi)
    f = np.full(n, f0)
    if glide_to is not None:                 # 終わりに向けて音程を滑らせる(808スライド)
        g = np.clip((t - t[-1] * 0.55) / (t[-1] * 0.25 + 1e-9), 0, 1)
        f = f0 * (hz(glide_to) / f0) ** g
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.15 * np.sin(2 * ph)
    a = np.clip(t / 0.004, 0, 1) * np.exp(-t / 1.2) * np.clip((n / SR - t) / 0.04, 0, 1)
    return np.tanh(2.2 * x) * a * 0.6


def bell(midi: int, n: int):
    t = np.arange(n) / SR
    f = hz(midi)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6)
    return x * env(n, 0.35, 0.003) * 0.10


def whoosh(n: int = int(0.45 * SR)):
    """場面転換の「シュッ」。ノイズを高い方へ動く帯域で絞って音量を山なりに。"""
    rng = np.random.default_rng(6)
    x = rng.normal(0, 1, n)
    t = np.linspace(0, 1, n)
    hp = x - np.convolve(x, np.ones(12) / 12, mode="same")
    lp = np.convolve(x, np.ones(4) / 4, mode="same")
    y = lp * (1 - t) + hp * t
    return y * np.sin(np.pi * t) ** 2 * 0.28


def riser(n: int):
    """ブレイクでせり上がるノイズ(サビ前の盛り上げ)。"""
    rng = np.random.default_rng(5)
    x = rng.normal(0, 1, n)
    t = np.linspace(0, 1, n)
    k = np.maximum(2, (60 * (1 - t) ** 2).astype(int))   # だんだん明るく
    y = np.empty(n)
    acc = 0.0
    for i in range(n):  # 簡易ローパスの係数を時間で変える
        a = 1.0 / k[i]
        acc += a * (x[i] - acc)
        y[i] = x[i] - acc
    return y * t ** 2 * 0.35


def make_trap(bpm: float, bars: int, style: int = 0, sections: list[str] | None = None) -> np.ndarray:
    """sections[b] で小節ごとの展開を指定:
    hook_a(ドラム薄め) / hook(フル+オープンハット) / verse / prehook(後半ドラム停止+ライザー) / end"""
    sections = sections or ["verse"] * bars
    beat = 60.0 / bpm
    bar = beat * 4
    buf = np.zeros(int((bars * bar + 1.5) * SR))
    prog = TRAP_PROGRESSIONS[style % len(TRAP_PROGRESSIONS)]
    K, C = kick(), clap()
    s16 = beat / 4
    for b in range(bars):
        t0 = b * bar
        root, chord = prog[b % 4]
        nxt = prog[(b + 1) % 4][0]
        last = b == bars - 1
        sec = sections[b] if b < len(sections) else "verse"
        add(buf, pad_chord(chord, int(bar * SR)), t0, 0.9 if sec.startswith("hook") else 0.7)
        # ベル: コードトーンを8分で上下するアルペジオ
        arp = chord + [chord[1] + 12, chord[2], chord[1], chord[0] + 12, chord[1]]
        for i in range(8):
            add(buf, bell(arp[i % len(arp)] + 12, int(beat * 0.9 * SR)), t0 + i * beat / 2)
        if last and sec == "end":
            add(buf, K, t0, 1.0)
            add(buf, bass808(root - 24, int(bar * SR)), t0)
            continue
        cut = 2 * beat if sec == "prehook" else 9e9          # この時刻以降ドラムを止める
        if sec == "prehook":
            add(buf, riser(int(2 * beat * SR)), t0 + 2 * beat)
        if sec == "hook_a":   # 歌い出し: キックと808を抜いて軽く
            for c in (1, 3):
                add(buf, C, t0 + c * beat, 0.8)
            for i in range(8):
                add(buf, hat(), t0 + i * beat / 2, 0.7)
            continue
        kicks = [0, 0.75, 2.5] if b % 2 == 0 else [0, 1.75, 2.25, 3.5]
        kicks = [k for k in kicks if k * beat < cut]
        for i, k in enumerate(kicks):
            add(buf, K, t0 + k * beat, 0.9)
            end = kicks[i + 1] if i + 1 < len(kicks) else 4
            glide = nxt - 24 + 12 if (b % 4 == 3 and i == len(kicks) - 1) else None
            add(buf, bass808(root - 24, int((end - k) * beat * SR), glide), t0 + k * beat)
        for c in (1, 3):
            if c * beat < cut:
                add(buf, C, t0 + c * beat, 0.8 if sec != "hook" else 0.95)
        if sec == "hook":   # サビ: 裏拍にオープンハットで華やかに
            for i in range(4):
                add(buf, hat(open_=True), t0 + (i + 0.5) * beat, 0.5)
        # ハイハット: 16分 + 小節によって3連/32分のロール
        pos = [i * s16 for i in range(16)]
        if b % 2 == 1:
            pos = [p for p in pos if p < 3 * beat] + [3 * beat + i * beat / 6 for i in range(6)]
        if b % 4 == 3:
            pos = [p for p in pos if p < 2 * beat] + [2 * beat + i * beat / 8 for i in range(8)] + \
                  [3 * beat + i * beat / 3 for i in range(3)]
        for i, p_ in enumerate(pos):
            if p_ < cut:
                add(buf, hat(), t0 + p_, 0.85 if i % 2 == 0 else 0.55)
    buf = np.tanh(buf * 1.2)
    return buf / (np.max(np.abs(buf)) + 1e-9) * 0.9


def make_beat(bpm: float, bars: int, style: int = 0, kind: str = "boombap",
              sections: list[str] | None = None) -> np.ndarray:
    if kind == "trap":
        return make_trap(bpm, bars, style, sections)
    return make_boombap(bpm, bars, style)


def make_boombap(bpm: float, bars: int, style: int = 0) -> np.ndarray:
    """bars 小節ぶんのビート(モノラル float)。最後の小節はキックで締める。"""
    beat = 60.0 / bpm
    bar = beat * 4
    total = bars * bar + 1.0
    buf = np.zeros(int(total * SR))
    prog = PROGRESSIONS[style % len(PROGRESSIONS)]
    swing = 0.56  # 8分のスウィング
    K, S = kick(), snare()
    for b in range(bars):
        t0 = b * bar
        root, chord = prog[b % 4]
        add(buf, pad_chord(chord, int(bar * SR)), t0)
        last = b == bars - 1
        # キック: 1拍目 / 2拍目ウラ / 3拍目 (4小節目は変化)
        kicks = [0, 1.5, 2.0] if b % 4 != 3 else [0, 1.5, 2.5, 3.25]
        if last:
            kicks = [0]
        for k in kicks:
            add(buf, K, t0 + k * beat, 0.95)
            add(buf, bass_note(root - 12, int(min(0.9, beat * 1.4) * SR)), t0 + k * beat)
        if not last:
            for s in (1, 3):
                add(buf, S, t0 + s * beat, 0.75)
            for e in range(8):
                pos = (e // 2) + (swing if e % 2 else 0)
                add(buf, hat(open_=(e == 7 and b % 2 == 1)), t0 + pos * beat, 0.9 if e % 2 == 0 else 0.6)
    buf = np.tanh(buf * 1.1)
    return buf / (np.max(np.abs(buf)) + 1e-9) * 0.9


if __name__ == "__main__":
    import soundfile as sf
    import sys
    kind = sys.argv[3] if len(sys.argv) > 3 else "boombap"
    x = make_beat(82 if kind == "trap" else 90, 8, int(sys.argv[2]) if len(sys.argv) > 2 else 0, kind)
    sf.write(sys.argv[1] if len(sys.argv) > 1 else "beat.wav", x, SR)
