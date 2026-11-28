"""Synthesized music bed + SFX for the Emu War short, mixed under voice.mp3 -> mix_raw.wav
Music sits at 50% of the voice RMS (-6 dB); SFX peaks stay at or below 50% of the voice peak."""
import numpy as np, subprocess, wave

SR = 48000
FPS = 30
TOTAL = 2022
DUR = TOTAL / FPS
N = int(DUR * SR)
rng = np.random.default_rng(1932)
F = lambda f: f / FPS

def load_voice():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "voice.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).copy(); out = np.zeros(N, np.float32); out[:min(N, len(v))] = v[:N]; return out

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)
def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)
def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

# ---------------- music: outback oom-pah (G major) ----------------
music = np.zeros(N, np.float32)
BPM = 112; beat = 60 / BPM
prog = [(43, [55, 59, 62]), (48, [60, 64, 67]), (50, [57, 62, 66]), (43, [55, 59, 62])]   # G C D G
def banjo(f, dur=0.30):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((0.55 ** k) * np.sin(2 * np.pi * f * (k + 1) * t) for k in range(7))
    return (s * env(n, 0.002, dur * 0.28)).astype(np.float32)
def tuba(f, dur=0.34):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) ** 1.2 for k in range(6))
    return lp_fast((s * env(n, 0.012, dur * 0.5)).astype(np.float32), 700)
def woodblock():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 900 * t) * np.exp(-t * 55) + hp_fast(noise(0.09), 2000) * np.exp(-t * 80) * 0.3).astype(np.float32)
def whistle(f, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * f * t + 6 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / 0.2)
    return (np.sin(ph) * np.minimum(1, t / 0.03) * np.minimum(1, (dur - t) / 0.06).clip(0)).astype(np.float32)

# didgeridoo-style drone intro (hook), then the march from the face-off
dn = int(F(72) * SR); td = np.arange(dn) / SR
did = (np.mod(np.cumsum(73.4 * (1 + 0.02 * np.sin(2 * np.pi * 0.6 * td))) / SR, 1) < 0.5).astype(np.float32) * 2 - 1
did = lp_fast(did * (0.7 + 0.3 * np.sin(2 * np.pi * 2.2 * td)), 420) * np.minimum(1, td / 0.3) * np.minimum(1, (F(72) - td) / 0.5).clip(0)
place(music, did, 0, 0.9)
MUSIC_START, MUSIC_END = F(72), F(1892)
mel = [67, 71, 74, 71, 72, 69, 66, 69, 71, 74, 79, 74, 71, 67, 66, 67]       # simple whistled tune, one note per half bar
bar = 0; tt = MUSIC_START
while tt < MUSIC_END:
    root, ch = prog[bar % 4]
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_END: break
        if b % 2 == 0: place(music, tuba(midi(root)), tb, 0.55)
        else:
            for m in ch: place(music, banjo(midi(m)), tb, 0.13)
        if b == 3: place(music, woodblock(), tb + beat / 2, 0.22)
    if (bar // 2) % 2 == 1 and tt + beat * 2 < MUSIC_END:
        place(music, whistle(midi(mel[(bar * 2) % 16]), beat * 1.6), tt, 0.16)
        place(music, whistle(midi(mel[(bar * 2 + 1) % 16]), beat * 1.6), tt + beat * 2, 0.16)
    bar += 1; tt += beat * 4
# golden-hour landing: soft held G chord from the finale
pad_n = N - int(MUSIC_END * SR); tp = np.arange(pad_n) / SR
pad = sum(np.sin(2 * np.pi * midi(m) * tp) for m in (43, 55, 59, 62, 67)) * np.minimum(1, tp / 1.2) * np.minimum(1, (DUR - MUSIC_END - tp) / 1.0).clip(0)
place(music, lp_fast(pad.astype(np.float32), 900), MUSIC_END, 0.07)

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-t * 40))) * np.exp(-t * 14) + lp_fast(noise(d), 1200) * np.exp(-t * 30) * 0.5).astype(np.float32)
def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)
def emu_boom(d=0.9):   # the deep drumming call of an emu
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 78 * t * (1 + 0.15 * np.exp(-t * 6))) * np.exp(-t * 3.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 26 * t)) * np.minimum(1, t / 0.02)).astype(np.float32)
def trombone(notes=((58, 0.45), (57, 0.45), (56, 0.9))):   # sad "wah wah wah"
    out = []
    for m, d in notes:
        n = int(d * SR); t = np.arange(n) / SR
        f = midi(m) * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t)) * (1 - (0.05 * t / d if m == notes[-1][0] else 0))
        ph = np.cumsum(f) / SR
        s = sum(np.sin(2 * np.pi * ph * (k + 1)) / (k + 1) for k in range(8))
        wah = 600 + 1600 * np.sin(np.pi * t / d) ** 2
        out.append(lp_fast((s * env(n, 0.03, d * 2)).astype(np.float32), 1800) * np.minimum(1, (d - t) / 0.05).clip(0)); out.append(np.zeros(int(0.03 * SR), np.float32))
    return np.concatenate(out)
