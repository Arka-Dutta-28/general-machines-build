"""Narrate the demo with a Kokoro voice, on this machine, and fit the picture to the voice.

Usage (venv in README.md):
  CUDA_DEVICE_ORDER=PCI_BUS_ID CUDA_VISIBLE_DEVICES=1 <venv>/bin/python scripts/video/narrate.py \
      <take-dir> <work-dir> [--voice af_heart] [--speed 0.84] [--out docs/demo-voice.mp4] [--plan 3.2]

narration.txt holds one sentence per line, each tied to an action the recorder marked ("s2-close | Now I close it").
Kokoro-82M reads each sentence; Whisper checks that it says every word, and warns if not. A line is never sped up
after it is made. Each sentence starts LEAD after its action. Where a sentence needs more time than the footage has,
the picture holds a frame once the change has settled (or slows, for a camera move marked "slow"); where the footage
runs longer than the sentence plus MAX_GAP, it plays faster (a callout excepted), so no pause between sentences is
longer than MAX_GAP. The picture is <take-dir>/cut.mp4, the silent cut with its captions and callouts.
--plan prints that timing from sentence lengths estimated at the given words per second, without making audio.
"""
import argparse, difflib, json, re, subprocess
from pathlib import Path

import numpy as np

here = Path(__file__).parent
ap = argparse.ArgumentParser()
ap.add_argument('take', help='take folder: take.json, scenes.json and cut.mp4, the silent cut (cut.mjs)')
ap.add_argument('work', help='work folder')
ap.add_argument('--voice', default='af_heart', help='Kokoro voice; its first letter is the language: a American, b British English')
ap.add_argument('--speed', type=float, default=0.84, help="Kokoro's own pace: 0.84 gives af_heart about 3.2 words/s")
ap.add_argument('--out', help='narrated video (default <work>/demo-voice.mp4)')
ap.add_argument('--plan', type=float, metavar='WORDS_PER_S', help='print the timing only, sentence lengths estimated')
a = ap.parse_args()
work = Path(a.work); work.mkdir(parents=True, exist_ok=True)
LEAD, GAP, MAX_GAP, END_GAP, HOLD_AFTER = 0.15, 0.4, 0.6, 1.0, 1.5  # seconds
MAX_SPEED, CALLOUT_DELAY, CALLOUT_LEN = 2.0, 0.25, 2.2  # a callout always plays at full length
SR = 48000

# Actions in cut time: a mark's time in the take, moved to where its scene sits in the cut.
take = json.load(open(Path(a.take) / 'take.json')); scenes = json.load(open(Path(a.take) / 'scenes.json'))
marks = {n: t - take['frames'][0][1] for n, t in take['marks']}
callouts = {n for n, _ in take['callouts']}
def cut_time(name):
    t = marks[name]
    s = next(s for s in scenes if s['from'] - 1e-3 <= t < s['from'] + s['len'] + 1e-3)  # scenes.json rounds to 1 ms
    return s['start'] + t - s['from'] + (CALLOUT_DELAY if name in callouts else 0)  # a callout fades in after its mark
end = max(s['start'] + s['len'] for s in scenes)
windows = [(c, c + CALLOUT_LEN) for c in (cut_time(n) for n in callouts)]
beats = []
for line in open(here / 'narration.txt'):
    if line.strip() and not line.startswith('#'):
        f = [x.strip() for x in line.split('|')]
        beats.append(dict(mark=f[0], text=f[1], slow=f[2:] == ['slow'], at=cut_time(f[0])))
