#!/usr/bin/env python3
"""fly-over sound design — 14.5 s, no library music, all synthesised.

bed (a low room tone + drone) → air under the flight → whoosh 8.66 (the rise)
→ whoosh 9.80 (the dive) → HIT 9.97 (the card lands) → warm pad to the end.

    python3 tools/flyover/audio.py out.wav
"""
import os
import struct
import sys
import wave

import numpy as np

SR = 48000
DUR = 14.5
t = np.arange(int(DUR * SR)) / SR
rng = np.random.default_rng(11)


def env(points):
    """piecewise-linear envelope from [(time, value), …]"""
    ts = np.array([p[0] for p in points], float)
    vs = np.array([p[1] for p in points], float)
    return np.interp(t, ts, vs, left=vs[0], right=vs[-1])


def band(x, lo, hi, soft=0.35):
    """fft band-pass with soft shoulders"""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    lo_e = max(20.0, lo * (1 - soft))
    m *= np.clip((f - lo_e) / max(1.0, lo - lo_e), 0, 1)
    hi_e = hi * (1 + soft)
    m *= np.clip((hi_e - f) / max(1.0, hi_e - hi), 0, 1)
    return np.fft.irfft(X * m, n=len(x))


def noise():
    return rng.normal(0, 1, len(t))


def sine(freq, phase=0.0):
    return np.sin(2 * np.pi * freq * t + phase)


def sweep(f0, f1, dur, at, curve=2.0):
    """exponential frequency sweep that starts at `at`"""
    out = np.zeros_like(t)
    i0 = int(at * SR)
    n = min(int(dur * SR), len(t) - i0)
    if n <= 0:
        return out
    tt = np.arange(n) / SR
    k = (tt / dur) ** curve
    f = f0 * (f1 / f0) ** k
    ph = 2 * np.pi * np.cumsum(f) / SR
    amp = np.exp(-tt / (dur * 0.42))
    out[i0:i0 + n] = np.sin(ph) * amp
    return out


# ---------------------------------------------------------------- bed
bed = (
    0.30 * sine(55.0) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * t))
    + 0.20 * sine(82.5, 1.1) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t + 2.0))
    + 0.10 * sine(110.3, 2.4)
    + 0.05 * sine(164.8, 0.7) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * t))
)
room = band(noise(), 120, 1800) * 0.035          # air of the studio
room *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.09 * t + 1.0)
bed_env = env([(0, 0), (0.9, 1.0), (7.8, 0.95), (8.9, 0.55), (9.9, 0.75), (14.5, 0.5)])

# ---------------------------------------------------------------- movement
air = band(noise(), 400, 3200) * env([(0, 0), (0.7, 0.10), (6.6, 0.16), (8.3, 0.05), (9.3, 0.0)])


def whoosh(at, dur, lo, hi, gain):
    body = band(noise(), lo, hi) * env([(at - 0.02, 0), (at + dur * 0.45, 1), (at + dur, 0)])
    return body * gain


rise = whoosh(8.62, 0.70, 260, 2400, 0.16)
dive = whoosh(9.76, 0.34, 600, 5200, 0.18)
lift = sweep(180, 420, 1.5, 7.75) * 0.045

# ---------------------------------------------------------------- hit
hit_sweep = sweep(120, 42, 0.60, 9.97, 1.6) * 1.0
click = band(noise(), 1800, 7000) * env([(9.97, 0), (9.985, 1), (10.06, 0)]) * 0.35
tail = band(noise(), 200, 1400) * env([(9.97, 0), (10.05, 0.5), (11.8, 0)]) * 0.06

# ---------------------------------------------------------------- pad
pad = (
    0.16 * sine(55.0) * env([(9.97, 0), (10.9, 1), (14.2, 0.9), (14.5, 0)])
    + 0.11 * sine(110.4, 0.4) * env([(9.97, 0), (10.9, 1), (14.2, 0.9), (14.5, 0)])
    + 0.06 * sine(164.9, 1.7) * env([(9.97, 0), (11.2, 1), (14.5, 0.4)])
)
pad *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.22 * t)

mono = bed * bed_env + room * bed_env + air + rise + dive + lift + hit_sweep + click + tail + pad

# ---------------------------------------------------------------- master
mono = np.tanh(mono * 1.4) / 1.4
mono *= 0.92 / max(1e-6, np.abs(mono).max())

# a little width: two slightly different delays + detune
left = mono
right = np.concatenate([np.zeros(int(0.008 * SR)), mono[:-int(0.008 * SR)]]) * 0.97
right += 0.02 * band(noise(), 200, 2600) * env([(0, 0), (2.0, 1.0), (14.0, 0.8)])
stereo = np.stack([left, right], 1)
# fade the very end
fade = np.clip((DUR - t) / 0.35, 0, 1)[:, None]
stereo *= fade

pcm = (np.clip(stereo, -1, 1) * 32767).astype("<i2")
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fly-track.wav"
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f"{out} · {DUR}s · {SR}Hz · peak {np.abs(stereo).max():.2f}")
