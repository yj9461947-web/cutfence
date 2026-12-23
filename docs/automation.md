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

Use the single-pair CLI for full sample arrays or Markdown. When writing automation, preserve the exit code even when redirecting stdout. Avoid publishing detailed reports from private jobs. See [security and privacy](../SECURITY.md).