assert all(b['at'] < c['at'] for b, c in zip(beats, beats[1:])), 'narration.txt must follow the order of the cut'

ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()
def say(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (f' {ONES[n % 10]}' if n % 10 else '')
    if n < 1000: return f'{ONES[n // 100]} hundred' + (f' {say(n % 100)}' if n % 100 else '')
    return f'{say(n // 1000)} thousand' + (f' {say(n % 1000)}' if n % 1000 else '')
def words(t):  # Whisper writes "10 000 square meters" and "12.5"; the script says "ten thousand square metres"
    t = re.sub(r'(\d)[ ,](?=\d{3}\b)', r'\1', t.lower())
    t = re.sub(r'(\d+)\.5\b', lambda m: f'{say(int(m[1]))} and a half', t)
    t = re.sub(r'\d+', lambda m: say(int(m[0])), t)
    return [{'meters': 'metres', 'meter': 'metre', 'soy': 'soi'}.get(w, w) for w in re.sub(r"[^a-z' ]", ' ', t.replace('-', ' ')).split()]
assert words('On SOI 31, an 11-meter road: 10 000 square meters, 54,000 or 12.5 m') == \
    'on soi thirty one an eleven metre road ten thousand square metres fifty four thousand or twelve and a half m'.split()

def plan(durs):
    """The picture's time map: per sentence, the footage from its action to the next, held, slowed or sped up."""
    rows, O = [], 0.0
    for i, (b, d) in enumerate(zip(beats, durs)):
        a0, b0 = b['at'], (beats[i + 1]['at'] if i + 1 < len(beats) else end)
        c = min(max([a0] + [e for s, e in windows if s < b0 and e > a0]), b0)  # where the last callout here ends
        last = i + 1 == len(beats)
        v, need, most = b0 - a0, LEAD + d + (END_GAP if last else GAP), LEAD + d + (1.5 if last else MAX_GAP)
        if v < need:
            mode, o = ('slow' if b['slow'] else 'hold'), need
        elif v > most:  # play any callout at full length, and the footage after it faster
            mode, o = 'faster', max(need, (c - a0) + (b0 - c) / MAX_SPEED)
        else:
            mode, o = 'as is', v
        shown = [s for s, _ in windows if a0 <= s < b0]  # hold once the change has settled: 1 s into a callout, else HOLD_AFTER
        rows.append(dict(mark=b['mark'], at=a0, to=b0, callout_end=c, out=O, len=o, mode=mode, hold=min(shown[0] + 1.0 if shown else a0 + HOLD_AFTER, b0 - 0.05), d=d,
                         gap=o - LEAD - d))
        O += o
    return rows, O

def ff(*args): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *map(str, args)], check=True)

if a.plan:
    durs = [len(words(b['text'])) / a.plan for b in beats]