def engine(d, rpm=1.0):
    n = int(d * SR); t = np.arange(n) / SR
    ph = np.cumsum(32 * rpm * (1 + 0.1 * np.sin(2 * np.pi * 7 * t))) / SR
    s = (np.mod(ph, 1) < 0.25).astype(np.float32) * 2 - 1
    return lp_fast(s * 0.5 + noise(d) * 0.05, 380) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.5).clip(0) * 2.2
def stampede(d, dens=14):
    out = np.zeros(int(d * SR), np.float32)
    for _ in range(int(d * dens)):
        tk = rng.uniform(0, d - 0.3); i = int(tk * SR); g = thunk(rng.uniform(55, 110), 0.25) * rng.uniform(0.3, 1.0); out[i:i + len(g)] += g[: len(out) - i]
    t = np.arange(len(out)) / SR
    return out * np.minimum(1, t / 0.5) * np.minimum(1, (d - t) / 0.6).clip(0) + lp_fast(noise(d), 300) * 0.5 * np.minimum(1, t / 0.5)
def gunshot():
    d = 0.22; n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(noise(d), 500) * np.exp(-t * 28) * 1.2 + thunk(140, d) * 0.9).astype(np.float32)
def clank():
    d = 0.4; n = int(d * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(540, 14), (1330, 20), (2210, 30)]) * 0.35 + hp_fast(noise(d), 3000) * np.exp(-t * 90) * 0.4).astype(np.float32)
def pop():
    d = 0.18; n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (300 + 700 * np.exp(-t * 40)) * t) * np.exp(-t * 22)).astype(np.float32)
def rimshot():
    sn = hp_fast(noise(0.2), 700) * np.exp(-np.arange(int(0.2 * SR)) / SR * 22)
    out = np.zeros(int(1.5 * SR), np.float32); out[: len(sn)] += sn; out[int(0.22 * SR): int(0.22 * SR) + len(sn)] += sn * 0.8
    cym = hp_fast(noise(0.9), 5000) * np.exp(-np.arange(int(0.9 * SR)) / SR * 5); out[int(0.45 * SR): int(0.45 * SR) + len(cym)] += cym * 0.5
    return out
def rustle(d=0.8):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 7000), 2500) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t))) * np.sin(np.pi * t / d)).astype(np.float32)
def step():
    return thunk(120, 0.12) * 0.6
def plink():
    n = int(1.5 * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1568, 3), (2349, 5)]) * 0.3).astype(np.float32)
def wind(d):
    n = int(d * SR); t = np.arange(n) / SR
    return lp_fast(noise(d), 700) * (0.35 + 0.25 * np.sin(2 * np.pi * 0.35 * t)) * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6).clip(0)

def S(sig, t0, g=1.0):
    # every sfx is peak-normalised first, so gains are relative loudness; long beds (engine, stampede, wind) sit lower
    sig = np.asarray(sig, np.float32); p = float(np.max(np.abs(sig))) or 1.0
    place(sfx, sig / p, t0, g * (0.4 if len(sig) > 1.5 * SR else 1.0))

