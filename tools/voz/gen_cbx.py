# Genera la voz de los apuntes con Chatterbox es-ES (ResembleAI, MIT) en un trozo (shard) de la lista.
# Cada fragmento: hasta 3 intentos; se queda el que mejor entiende Whisper y con duración razonable.
import sys, os, json, re, time, difflib, unicodedata, subprocess
sys.path.insert(0, os.path.join(os.environ.get('CBX_SRC', 'cbx_src'), 'chatterbox', 'src'))
import numpy as np, soundfile as sf, torch
torch.set_num_threads(os.cpu_count() or 4)
from chatterbox.tts import ChatterboxTTS
import sherpa_onnx as so

shard, nsh = int(sys.argv[1]), int(sys.argv[2]); OUT = sys.argv[3]; os.makedirs(OUT, exist_ok=True)
items = json.load(open('list_norm.json'))
TRIES, OKS = (6, 0.95) if len(items) < 60 else (3, 0.88)  # con pocos fragmentos, más exigente
items = [it for i, it in enumerate(items) if i % nsh == shard]
m = ChatterboxTTS.from_pretrained('cpu'); m.prepare_conditionals('ref.wav', exaggeration=0.5)
W = 'whisper/sherpa-onnx-whisper-small/'
R = so.OfflineRecognizer.from_whisper(encoder=W+'small-encoder.int8.onnx', decoder=W+'small-decoder.int8.onnx', tokens=W+'small-tokens.txt', language='es', task='transcribe', num_threads=os.cpu_count() or 4)

U = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve']
def words(t):
    t = t.lower(); t = unicodedata.normalize('NFD', t); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = re.sub(r'\d', lambda m: ' '+U[int(m.group(0))]+' ', t)
    return re.sub(r'[^a-zñ ]', ' ', t).split()
def sim(a, b):
    # comparación por letras (Whisper escribe cifras; se compara sin números largos)
    A = ''.join(words(a)); B = ''.join(words(b)); return difflib.SequenceMatcher(None, A, B, autojunk=False).ratio()

def chunks(t, mx=220):
    if len(t) <= mx: return [t]
    out, cur = [], ''
    for p in re.split(r'(?<=[.;:])\s+', t):
        if len(p) > mx:
            sub = re.split(r'(?<=,)\s+', p)
        else: sub = [p]
        for s in sub:
            if cur and len(cur) + 1 + len(s) > mx: out.append(cur); cur = s
            else: cur = (cur + ' ' + s).strip()
    if cur: out.append(cur)
    return out

def synth(t):
    parts = []
    for c in chunks(t):
        w = m.generate(c, exaggeration=0.5, cfg_weight=0.5, temperature=0.8, language_id='es').squeeze(0).numpy()
        parts.append(w); parts.append(np.zeros(int(0.25 * m.sr), dtype=np.float32))
    return np.concatenate(parts[:-1]).astype(np.float32)

def post(x, sr):
    a = np.abs(x); thr = max(1e-3, a.max() * 0.02); idx = np.where(a > thr)[0]
    if len(idx): x = x[max(0, idx[0] - int(.03 * sr)):idx[-1] + int(.08 * sr)]
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9; x = x * (0.1 / rms); pk = np.abs(x).max()
    if pk > 0.95: x = x * 0.95 / pk
    return np.concatenate([np.zeros(int(.05 * sr)), x, np.zeros(int(.08 * sr))]).astype(np.float32)

def asr(x, sr):
    s = R.create_stream(); s.accept_waveform(sr, x); R.decode_stream(s); return s.result.text

log = open(f'{OUT}/log_{shard}.jsonl', 'a'); t0 = time.time()
for n, (key, txt) in enumerate(items):
    mp3 = f'{OUT}/{key[:2]}/{key}.mp3'
    if os.path.exists(mp3): continue
    best = None
    for tr in range(TRIES):
        x = post(synth(txt), m.sr); dur = len(x) / m.sr; exp = len(txt) / 17.6
        ok_dur = 0.45 * exp - 0.6 < dur < 1.9 * exp + 1.2
        # Whisper solo admite 30 s: comprobar por trozos de 25 s
        hs = []
        for i in range(0, len(x), 25 * m.sr): hs.append(asr(x[i:i + 25 * m.sr], m.sr))
        h = ' '.join(hs); s = sim(txt, h) if len(txt) > 14 else (1.0 if ok_dur else 0.0)
        score = s - (0 if ok_dur else 0.5)
        if not best or score > best[0]: best = (score, x, h, dur)
        if score >= OKS: break
    os.makedirs(os.path.dirname(mp3), exist_ok=True)
    sf.write('/tmp/x.wav', best[1], m.sr)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/x.wav', '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '48k', '-id3v2_version', '0', mp3], check=True)
    log.write(json.dumps([key, round(best[0], 3), round(best[3], 2), best[2]], ensure_ascii=False) + '\n'); log.flush()
    if n % 10 == 0: print(shard, n, '/', len(items), round(time.time() - t0), 's', flush=True)
print('done', shard, round(time.time() - t0), flush=True)
