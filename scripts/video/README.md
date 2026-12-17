# Demo video (T21)

These scripts make `docs/demo.mp4` and `docs/demo-hook.gif` from the live site. They do not change the app.

## What it needs

- Node 22 and Playwright. If Playwright is not installed in this repo, set `PLAYWRIGHT_MODULE` to its entry point (`.../node_modules/playwright/index.mjs`), as for `tests/live-break-it.mjs`.
- Chrome. Set `GM_CHROME` to the binary, for example `/usr/bin/google-chrome`. Without it, Playwright uses its own Chromium.
- A GPU. The flags are for Linux with an NVIDIA card (60 fps at 1920 x 1080). Without a GPU, set `GM_GL=swiftshader`. The CPU then renders at about 20 fps and the orbit is less smooth.
- ffmpeg 6.1 or later, with libx264 and drawtext (the closing card uses `text_align`).
- ImageMagick 6 (`convert`, `identify`) for the callout frames.
- The Noto Sans SemiBold font. Set `FONT` if it is not at `/usr/share/fonts/truetype/noto/NotoSans-SemiBold.ttf`.
- About 1.5 GB of free disk for one take. Put the take folder outside the repo.

## How to make it again

```sh
TAKE=../demo-take                                  # outside the repo: the frames are about 1.3 GB
node scripts/video/record.mjs $TAKE                # about 2 min: frames, take.json, callouts/
node scripts/video/master.mjs $TAKE                # the frames as a 30 fps master.mp4
node scripts/video/cut.mjs $TAKE docs/demo.mp4 23  # scenes in order, captions, callouts; crf 23
ffmpeg -y -t 8 -i docs/demo.mp4 -vf "fps=8,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none" docs/demo-hook.gif
```

`record.mjs` takes a second argument for another URL, such as a local build.

## What each script does

- `record.mjs` drives the live site in headless Chrome and saves Chrome's screencast frames with their times. It logs a mark at the start and end of each scene, at each callout, and at each action: every click (at mouse-down), hover, key run and drag. At each callout it also saves a 2x screenshot of the panel region. Scenes are recorded in the order 1, 2, 3, 4, 5, 7, 8, 6: scene 6 (Soi 31) needs its own plot, so it comes last.
- `master.mjs` holds each frame until the next one's time, and writes a 30 fps `master.mp4`.
- `cut.mjs` cuts the scenes at their marks in storyboard order, then burns in the captions and the framed callouts. The scene table (length and caption) and the callout table (size and place) are at its top. It also writes `scenes.json` into the take folder: where each scene sits in the cut and in the take.

The test injects two recording aids; the app is unchanged. Headless Chrome draws no pointer, so the test draws one with a ring on each click. It also keeps a handle on MapLibre's map, for a smooth camera and for the Soi 31 corners in screen points.

## Check after a take

- `take.json` has `log.errors` empty. `log.states` gives the figures at each step: plot 6,782 m²; 10,000, 30,000 and 54,256 m² at 8, 12 and 20 m; Soi 31 office 10,000 m² at 11 m and 17,920 m² at 12.5 m.
- `cut.mjs` prints each scene's length and each callout's time and place. The total must stay at 90 s or under.
- Look at a still from each callout: it must not cover the 3D or the caption.

## If the app changes

- The plot in scene 2 is a sketch in screen points of the first view at 1920 x 1080. It is drawn 1.25 times larger about its middle, just inside ย.10-4. If the first view or the layout changes, draw the sketch again.
- The callout places in `cut.mjs` suit these scenes. If the 3D moves, look at the stills and move the callouts.

## Narrated version (T22)

`narrate.py` makes `docs/demo-voice.mp4`: the demo with a spoken track in the Kokoro voice `af_heart`, made on this machine with Kokoro-82M (hexgrad, Apache 2.0 licence). Each sentence describes an action as it happens, and the picture is fitted to the voice. `docs/demo.mp4` stays silent.

### What it needs

- A Python venv outside the repo with `kokoro` (0.9.4, with `misaki[en]`) and `faster-whisper`, with `HF_HOME` on a disk with room (a `sitecustomize.py` in the venv sets it for every way Python starts). The Kokoro weights take about 310 MB and Whisper large-v3 3 GB.
- An NVIDIA GPU. Choose it with `CUDA_DEVICE_ORDER=PCI_BUS_ID CUDA_VISIBLE_DEVICES=<n>`.
- A take folder with `take.json`, `scenes.json` and `cut.mp4`, the silent cut at crf 14: `node scripts/video/cut.mjs $TAKE $TAKE/cut.mp4 14`.

### How to make it again

```sh
CUDA_DEVICE_ORDER=PCI_BUS_ID CUDA_VISIBLE_DEVICES=1 $VENV/bin/python scripts/video/narrate.py \
  $TAKE ../narration-work --out docs/demo-voice.mp4
```

Add `--plan 3.2` to print the timing first, with each sentence's length estimated at 3.2 words a second and no audio made. `--voice` and `--speed` choose another Kokoro voice and pace; the defaults, `af_heart` at 0.84, speak at about 3.2 words a second.

`narration.txt` has one sentence per line: the recorder mark it starts on, then the sentence. Write numbers as words, the way they are spoken. A third field, `slow`, makes a camera move slow down instead of holding a frame.

- **Sound.** Kokoro reads each sentence once, at `--speed`; a line is not sped up after that. Whisper transcribes each line, and the script warns if it does not hear every word.
- **Picture.** Each sentence starts 0.15 s after its action. If a sentence needs more time than the footage up to the next action, the picture holds a frame once the change has settled: 1 s into a callout, or else 1.5 s after the action. If the footage runs longer than the sentence and a 0.6 s pause, it plays faster, at most 2 times. A callout always plays at full length; only the footage after it plays faster. The captions and callouts are part of the picture, so they move with it.
- **Mix.** The lines only, normalised to −16 LUFS.

### Check after a run

- The table it prints: for each sentence, its action's time in the cut and in the output, its length, the pause after it, and any hold or change of speed. The last line gives the total length and the longest pause.
- A `WARNING` line names a sentence where Whisper heard a different word. Listen to it; respell the word in `narration.txt` if Kokoro says it wrongly.
- `narration.json` in the work folder lists each line (its length and what Whisper heard) and the time map.
- The last line gives the integrated loudness of the result.
