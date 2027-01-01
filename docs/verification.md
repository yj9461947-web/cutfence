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

## Review recovery checks in 0.3.2

Run `npm run test:browser` on the source and standalone builds. The tests mark the bottle for repair, keep the spelling change and filter the list down to one finding. Applying unchanged settings and rescanning must preserve the note without a discard prompt. The tests then cancel a rescan and simulate a frame read error. Both cases should restore the previous report and identify it as the last completed scan.

The mismatch test temporarily draws identical frames for both sides. Declining to discard unsaved decisions must preserve the original review. Restoring a JSON report with moved patches must still leave those findings unreviewed. The challenge test checks both languages, scoring, replay times and reset at a narrow viewport.

## Review and delivery checks in 0.3.0

Run `npm run verify` and `npm run demo`. On Linux, all 54 Node tests passed with zero skips on Node 20.20.2, 22.24.0 and 24.24.0 using FFmpeg 7.1.6. The TypeScript example and browser scenarios passed on the source and standalone pages in headless Chromium 149.

- Compare the two included WebM files with the included rules. On a local 15-scan repeat after the seek change, every run found the same two intervals. Browser decoders, time rounding and variable rates can still affect sampling.
- Use the four filters and inspect the two peaks in the pending queue. Pan one image and confirm that both move. Mark the bottle Keep and the title Fix. Only item 02 should appear in the SRT with its original ID and note. Mark both Keep and the SRT button should disable.
- The CLI tests parse the actual SRT with ffprobe to check cue times and durations. They also cover a blank visual track with an audio warning. The engine tests cover positive and negative offsets, hour rollover, note formatting and sub-millisecond ranges.
- The hosted build includes a clean copy of the offline app. A browser test disconnects the network, enters a temporary review note and downloads the app. It compares the bytes with a clean rebuild to check that the note and any footage stay out of the download.
- The browser tests cover local video loading, both UI languages, linked panning with pointer and keyboard input, saving and filtering decisions, and the fallback without a video-frame callback. Layout checks use 320, 390, 768 and 1280 px viewports. They do not establish native mobile or Safari support.

## Local validation for 0.2.0

| Environment | Observed |
| --- | --- |
| Linux, Node.js 20.20.2, 22.24.0 and 24.24.0, FFmpeg and ffprobe 7.1.6 | Each Node version passed 47 tests with zero skips, including four local action checks. |
| TypeScript 5.9.3 | Strict usage example compiled. |
| Linux, headless Chromium 149, Playwright | The source page and standalone HTML passed the browser scenario. |

The browser scenario exercises both languages, 390, 768 and 1280 px widths, region drawing, the wipe divider, illustrated exports, saved decisions, file decoding, audio, cancellation and local network isolation. It checks for HTTP and HTTPS requests during the local file run.

The local action tests simulate runner inputs, outputs and summary files. Hosted runner behavior, Windows, macOS, Safari and mobile devices need separate validation. A narrower viewport in Chromium is only a layout check. See the repository Actions tab for actual hosted results once published.
