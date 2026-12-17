// T21 cut: scenes from the take's master in storyboard order, captions and zoom-in callouts burned in, H.264.
// Usage: node scripts/video/cut.mjs <take-dir> <out.mp4> [crf]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [dir, out, crf = '23'] = process.argv.slice(2);
const { frames, marks, callouts } = JSON.parse(fs.readFileSync(`${dir}/take.json`, 'utf8'));
const at = Object.fromEntries(marks.map(([n, t]) => [n, t - frames[0][1]]));
const crops = Object.fromEntries(callouts);
// [scene mark, seconds kept, caption]. Each scene is cut at its mark; at most its recorded length.
const scenes = [
  ['s1', 6.0, 'What may developers build on this Bangkok plot?'],
  ['s2', 12.4, 'Draw any plot shape.'],
  ['s3', 12.0, 'Each rule changes the space, live.'],
  ['s4', 12.6, 'See what each rule takes away.'],
  ['s5', 15.0, 'Two designs, checked clause by clause.'],
  ['s6', 12.2, 'Condo or office: the rules switch.'],
  ['s7', 10.9, 'It warns outside the checked zone.'],
  ['s8', 7.0, 'Every limit cites its clause.\narka-dutta-28.github.io/general-machines-build'],
];
// Callouts: [mark, scene, resize % of the 2x crop (125 = 2.5x on-screen size), x, y]. Each sits on an
// empty part of the map, clear of the 3D in that scene and of the caption.
const placed = [
  ['c3-cap', 's3', 125, 'R', 30],
  ['c3-12', 's3', 125, 'R', 30],
  ['c3-20', 's3', 125, 'R', 30],
  ['c5-badges', 's5', 115, 'R', 30],
  ['c5-stops', 's5', 110, 'R', 660],
  ['c6-11', 's6', 120, 362, 30],
  ['c6-12.5', 's6', 120, 362, 30],
  ['c7-warn', 's7', 125, 'R', 118],
];
const RIGHT = 1525; // 'R': right edge just inside the results card (x 1544)
const font = process.env.FONT ?? '/usr/share/fonts/truetype/noto/NotoSans-SemiBold.ttf'; // the app's typeface
const parts = [];
const texts = [];
const start = {};
let t = 0;
scenes.forEach(([s, keep, caption], i) => {
  const len = Math.min(keep, at[`${s}e`] - at[s]);
  start[s] = [t, at[s], len];
  parts.push(`[0:v]trim=start=${at[s].toFixed(3)}:duration=${len.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
  fs.writeFileSync(`${dir}/cap${i}.txt`, caption);
  // Centred on the map between the two cards (x 346 to 1544), above the folded key.
  const size = caption.includes('.io/') ? 42 : 44;
  texts.push(`drawtext=fontfile=${font}:textfile=${dir}/cap${i}.txt:fontsize=${size}:fontcolor=white:box=1:boxcolor=0x1d2327@0.84:boxborderw=20:` +
    `line_spacing=14:text_align=C:x=945-text_w/2:y=968-text_h:enable='between(t,${(t + 0.25).toFixed(2)},${(t + len - 0.15).toFixed(2)})'`);
  console.log(s, 'from', at[s].toFixed(2), 'keep', len.toFixed(2), 'at', t.toFixed(2), caption.replace('\n', ' / '));
  t += len;
});
const total = t;
// Where each scene sits in the cut (start, len) and in the take (from, seconds after the first frame), for narrate.py.
fs.writeFileSync(`${dir}/scenes.json`, JSON.stringify(scenes.map(([s]) => ({ scene: s, start: +start[s][0].toFixed(3), len: +start[s][2].toFixed(3), from: +at[s].toFixed(3) }))));
// Framed callout images: crops at 2.5x (stacked if two), a white mat, a teal frame, a soft shadow.
const inputs = [];
const overlays = [];
placed.forEach(([name, scene, pct, x, y], k) => {
  const png = `${dir}/callout-${name}.png`;
  const files = crops[name].map((f) => `${dir}/${f}`);
  const stack = files.flatMap((f, i) => ['(', f, '-resize', `${pct}%`, ...(i ? ['-background', 'white', '-gravity', 'North', '-splice', '0x18'] : []), ')']);
  execFileSync('convert', [...stack, '-background', 'white', '-gravity', 'West', '-append', '-bordercolor', 'white', '-border', '14',
    '-bordercolor', '#0b7285', '-border', '4', '(', '+clone', '-background', 'black', '-shadow', '30x8+0+5', ')', '+swap',
    '-background', 'none', '-layers', 'merge', '+repage', png]);
  const [w] = execFileSync('identify', ['-format', '%w', png]).toString().split(' ').map(Number);
  const [t0, m0, len] = start[scene];
  const s0 = t0 + (at[name] - m0) + 0.25;
  const e0 = Math.min(s0 + 2.2, t0 + len - 0.05);
  const px = x === 'R' ? RIGHT - w : x;
  inputs.push('-loop', '1', '-framerate', '30', '-t', total.toFixed(2), '-i', png);
  overlays.push([k + 1, px, y, s0, e0]);
  console.log('callout', name, 'at', s0.toFixed(2), 'for', (e0 - s0).toFixed(2), 's, x', px, 'y', y, 'w', w);
});
let graph = `${parts.join(';')};${scenes.map((_, i) => `[v${i}]`).join('')}concat=n=${scenes.length}:v=1:a=0[cat];[cat]${texts.join(',')}[b0]`;
overlays.forEach(([input, x, y, s0, e0], k) => {
  graph += `;[${input}:v]format=rgba,fade=t=in:st=${s0.toFixed(2)}:d=0.2:alpha=1,fade=t=out:st=${(e0 - 0.2).toFixed(2)}:d=0.2:alpha=1[c${k}]` +
    `;[b${k}][c${k}]overlay=x=${x}:y=${y}:enable='between(t,${s0.toFixed(2)},${e0.toFixed(2)})':shortest=1[b${k + 1}]`;
});
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/master.mp4`, ...inputs, '-filter_complex', graph, '-map', `[b${overlays.length}]`, '-r', '30',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log('total', total.toFixed(2), 's;', execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', out]).toString().trim());
