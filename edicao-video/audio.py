"""Gera trilha suave (piano elétrico + pad) e efeitos sonoros (pop, whoosh, brilho, ding),
e mixa tudo com a voz original. Uso: python3 audio.py <video-bruto> <saida.wav> [--sem-trilha]"""
import json, sys, subprocess
import numpy as np
from scipy.io import wavfile

SR = 48000
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def env(n, a, r):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / r)

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):  # filtro de 1 polo
        acc = (1 - a) * v + a * acc; y[i] = acc
    return y

# ---------- efeitos ----------
def pop():
    t = tt(0.12)
    f = 900 * np.exp(-t * 28) + 260
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.03)

def whoosh():
    t = tt(0.55)
    n = rng.normal(size=len(t))
    sweep = np.sin(np.pi * t / t[-1]) ** 2
    out = np.zeros_like(n); acc = 0.0
    for i in range(len(n)):  # passa-baixa variável que abre e fecha
        a = np.exp(-2 * np.pi * (300 + 3500 * sweep[i]) / SR)
        acc = (1 - a) * n[i] + a * acc; out[i] = acc
    return out * sweep * 2.2

def brilho():
    out = np.zeros(int(1.4 * SR))
    for k, m in enumerate([88, 91, 95, 100, 103]):
        s = int(k * 0.06 * SR); t = tt(1.4 - k * 0.06)
        out[s:s + len(t)] += np.sin(2 * np.pi * hz(m) * t) * env(len(t), 0.003, 0.35) * 0.3
    return out

def ding():
    t = tt(1.2)
    return sum(np.sin(2 * np.pi * hz(84) * r * t) * g for r, g in [(1, 1), (2.76, .35), (5.4, .12)]) * env(len(t), 0.002, 0.3) * 0.6

# ---------- trilha ----------
def trilha(dur):
    bpm = 72; beat = 60 / bpm; bar = 4 * beat
    # Fmaj9 - Em7 - Dm9 - Cmaj7 (suave, "beleza")
    acordes = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 64]]
    out = np.zeros(int((dur + 4) * SR))
    def nota(m, ini, d, g, brilho_=1.0):
        t = tt(d); f = hz(m)
        x = (np.sin(2 * np.pi * f * t) + 0.25 * brilho_ * np.sin(4 * np.pi * f * t) * np.exp(-t * 3)
             + 0.08 * np.sin(6 * np.pi * f * t) * np.exp(-t * 6))
        s = int(ini * SR); x = x * env(len(t), 0.008, d / 3) * g
        out[s:s + len(x)] += x[:len(out) - s]
    nb = int(dur / bar) + 1
    for b in range(nb):
        c = acordes[b % 4]; ini = b * bar
        nota(c[0] - 12, ini, bar * 1.1, 0.22)                           # baixo
        for k, m in enumerate(c[1:4]):
            nota(m, ini + k * 0.03, bar * 1.2, 0.11)                     # acorde
        for j, idx in enumerate([3, 4, 2, 4, 3, 1, 4, 2]):               # arpejo leve em colcheias
            if rng.random() < 0.75:
                nota(c[idx] + 12, ini + j * beat / 2, beat * 2, 0.05 + 0.02 * rng.random())
        # pad
        t = tt(bar * 1.3)
        pad = sum(np.sin(2 * np.pi * hz(m) * t * (1 + det)) for m in c[1:] for det in (-0.003, 0.003))
        s = int(ini * SR); pad = pad * np.sin(np.pi * t / t[-1]) * 0.018
        out[s:s + len(pad)] += pad[:len(out) - s]
    out = lowpass(out, 3500)
    out = out[:int(dur * SR)]
    fade = np.minimum(1, np.minimum(tt(dur) / 1.5, (dur - tt(dur)) / 2.5))
    return out * fade

def salvar(nome, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    wavfile.write(nome, SR, (x * 32767).astype(np.int16))

if __name__ == '__main__':
    bruto, saida = sys.argv[1], sys.argv[2]
    com_trilha = '--sem-trilha' not in sys.argv
    dur = json.load(open('props.json'))['duracao']
    d = 'public/sons'; subprocess.run(['mkdir', '-p', d])
    for nome, fn in [('pop', pop), ('whoosh', whoosh), ('brilho', brilho), ('ding', ding)]:
        salvar(f'{d}/{nome}.wav', fn())
    salvar(f'{d}/trilha_seca.wav', trilha(dur))
    # reverb suave na trilha
    subprocess.run(['sox', f'{d}/trilha_seca.wav', f'{d}/trilha.wav', 'reverb', '45', '50', '90', 'gain', '-n', '-1'], check=True)

    sfx = json.load(open('sfx.json'))
    ins = ['-i', bruto, '-i', f'{d}/trilha.wav']
    filt = ['[0:a]aresample=48000,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,'
            'equalizer=f=3000:t=q:w=1:g=2,asplit=2[voz][vozsc]',
            # trilha baixinha e com ducking quando ela fala
            '[1:a]volume=0.22[mus]', '[mus][vozsc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[musd]']
    tags = []
    for i, s in enumerate(sfx):
        ins += ['-i', f"{d}/{s['file']}.wav"]
        ms = int(s['at'] * 1000)
        filt.append(f"[{i + 2}:a]volume={s['vol'] * 0.55},adelay={ms}|{ms}[s{i}]")
        tags.append(f'[s{i}]')
    if not com_trilha:
        filt[0] = filt[0].replace(',asplit=2[voz][vozsc]', '[voz]'); filt = filt[:1]
        ins = ins[:2] + ins[4:]
        filt[1:] = [f.replace(f'[{i + 2}:a]', f'[{i + 1}:a]') for i, f in enumerate(
            [f"[{i + 2}:a]volume={s['vol'] * 0.55},adelay={int(s['at'] * 1000)}|{int(s['at'] * 1000)}[s{i}]" for i, s in enumerate(sfx)])]
    musica = '[musd]' if com_trilha else ''
    filt.append(f"[voz]{musica}{''.join(tags)}amix=inputs={(2 if com_trilha else 1) + len(tags)}:normalize=0,"
                f"loudnorm=I=-14:TP=-1.5:LRA=9,atrim=0:{dur}[out]")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', ';'.join(filt),
                    '-map', '[out]', '-ar', '48000', saida], check=True)
    print('áudio mixado em', saida)
