// Screencast frames -> a constant 30 fps master video, each frame held until the next one's time.
// Usage: node scripts/video/master.mjs <take-dir>
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const dir = process.argv[2];
const { frames, end } = JSON.parse(fs.readFileSync(`${dir}/take.json`, 'utf8'));
let list = 'ffconcat version 1.0\n';
frames.forEach(([file, t], i) => {
  const next = i + 1 < frames.length ? frames[i + 1][1] : end;
  list += `file '${file}'\nduration ${Math.max(0.001, next - t).toFixed(4)}\n`;
});
list += `file '${frames.at(-1)[0]}'\n`; // the concat demuxer needs the last file twice for its duration to count
fs.writeFileSync(`${dir}/frames.ffconcat`, list);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${dir}/frames.ffconcat`,
  '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', `${dir}/master.mp4`], { stdio: 'inherit' });
console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size', '-of', 'csv=p=0', `${dir}/master.mp4`]).toString().trim());
