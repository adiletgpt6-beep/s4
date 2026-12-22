"""Original opening sound for S4: soft harp and bells in G sharp minor, the key of the song.
Usage: python3 scripts/opening-sound.py out.wav   (then encode to public/opening.m4a)"""
import sys, wave
import numpy as np

R = 48000
N = int(R * 10)
rng = np.random.default_rng(4)
dry = np.zeros((2, N))
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)


def add(sig, at, pan, gain):
    i = int(at * R)
    n = min(len(sig), N - i)
    dry[0, i:i + n] += sig[:n] * gain * np.cos((pan + 1) * np.pi / 4)
    dry[1, i:i + n] += sig[:n] * gain * np.sin((pan + 1) * np.pi / 4)


def harp(m, dur=3.2):
    t = np.arange(int(dur * R)) / R
    s = sum(np.sin(2 * np.pi * hz(m) * k * t) * np.exp(-t * (1.3 + 1.1 * k)) / k ** 1.5 for k in range(1, 7))
    return s * np.minimum(1, t / 0.004)


def bell(m, dur=4.0):
    t = np.arange(int(dur * R)) / R
    s = sum(a * np.sin(2 * np.pi * hz(m) * r * t) * np.exp(-t * d) for r, a, d in ((1, 1, 1.2), (2.01, .35, 2.2), (3.9, .1, 5)))
    return s * np.minimum(1, t / 0.006)


def pad(m, start, end):
    t = np.arange(int((end - start) * R)) / R
    env = np.minimum(1, t / 1.3) * np.minimum(1, (end - start - t) / 1.8)
    return sum(np.sin(2 * np.pi * hz(m) * (1 + d) * t + p) for d, p in ((0, 0), (.0021, 1), (-.0019, 2))) * env


for m in (44, 51, 56, 59, 63):
    add(pad(m, 0, 4.4), 0, rng.uniform(-.5, .5), .035)
for m in (40, 47, 56, 59, 63, 66):
    add(pad(m, 0, 6.8), 2.6, rng.uniform(-.5, .5), .035)
for i, m in enumerate((56, 63, 68, 71, 75, 78, 80, 83)):
    add(harp(m), .1 + i * .29, -.5 + i / 7, .17)
for i, m in enumerate((52, 59, 64, 68, 71, 75, 80, 83)):
    add(harp(m), 2.7 + i * .2, .5 - i / 7, .17)
for at, m in ((.12, 80), (1.35, 87), (2.75, 88), (3.95, 90), (4.6, 92)):
    add(bell(m), at, rng.uniform(-.6, .6), .07)
for at in np.linspace(.9, 4.6, 16):  # sparks of light
    add(bell(rng.choice([92, 95, 99, 102]), 1.6), at, rng.uniform(-.9, .9), .014)
# A small hall.
n = int(2.6 * R)
t = np.arange(n) / R
size = 2 ** int(np.ceil(np.log2(N + n)))
out = np.zeros((2, N))
for c in range(2):
    room = np.convolve(rng.standard_normal(n), np.ones(8) / 8, "same") * np.exp(-t * 2.6)
    room /= np.sqrt((room ** 2).sum())
    wet = np.fft.irfft(np.fft.rfft(dry[c], size) * np.fft.rfft(room, size), size)[:N]
    out[c] = dry[c] + .45 * wet
out *= np.minimum(1, (N / R - np.arange(N) / R) / 2)
out *= .5 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(R)
    f.writeframes((out.T * 32767).astype("<i2").tobytes())
