# CutFence

**Check that a video edit changed only what you asked for.**

**[Try the live demo](https://yj9461947-web.github.io/cutfence/)** · [简体中文](README.zh-CN.md) · [Rule reference](docs/rules.md) · [GitHub Actions](docs/automation.md) · [Reproducible checks](docs/verification.md) · [Changelog](CHANGELOG.md)

An editor changes a price from $48 to $38. The new render also changes the perfume color and briefly misspells the title. Draw a box around the price, set the time range, and CutFence points you to the other changes.

[![Watch the price change, isolate the unexpected blue bottle, zoom in on the misspelling and leave a note.](docs/walkthrough.gif)](https://yj9461947-web.github.io/cutfence/)

[Single-file edition](https://cutfence.workspace-565281.chatgpt.site/) · [Releases](https://github.com/yj9461947-web/cutfence/releases) · [Still image](docs/compare.png) · [Example review subtitles](examples/review.srt) · [Report a problem](https://github.com/yj9461947-web/cutfence/issues/new?template=review.md)

CutFence runs on your machine. No API key, account, telemetry or model download. The browser app works offline. The same rules can run in a terminal, a Node.js project or CI.

## Try it in a minute

Try the [eight-second challenge](https://yj9461947-web.github.io/cutfence/challenge/?lang=en) to spot both changes before viewing the results.

1. [Open the live demo](https://yj9461947-web.github.io/cutfence/) in a desktop browser. To run offline, extract the repository and open **index.html** with its folders intact, or open a standalone HTML build.
2. The demo scans on load. Click **Inspect** on the second finding. The revision reads *Soliel* in place of *Soleil*. Try 4× zoom and drag either image to pan both.
3. Choose **Fix**, add “Correct the title to Soleil” and click **Done**. If the color change was intentional, mark the first finding **Keep**.
4. Choose **Export → Review subtitles**. You now have one cue for the title at 5.50–6.50 seconds. Or export the illustrated HTML for a reviewer without an editor.

The original animated example contains two deliberate regressions. No customer footage is included.

| Time | Expected behavior |
| --- | --- |
| 1.00–8.00 s | The price edit is permitted. The region must change by at least 8 sampled pixels at one or more sample times. |
| 2.00–3.50 s | Flag the change on the right. The liquid turns blue. |
| 5.50–6.50 s | Flag the text change on the left. |

CutFence measures pixels. The explanations above are the human interpretation of the demo. See the [illustrated review](https://yj9461947-web.github.io/cutfence/docs/review-example.html) with both comparison images and editor notes. The same report is included in the repository for offline use.

**How did the handoff go?** Tell us which step helped or got in the way. Use **Share feedback** at the bottom of the page to copy your message, app version and demo or local mode. Reply privately to the person who invited you, or [post a public issue](https://github.com/yj9461947-web/cutfence/issues/new?template=experience.md). Nothing is submitted automatically. Please leave out client details and footage.

## Review your own render

- **Open videos** loads two local files. Use matching timelines. If B has an extra 200 ms of leader, enter `200` under **Settings → Offset**. The trimmed portion remains a review warning.
- **Draw allowed area** marks where a change is permitted. Set its start and end in seconds. Leave the end blank to run to the end. Set **Required pixels** above zero to catch a missing edit. This cannot verify what the new text says.
- Use **Small text** for fine labels or **Re-encoded** to suppress isolated compression noise. Compare two unchanged exports before relying on a preset.
- **Compare audio levels** is optional. It checks 100 ms windows on audio the browser can decode. Missing or unreadable audio gets an explicit warning.
- **Scan videos** groups adjacent flagged samples. Click a row to inspect the peak. Left and right arrow keys step through sampling times. **Undo** restores a prior rule setting.

## Send notes back to an editor

Filter the results by **Pending**, **Fix** or **Keep**. Open **Inspect** and use its previous and next buttons to review that queue. The list refreshes when you close the inspector. An item marked **Keep** stays in the full report. The subtitle track includes all Pending and Fix visual findings, regardless of the active filter.

Import the UTF-8 SRT on a separate subtitle track at the **start of the untrimmed B file**. CutFence adds any skipped B leader to the cue times. Hide this track before final export. [Try both sample cues](examples/review.srt) with [the revision](examples/revision.webm). Audio and coverage warnings stay in the full report.

## Use in a pipeline

Install Node.js 20+ and FFmpeg with ffprobe on PATH. The CLI and library have no npm runtime dependencies. Run from the repository root.

```sh
node bin/cutfence.cjs examples/baseline.webm examples/baseline.webm
node bin/cutfence.cjs examples/baseline.webm examples/revision.webm --rules examples/rules.json
```

The first command exits 0. The second intentionally exits **1** with two intervals and **10 of 32** visual samples flagged. For a demonstration that exits 0 when the expected findings are present, run `npm run demo`.

```sh
# Compare every decoded frame for cuts with matching presentation timestamps
node bin/cutfence.cjs reference.mp4 revision.mp4 --every-frame --audio --json > review.json

# Reuse a browser rule file, trim B by 200 ms and generate a review brief
node bin/cutfence.cjs a.mp4 b.mp4 --rules rules.json --offset-ms=200 --markdown > brief.md

# Create review subtitles for the revision timeline
node bin/cutfence.cjs a.mp4 b.mp4 --rules rules.json --srt > review.srt

# Process multiple pairs, continuing when a single job fails
node bin/cutfence.cjs --batch examples/batch.json --json > batch-report.json
```

| Exit | Meaning |
| --- | --- |
| 0 | No measured issue or coverage warning. |
| 1 | Review a visual or audio change, a missing required edit or a coverage warning. |
| 2 | Bad input, unsupported timeline, invalid settings or a failed decode. |

The [automation guide](docs/automation.md) includes a working GitHub Action, batch example and typed Node API.

## Exports and privacy

| Output | What it contains |
| --- | --- |
| HTML | Offline, printable review with notes, timecodes and the first 12 pairs of peak images. |
| SRT | Time ranges on B, finding numbers, decisions, locations and notes. Omits approved items, file names, audio and coverage warnings. |
| PNG | Two current frames, boxes and the timeline. |
| Markdown | Named files, times, leading change boxes, audio findings and decisions. |
| Copy for Codex | Text only. File names and items marked Keep are omitted. Nothing is sent automatically. |
| Full JSON | Source metadata, rules, sample data and notes. Reopen the same sources and load the JSON to rescan and restore matching notes. |
| Rules JSON | Settings and permitted areas. No footage, review notes or source names. |

Choose **Scan again** to recheck the same videos under the same rules. When all visual findings match, CutFence keeps your decisions, notes and filter. Cancelling a rescan or hitting an error brings back the last completed results with a notice. Applying unchanged settings leaves the report in place.

Sessions are in memory. Export JSON before closing or replacing the pair. Check your file names, imagery and notes before sharing. See [security and privacy](SECURITY.md).

## Limits

These checks work best on aligned renders such as subtitles, advertising variations and software demos. Re-timing a scene, changing framing or regenerating a shot can flag many differences. The browser samples by time and can miss brief changes. Use the CLI’s `--every-frame` mode when timing matches. The analysis grid may still hide small details. Audio comparison checks level changes only. Human review is still needed for wording, identity, timing and artistic intent.

## Development

```sh
npm test
npm run bundle
```

See [Contributing](CONTRIBUTING.md) for browser and TypeScript checks. The [MIT license](LICENSE) covers this repository, including the original example scene and clips.
