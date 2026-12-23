# Reproduce the checks

These checks exercise known synthetic changes. They do not estimate accuracy on customer footage. See [setup](../CONTRIBUTING.md) for the required tools.

## The included edit

```sh
npm run demo
node bin/cutfence.cjs examples/baseline.webm examples/baseline.webm
node bin/cutfence.cjs examples/baseline.webm examples/revision.webm --rules examples/rules.json
```

The first command asserts the expected intervals. The second is a clean control. The last exits 1 with 10 of 32 samples flagged across 2.00–3.50 s and 5.50–6.50 s. Open [the illustrated HTML example](review-example.html) locally to see both peaks with reviewer notes. It was exported from the browser demo.

## Fault injection

Run `npm run fixtures` once in a fresh checkout to generate a three-second 320 × 180 clip at 25 fps plus variants. FFmpeg creates the audio tone and animated test pattern. The generator refuses to replace existing fixtures. To use a different empty folder, run `node tests/fixtures.cjs local/second-set`.

```sh
node bin/cutfence.cjs local/fixtures/original.mkv local/fixtures/glitch.mkv
node bin/cutfence.cjs local/fixtures/original.mkv local/fixtures/glitch.mkv --every-frame
node bin/cutfence.cjs local/fixtures/original.mkv local/fixtures/quiet.mkv --audio
node bin/cutfence.cjs local/fixtures/original.mkv local/fixtures/delayed.mkv --offset-ms=200
```

| Revision | Injected change | Expected result |
| --- | --- | --- |
| `glitch.mkv` | A rectangle on frame index 3 | Default 4 Hz misses it. Frame mode checks 75 frames and flags only 0.12–0.16 s. |
| `lost.mkv` | Removed audio track | CLI metadata warns about track count even with level checks off. |
| `quiet.mkv` | Silence for one second | With `--audio`, one quieter interval at 1.00–2.00 s, no visual flags. |
| `two.mkv` | Two distant rectangles | Two separate patch boxes on the same frame. |
| `delayed.mkv` | Five leading frames added | 11 flagged samples before alignment, zero after a 200 ms trim. Duration and offset warnings remain. |
| `vfr.mkv` | One source frame removed, presentation times retained | Comparing the file to itself in frame mode gives 74 comparisons. Comparing to the original fails in that mode. |

The [portrait test](../tests/portrait.test.cjs) also creates a 360 × 640 H.264/AAC MP4 with spaces and Chinese characters in the path. A subtitle-sized bar appears from frame 15 through 45 inclusive. Of 60 frames, 31 flag before masking. With a bottom 20% region and a 300-pixel minimum edit, the outside count falls to zero and the required change is observed. A rotation check verifies the displayed dimensions after a 90° rotation.

## Local validation for 0.2.0

| Environment | Observed |
| --- | --- |
| Linux, Node.js 20.20.2, 22.24.0 and 24.24.0, FFmpeg and ffprobe 7.1.6 | Each Node version passed 47 tests with zero skips, including four local action checks. |
| TypeScript 5.9.3 | Strict usage example compiled. |
| Linux, headless Chromium 149, Playwright | The source page and standalone HTML passed the browser scenario. |

The browser scenario exercises both languages, 390, 768 and 1280 px widths, region drawing, the wipe divider, illustrated exports, saved decisions, file decoding, audio, cancellation and local network isolation. It checks for HTTP and HTTPS requests during the local file run.

The local action tests simulate runner inputs, outputs and summary files. Hosted runner behavior, Windows, macOS, Safari and mobile devices need separate validation. A narrower viewport in Chromium is only a layout check. See the repository Actions tab for actual hosted results once published.
