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


def make_beat(bpm: float, bars: int, style: int = 0) -> np.ndarray:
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
    x = make_beat(90, 8, int(sys.argv[2]) if len(sys.argv) > 2 else 0)
    sf.write(sys.argv[1] if len(sys.argv) > 1 else "beat.wav", x, SR)
