# Changelog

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