else:
    import soundfile as sf
    from kokoro import KPipeline
    from faster_whisper import WhisperModel
    tts = KPipeline(lang_code=a.voice[0], repo_id='hexgrad/Kokoro-82M', device='cuda')
    asr = WhisperModel('large-v3', device='cuda', compute_type='float16')
    def trim(w, sr=24000, top_db=40, pad=0.05):  # leading and trailing silence: 10 ms frames within top_db of the loudest
        n = int(0.01 * sr); r = 20 * np.log10(np.sqrt((w[:len(w) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-12)
        i = np.nonzero(r > r.max() - top_db)[0]
        return w[max(0, i[0] * n - int(pad * sr)):(i[-1] + 1) * n + int(pad * sr)]
    clips, report = [], []
    for i, b in enumerate(beats):
        w = trim(np.concatenate([x.numpy() for _, _, x in tts(b['text'], voice=a.voice, speed=a.speed)]))
        raw, path = work / f'{i:02d}-raw.wav', work / f'{i:02d}.wav'
        sf.write(raw, w, 24000)
        ff('-i', raw, '-af', f'afade=t=in:d=0.01,afade=t=out:st={len(w) / 24000 - 0.05:.3f}:d=0.05', '-ar', SR, path)
        heard = ' '.join(s.text.strip() for s in asr.transcribe(str(path), language='en', beam_size=5)[0])
        ops = difflib.SequenceMatcher(None, words(b['text']), words(heard)).get_opcodes()
        diffs = [f"{' '.join(words(b['text'])[p:q])} -> {' '.join(words(heard)[r:t])}" for op, p, q, r, t in ops if op != 'equal']
        clips.append(sf.read(path, dtype='float32')[0])
        report.append(dict(mark=b['mark'], text=b['text'], seconds=round(len(clips[-1]) / SR, 2), heard=heard, diffs=diffs))
        print(f"{b['mark']:16} {len(clips[-1]) / SR:5.2f} s" + (f'  WARNING, Whisper heard: {diffs}' if diffs else ''), flush=True)
    print(f"{sum(len(words(b['text'])) for b in beats) / sum(len(c) / SR for c in clips):.2f} words/s at speed {a.speed}")
    durs = [len(c) / SR for c in clips]

rows, total = plan(durs)
print(f"{'action':16} {'cut s':>6} {'out s':>6} {'line s':>6} {'gap s':>5}  picture")
for r in rows:
    how = {'hold': f"holds {r['len'] - (r['to'] - r['at']):.2f} s at {r['out'] + r['hold'] - r['at']:.2f}",
           'slow': f"slows to {(r['to'] - r['at']) / r['len']:.2f}x", 'as is': '',
           'faster': f"plays {(r['to'] - r['callout_end']) / (r['len'] - r['callout_end'] + r['at']):.2f}x" + (f" after the callout, from {r['out'] + r['callout_end'] - r['at']:.2f}" if r['callout_end'] > r['at'] else '')}[r['mode']]
    print(f"{r['mark']:16} {r['at']:6.2f} {r['out']:6.2f} {r['d']:6.2f} {r['gap']:5.2f}  {how}")
print(f'total {total:.2f} s; longest pause between sentences {max(r["gap"] for r in rows[:-1]):.2f} s')
if a.plan: raise SystemExit

# Picture: one time map, input seconds T to output seconds; fps=30 repeats the frame before a hold, drops frames when faster.
terms = []
for r in rows:
    v, c = r['to'] - r['at'], r['callout_end']
    k1 = k2 = 1.0; e = 0.0  # speed before and after c (output s per input s); a hold of e s at r['hold']
    if r['mode'] == 'hold': e = r['len'] - v
    elif r['mode'] == 'faster': k2 = (r['len'] - (c - r['at'])) / (r['to'] - c)
    else: k1 = k2 = r['len'] / v
    upto = r['to'] + (1 if r is rows[-1] else 0)
    terms.append(f"gte(T,{r['at']:.4f})*lt(T,{upto:.4f})*({r['out']:.4f}+(T-{r['at']:.4f})*{k1:.5f}+gte(T,{c:.4f})*(T-{c:.4f})*{k2 - k1:.5f}"
                 f"+gte(T,{r['hold']:.4f})*{e:.4f})")
ff('-i', Path(a.take) / 'cut.mp4', '-vf', f"setpts='({'+'.join(terms)})/TB',fps=30", '-t', f'{total:.3f}', '-an',
   '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', work / 'picture.mp4')
# Sound: each line at its action plus LEAD, nothing else; two-pass loudnorm to -16 LUFS; mux.
track = np.zeros(int((total + 2) * SR), np.float32)
for r, c in zip(rows, clips):
    s = int((r['out'] + LEAD) * SR); track[s:s + len(c)] += c
sf.write(work / 'mix.wav', track[:int(total * SR)], SR)
LN = 'loudnorm=I=-16:TP=-1.5:LRA=11'
m = json.loads(re.findall(r'\{[^{}]*\}', subprocess.run(['ffmpeg', '-i', work / 'mix.wav', '-af', f'{LN}:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
ff('-i', work / 'mix.wav', '-af', f"{LN}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",
   '-ar', SR, work / 'narration.wav')
out = a.out or work / 'demo-voice.mp4'
ff('-i', work / 'picture.mp4', '-i', work / 'narration.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', out)
json.dump(dict(rows=rows, lines=report), open(work / 'narration.json', 'w'), indent=1)
lufs = re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-i', str(out), '-map', '0:a', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]
print(f'{out}: {total:.2f} s, narration at {lufs} LUFS integrated')
