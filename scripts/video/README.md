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

- `record.mjs` drives the live site in headless Chrome and saves Chrome's screencast frames with their times. It logs a mark at the start and end of each scene and at each callout. At each callout it also saves a 2x screenshot of the panel region. Scenes are recorded in the order 1, 2, 3, 4, 5, 7, 8, 6: scene 6 (Soi 31) needs its own plot, so it comes last.
- `master.mjs` holds each frame until the next one's time, and writes a 30 fps `master.mp4`.
- `cut.mjs` cuts the scenes at their marks in storyboard order, then burns in the captions and the framed callouts. The scene table (length and caption) and the callout table (size and place) are at its top.

The test injects two recording aids; the app is unchanged. Headless Chrome draws no pointer, so the test draws one with a ring on each click. It also keeps a handle on MapLibre's map, for a smooth camera and for the Soi 31 corners in screen points.

## Check after a take

- `take.json` has `log.errors` empty. `log.states` gives the figures at each step: plot 6,782 m²; 10,000, 30,000 and 54,256 m² at 8, 12 and 20 m; Soi 31 office 10,000 m² at 11 m and 17,920 m² at 12.5 m.
- `cut.mjs` prints each scene's length and each callout's time and place. The total must stay at 90 s or under.
- Look at a still from each callout: it must not cover the 3D or the caption.

## If the app changes

- The plot in scene 2 is a sketch in screen points of the first view at 1920 x 1080. It is drawn 1.25 times larger about its middle, just inside ย.10-4. If the first view or the layout changes, draw the sketch again.
- The callout places in `cut.mjs` suit these scenes. If the 3D moves, look at the stills and move the callouts.
