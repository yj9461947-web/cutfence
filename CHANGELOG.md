# Changelog

## 0.3.2 · Keep review notes during rescans

- Applying unchanged settings or importing equivalent rules keeps the report and undo history intact.
- Rescans on the same video pair and rules carry decisions and notes forward only if all visual findings still match. If they differ, the app asks before discarding unsaved work.
- A cancelled or failed rescan restores the last completed report, filter and playhead. A notice identifies the previous results.
- Keep the sample lettering consistent when switching the interface between Chinese and English.
- Version the demo and challenge resources so a new page can load its matching scripts and styles even if a browser cached an earlier release.
- Add browser regression checks for review recovery and the bilingual challenge. Include the challenge in the package.
- Existing v2 rules, JSON reports and CLI exit codes remain compatible.

## 0.3.1 · Trial feedback and safer review restoration

- Add bilingual trial feedback. Copy a short message with the app version and demo or local mode, then choose where to share it. No feedback is sent automatically.
- Keep the preset picker consistent with the active rules after cancelling a change.
- Require matching peak locations and patch sizes before restoring saved review decisions.
- Support the browser test suite on managed Chromium installations that block local file navigation. CI still uses the default offline file checks.

## 0.3.0 · Review on the edit timeline

- Inspect a visual finding with synchronized pan, auto framing, a full-frame view and up to 8× zoom. The inspector shows the peak time in each source.
- Filter results by decision, track review progress and edit notes without closing the inspector.
- Export UTF-8 SRT cues for pending and fix items on the untrimmed B timeline. Includes the browser, `--srt`, a typed Node helper and two example subtitle tracks.
- Refresh the ruler when the offset changes. Wait for video presentation on supporting browsers, with a bounded fallback when a seek stays within the same frame.
- Add a reproducible GIF walkthrough. Keep the existing v2 rules, saved review format and CLI exit codes.

## 0.2.0

### Detection

- Add time-aligned, per-frame CLI comparisons, including matching variable-frame-rate clips. Reject unequal frame timelines in this mode.
- Add a signed starting offset for sampled comparisons. Keep warnings for trimmed content, unmatched lengths and unprotected frames.
- Split distant changes into connected patches. Provide a configurable minimum patch size and individual boxes alongside the combined box.
- Allow a rule to require a minimum visible change in a region. Report regions missed by the sampling grid.
- Check track metadata in the CLI and offer optional 100 ms audio level comparison in both environments.

### Review and integration

- Add a wipe divider, presets, undo, per-interval decisions and notes. Restore matching browser reviews from full JSON.
- Export an offline illustrated review, Markdown and a text brief for follow-up edits.
- Add sequential batches, a Node.js entry point with TypeScript declarations and a reusable GitHub Action.
- Include generated regression cases for brief glitches, audio loss, timeline offsets, portrait MP4, rotation metadata and file names containing Chinese characters.

### Migration

Rule inputs with version 1 are accepted and normalized to version 2. New region requirements default to zero. Update JSON consumers for `cutfence/2`, including coverage, audio and multiple patch boxes. Batch output uses `cutfence-batch/1`. The CLI still returns 0 for clear, 1 for review and 2 for failure. Previously unnoticed coverage problems and audio metadata changes can now return 1.

## 0.1.0 · Initial prototype

- Introduced the bilingual offline viewer, time-bound allowed regions, sampled comparison, PNG and JSON exports, the FFmpeg CLI and the original perfume-ad demonstration.