# --- cues (frames) ---
S(emu_boom(), F(26), 0.9)                            # 1932 - the emu's deep drum
S(whoosh(0.5), F(64), 0.5)                           # pull back to the face-off
S(trombone(), F(158), 0.8); S(emu_boom(), F(172), 0.6)   # "dan mereka kalah"
S(wind(3.0), F(204), 0.5)                            # veterans become farmers
S(stampede(6.0), F(350), 1.0); S(whoosh(0.4), F(348), 0.5)   # 20,000 emus arrive
for k, f in enumerate((534, 546, 558)): S(pop(), F(f), 0.3)           # farmers beg
S(engine(2.0), F(590), 0.9)                          # the truck rolls in
for f in (596, 612, 628): S(pop(), F(f), 0.7)        # three soldiers
for f in (653, 672): S(clank(), F(f), 0.8)           # two machine guns
for i in range(5): S(thunk(110, 0.2), F(698 + i * 6), 0.7)   # ten thousand rounds (crates)
S(pop(), F(740), 0.5)                                # "easy plan"
S(emu_boom(0.7), F(815), 0.7)                        # emu refuses to line up
S(clank(), F(868), 0.8); S(clank(), F(878), 0.8)   # guns cocked
S(whoosh(0.5), F(898), 0.6); S(stampede(4.1, 18), F(904), 0.9)   # the mob scatters
S(engine(4.5, 1.6), F(1029), 0.7); S(whoosh(0.7), F(1090), 0.6)   # truck chases the fast emu
for f in range(1176, 1290, 6):                                # machine-gun bursts (misses)
    S(gunshot(), F(f), 0.9); S(gunshot(), F(f + 2), 0.75)
S(engine(3.0, 1.2), F(1300), 0.8)                    # the truck leaves
S(trombone(), F(1330), 0.8)                          # forces withdrawn
S(rustle(0.9), F(1392), 0.7); S(rimshot(), F(1430), 0.7)   # newspapers laugh
S(pop(), F(1465), 0.4)
for f in range(1536, 1566, 6): S(gunshot(), F(f), 0.9); S(gunshot(), F(f + 2), 0.7)
S(trombone(((57, 0.4), (56, 0.4), (54, 1.0))), F(1575), 0.8)   # still disappointing
for i, f in enumerate((1620, 1636, 1652)): S(thunk(100, 0.25), F(f), 0.7)
S(engine(2.8), F(1640), 0.5)
S(whoosh(1.0), F(1692), 0.4)
for k in range(5): S(step(), F(1832) + k * 0.55, 0.7)
S(trombone(((56, 0.4), (55, 0.4), (52, 1.2))), F(1840), 0.7)   # leaving in shame
S(wind(5.0), F(1892), 0.4)
S(emu_boom(1.0), F(1962), 0.8); S(plink(), F(2002), 0.6)

# ---------------- mix ----------------
voice = load_voice()
ve = np.abs(voice); k = int(0.05 * SR); ve = np.convolve(ve, np.ones(k) / k, "same")
duck = 1 - 0.5 * np.clip(ve / (ve.max() * 0.25), 0, 1)
active = np.convolve(np.abs(voice), np.ones(int(0.2 * SR)) / int(0.2 * SR), "same") > 0.02
v_rms = float(np.sqrt(np.mean(voice[active] ** 2)))
m_duck = music * duck
m_rms = float(np.sqrt(np.mean(m_duck[active] ** 2))) or 1.0
music_g = 0.5 * v_rms / m_rms                                    # music = 50% of voice RMS (-6 dB)
sfx_g = min(1.0, 0.5 * float(np.max(np.abs(voice))) / (float(np.max(np.abs(sfx))) or 1))   # sfx peaks <= 50% of voice peak
mix = voice + m_duck * music_g + sfx * sfx_g
mix = np.tanh(mix * 0.95) / np.tanh(0.95)
fade = int(0.04 * SR); mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open("mix_raw.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("ok %.2fs  voice_rms=%.3f music_gain=%.2f sfx_gain=%.2f" % (len(pcm) / SR, v_rms, music_g, sfx_g))
