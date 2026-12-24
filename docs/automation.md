# Automate a video review

[Rules](rules.md) · [Verification cases](verification.md) · [Action metadata](../action.yml) · [Complete workflow](../.github/workflows/test.yml)

## GitHub Actions

Run the action after both renders are available on the same runner. Install FFmpeg with ffprobe on PATH. Processing runs on that runner. Only use media that you may store and process there.

This workflow runs inside a checkout of CutFence. The synthetic edit deliberately raises two findings. Advisory mode lets a later step assert that the action saw both.

```yaml
name: Check example
on: workflow_dispatch
permissions:
  contents: read
jobs:
  compare:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v6
        with:
          persist-credentials: false
      - name: Install tools if missing
        run: |
          if ! command -v ffmpeg || ! command -v ffprobe; then
            sudo apt-get update
            sudo apt-get install -y ffmpeg
          fi
      - uses: ./
        id: review
        with:
          original: examples/baseline.webm
          revision: examples/revision.webm
          rules: examples/rules.json
          fail_on_review: 'false'
      - name: Check result
        env:
          RESULT: ${{ steps.review.outputs.status }}
          COUNT: ${{ steps.review.outputs.intervals }}
        run: |
          test "$RESULT" = review
          test "$COUNT" = 2
```

In another repository, put a reviewed copy of CutFence in `vendor/cutfence` including `action.yml`, `bin/` and `src/`. Set `uses: ./vendor/cutfence`. Alternatively reference an already published repository with its owner, name and full reviewed commit SHA. Paths to media and rules are relative to the runner workspace. Point them at the outputs of your rendering step. No npm installation is needed for the action.

| Action input | Behavior |
| --- | --- |
| `original`, `revision` | Required local file paths |
| `rules` | Optional path to rules JSON |
| `every_frame` | Set to `'true'` to require matching presentation timestamps |
| `audio` | Set to `'true'` to enable level checks. A rule file may also enable them. |
| `fail_on_review` | Defaults to `'true'`. Use `'false'` for advisory results. Invalid inputs still fail. |

Outputs include `status` (clear, review or error) and, on a completed comparison, `intervals`, `audio_intervals` and `flagged_samples`. A warning can trigger review with zero visual intervals. The job summary includes up to 25 intervals per stream, without thumbnails or source names. Runner logs may still show paths in inputs and diagnostics.

## Node.js

Use a local checkout. Save this as `example.cjs` in the project root and run `node example.cjs`. The example prints a Markdown review and returns 1 when it finds the intentional changes.

```js
const { compareFiles, markdown } = require('./')

async function main() {
  const result = await compareFiles(
    'examples/baseline.webm',
    'examples/revision.webm',
    { rules: require('./examples/rules.json') }
  )
  console.log(markdown(result, true, true))
  process.exitCode = result.status === 'review' ? 1 : 0
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 2
})
```

Use `everyFrame: true` in the options object for aligned timelines and `rules.audio: true` for levels. An optional `signal` with `throwIfAborted()` is checked before probing and between frame reads. Some FFmpeg probes and audio decoding run synchronously. Use a worker process for servers or interactive hosts. See [type declarations](../src/index.d.ts) and [a compile-time example](../tests/api.ts).

## SRT on the revision timeline

```sh
node bin/cutfence.cjs examples/baseline.webm examples/revision.webm --rules examples/rules.json --srt > review.srt
```

The sample exits 1 and writes two pending cues. Import the file at the start of B, keeping it separate from production captions. In a Node integration, call `srt(result, true)` for English or `srt(result)` for Chinese after assigning decisions and notes to `result.spans[i].review`. See the [English](../examples/review.srt) and [Chinese](../examples/review.zh-CN.srt) examples with fixes.

- Each unapproved visual interval corresponds to one cue. SRT sequence numbers are continuous. The label keeps the original finding number and the location of the largest patch at its peak.
- Cue times include `grid.trimB`. A 200 ms leader on B shifts 2.00–3.50 s to 2.20–3.70 s. A leader on A leaves B cue times unchanged. Times use milliseconds, with a one-millisecond minimum for very short cues. Editors may round to their frame grid.
- Notes are flattened to one line. Angle brackets, braces and backslashes become their full-width equivalents to avoid common subtitle formatting and control sequences. Use JSON for the original text.
- The CLI writes UTF-8 subtitle data to stdout and warning codes to stderr. With no visual cues stdout is empty, even if audio or coverage still requires review. Check the exit status and inspect the JSON for those details.
- Choose one output format per invocation. Batch mode does not merge independent timelines into one SRT.

## Batch CLI

A manifest is an array of 1–100 jobs. Each path is relative to the manifest location. Keep the manifest and each rules file within 1 MiB. The [included example](../examples/batch.json) compares the baseline to itself, then checks the changed render.

```sh
node bin/cutfence.cjs --batch examples/batch.json --json > batch-report.json
```

Jobs run sequentially. One bad file records an error and later jobs continue. The resulting `cutfence-batch/1` JSON has one-based job indexes and omits per-sample arrays. For the included manifest expect a clear job, a review job and exit code 1. The most severe result sets the exit code across the batch.

| Exit | Meaning | Handling |
| --- | --- | --- |
| 0 | Clear | Continue the pipeline. |
| 1 | Review | Inspect warnings and spans. |
| 2 | Error | Fix the input or decoder before trusting the run. |

Use the single-pair CLI for full sample arrays, Markdown or SRT. When writing automation, preserve the exit code even when redirecting stdout. Avoid publishing detailed reports from private jobs. See [security and privacy](../SECURITY.md).
