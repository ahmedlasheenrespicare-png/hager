"""Synthesise a moody, beat-driven bed for the vertical reel (royalty free)."""
import numpy as np
import wave

SR = 44100
BPM = 94.5
BEAT0 = 0.58
BEAT = 60.0 / BPM
BAR = 4 * BEAT
# breakdown / drop land on bar lines so the picture cut matches the music
CUT = BEAT0 + 16 * BEAT          # 10.739 -> photo change
TRANS_A = BEAT0 + 13 * BEAT      # 8.835  -> drums out
TRANS_B = CUT                    # drop back in on the cut
DUR = 22.6
N = int(SR * DUR)
rng = np.random.default_rng(7)


def env(n, a=0.002, d=0.2, s=0.0, r=0.1, curve=4.0):
    t = np.arange(n) / SR
    e = np.ones(n)
    at = max(int(a * SR), 1)
    e[:at] = np.linspace(0, 1, at)
    rt = max(int(r * SR), 1)
    e[-rt:] *= np.linspace(1, 0, rt) ** curve
    return e


def onepole_lp(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def vec_lp(x, cutoff):
    # simple, vectorised 2-pole approximation via cascaded exponential smoothing
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = x.copy()
    for _ in range(2):
        acc = 0.0
        out = np.empty_like(y)
        for i in range(len(y)):
            acc = (1 - a) * y[i] + a * acc
            out[i] = acc
        y = out
    return y


def hp(x, cutoff):
    return x - vec_lp(x, cutoff)


def fft_lp(x, cutoff, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 / np.sqrt(1.0 + (f / max(cutoff, 1)) ** (2 * order))
    return np.fft.irfft(X * H, len(x))


def fft_hp(x, cutoff, order=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 - 1.0 / np.sqrt(1.0 + (f / max(cutoff, 1)) ** (2 * order))
    return np.fft.irfft(X * H, len(x))


def fft_bp(x, lo, hi):
    return fft_hp(fft_lp(x, hi), lo)


def place(buf, sig, t, gain=1.0):
    i = int(t * SR)
    n = min(len(sig), len(buf) - i)
    if n > 0 and i >= 0:
        buf[i:i + n] += sig[:n] * gain


# ---------------------------------------------------------------- instruments
def kick(dur=0.5, f0=118, f1=44):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 6.5)
    click = rng.normal(0, 1, n) * np.exp(-t * 220) * 0.22
    return (body + click) * 0.95


def sub808(freq, dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = freq * (1 + 0.6 * np.exp(-t * 26))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    s = np.tanh(s * 1.35) * np.exp(-t * 1.5)
    s[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    rt = int(0.05 * SR)
    s[-rt:] *= np.linspace(1, 0, rt)
    return s * 0.62


def clap(dur=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = rng.normal(0, 1, n)
    nz = fft_bp(nz, 900, 5200)
    e = np.zeros(n)
    for k, off in enumerate([0.0, 0.009, 0.018]):
        i = int(off * SR)
        seg = np.exp(-t[:n - i] * (55 - k * 12)) * (0.9 - k * 0.18)
        e[i:] += seg
    e[-int(0.04 * SR):] *= np.linspace(1, 0, int(0.04 * SR))
    return nz * e * 0.55


def snare(dur=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = fft_bp(rng.normal(0, 1, n), 1400, 8000)
    tone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28)
    return (nz * np.exp(-t * 24) * 0.7 + tone * 0.35) * 0.5


def hat(dur=0.09, open_=False, gain=1.0):
    n = int((0.32 if open_ else dur) * SR)
    t = np.arange(n) / SR
    nz = fft_hp(rng.normal(0, 1, n), 7000, 2)
    d = 9 if open_ else 70
    return nz * np.exp(-t * d) * 0.42 * gain


def pluck(freq, dur=0.9, bright=0.5):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for h in range(1, 7):
        amp = (1.0 / h ** (1.6 - bright * 0.5))
        s += amp * np.sin(2 * np.pi * freq * h * t + rng.uniform(0, 6))
    s *= np.exp(-t * 2.6)
    s[:int(0.006 * SR)] *= np.linspace(0, 1, int(0.006 * SR))
    return s * 0.16


def pad(freqs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.22, 0.0, 0.21):
            s += np.sin(2 * np.pi * (f + det) * t + rng.uniform(0, 6))
    s = fft_lp(s / len(freqs), 1800)
    a = int(0.6 * SR)
    e = np.ones(n)
    e[:a] = np.linspace(0, 1, a) ** 1.5
    rt = int(0.5 * SR)
    e[-rt:] *= np.linspace(1, 0.0, rt)
    return s * e * 0.09


def whoosh(dur=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = rng.normal(0, 1, n)
    # spectral sweep via time-varying lowpass approximation: crossfade two bands
    lo = fft_bp(nz, 200, 900)
    hi = fft_bp(nz, 1200, 7000)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    m = np.clip(t / dur, 0, 1) ** 1.6
    return (lo * (1 - m) + hi * m) * e * 0.30


def riser(dur=2.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    nz = rng.normal(0, 1, n)
    lo = fft_bp(nz, 300, 1500)
    hi = fft_bp(nz, 2000, 9000)
    m = (t / dur) ** 2.2
    e = (t / dur) ** 2.6
    return (lo * (1 - m) + hi * m) * e * 0.22


def boom(dur=1.4, f0=86, f1=38):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 7)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 2.4)
    knock = fft_bp(rng.normal(0, 1, n), 60, 260) * np.exp(-t * 22) * 0.5
    return np.tanh((body + knock) * 1.2) * 0.5


def vinyl(dur):
    n = int(dur * SR)
    nz = fft_bp(rng.normal(0, 1, n), 400, 6000)
    crackle = (rng.random(n) < 0.0006).astype(float) * rng.normal(0, 1, n)
    return nz * 0.012 + fft_hp(crackle, 1500) * 0.05


# ------------------------------------------------------------------- arrange
mix = np.zeros(N)

# Chord progression in A minor: Am9 - Fmaj7 - Cmaj7 - G6  (2 bars each, 4 beats/bar)
A2, C3, E3, G3, B3 = 110.0, 130.81, 164.81, 196.0, 246.94
F2, A2f, C3f, E3f = 87.31, 110.0, 130.81, 164.81
C3c, E3c, G3c, B3c = 130.81, 164.81, 196.0, 246.94
G2, B2, D3, F3s = 98.0, 123.47, 146.83, 174.61

chords = [
    ([A2 * 2, C3, E3, G3, B3], A2, [A2, C3, E3]),
    ([F2 * 2, A2f, C3f, E3f], F2, [F2, A2f, C3f]),
    ([C3c * 2, E3c, G3c, B3c], C3c, [C3c, E3c, G3c]),
    ([G2 * 2, B2, D3, F3s], G2, [G2, B2, D3]),
]

BAR = 4 * BEAT
bar = BAR
n_bars = int(np.ceil(DUR / bar)) + 1
for b in range(n_bars):
    t0 = BEAT0 + b * BAR
    ch, root, arp = chords[b % 4]
    if t0 < DUR:
        place(mix, pad(ch, bar * 1.05), t0, 2.2)
    # arpeggio 8ths
    for k in range(8):
        tt = t0 + k * BEAT / 2
        if tt >= DUR:
            break
        if TRANS_A <= tt < TRANS_B:      # strip back for the breakdown
            continue
        note = arp[k % len(arp)] * (2 if k >= 4 else 1)
        place(mix, pluck(note, 0.8, 0.55), tt, 2.6 if k % 2 == 0 else 1.9)

# drums (enter after 1 bar, drop out at transition, return)
t = BEAT0
bar_i = 0
while t < DUR - 0.3:
    bi = int(t / bar) % 4
    beat_in_bar = (t % bar) / BEAT
    intro = t < BEAT0 + BAR
    def trans_at(tt):
        return TRANS_A <= tt < TRANS_B
    # four-on-the-floor: one kick per beat so the picture punch lands on it
    for off in (0.0, 1.0, 2.0, 3.0):
        tt = t + off * BEAT
        if tt < DUR and not trans_at(tt):
            g = 0.55 if intro else 1.0
            place(mix, kick(), tt, 0.30 * g)
    # 808 follows the kick, root on 1 and 3, fifth on 2 and 4
    for off, mult in ((0.0, 1.0), (1.0, 1.5), (2.0, 1.0), (3.0, 1.5)):
        tt = t + off * BEAT
        if tt < DUR and not intro and not trans_at(tt):
            freq = root * mult
            if freq < 90:
                freq *= 2
            place(mix, sub808(freq, 0.9), tt, 0.22)
    # clap on 2 and 4
    for off in (1.0, 3.0):
        tt = t + off * BEAT
        if tt < DUR and not intro and not trans_at(tt):
            place(mix, clap(), tt, 0.85)
    # hats
    for k in range(16):
        tt = t + k * BEAT / 4
        if tt >= DUR:
            break
        swing = 0.018 if k % 2 else 0.0
        if trans_at(tt):
            continue
        g = 0.32 if intro else (0.85 if k % 4 == 2 else 0.5)
        if k % 8 == 6 and not intro:
            place(mix, hat(open_=True), tt + swing, 0.55)
        else:
            place(mix, hat(), tt + swing, g * 0.55)
    t += BAR

# snare fill before transition
for k in range(4):
    tt = CUT - 2 * BEAT + k * BEAT / 2
    place(mix, snare(), tt, 0.38 + k * 0.11)

# transition fx, crest land right on the visual cut at 9.10
place(mix, riser(2.0), TRANS_A - 2.0, 0.95)
place(mix, whoosh(1.05), TRANS_A - 0.05, 1.0)
place(mix, whoosh(0.75), CUT - 0.35, 0.55)
place(mix, boom(1.9), CUT, 1.55)
# texture
mix += vinyl(DUR) * 0.5

# gentle master: DC block, soft clip, fade in/out, normalise
mix = fft_hp(mix, 42)
mix = mix + fft_bp(mix, 700, 4500) * 0.55
# spectral tilt: tame 100-350 mud, lift presence/air
_X = np.fft.rfft(mix); _f = np.fft.rfftfreq(len(mix), 1 / SR)
_tilt = np.ones_like(_f) * 1.0
_mud = (_f > 90) & (_f < 360)
_tilt[_mud] = 0.62
_pres = (_f >= 900) & (_f < 6000)
_tilt[_pres] = 1.45
_air = _f >= 6000
_tilt[_air] = 1.6
mix = np.fft.irfft(_X * _tilt, len(mix))
fi = int(0.05 * SR)
mix[:fi] *= np.linspace(0, 1, fi)
fo = int(1.4 * SR)
mix[-fo:] *= np.linspace(1, 0, fo) ** 1.2
mix = np.tanh(mix * 1.15)
mix /= max(np.abs(mix).max(), 1e-9)
mix *= 0.82
# subtle stereo: widen highs
side = fft_hp(mix, 900) * 0.12
L = mix + side
R = mix - side
out = np.stack([L, R], axis=1)
out = (np.clip(out, -1, 1) * 32767).astype(np.int16)

with wave.open("build/bed.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(out.tobytes())
print("wrote build/bed.wav", out.shape[0] / SR, "s")
