# Rules and results

[English quick start](../README.md) · [中文快速上手](../README.zh-CN.md) · [Example](../examples/rules.json) · [API types](../src/index.d.ts)

## A price change that must happen

Save this as JSON. The left-hand price area is editable between 1 and 8 seconds. At least one sample in that interval must show eight changed pixels inside it. The rest of the image stays under review.

```json
{
  "version": 2,
  "minPercent": 0.02,
  "regions": [
    { "x": 0.056, "y": 0.688, "w": 0.242, "h": 0.175, "start": 1, "end": 8, "requiredPixels": 8 }
  ]
}
```

Omitted fields receive defaults. Unknown keys, numeric strings, invalid bounds and unsupported versions raise an error. Version 1 rule files are normalized to version 2. Import a rule file with `--rules`. Keep full report JSON separate from rule files.

| Rule | Default | Accepted values |
| --- | --- | --- |
| `version` | 2 | 1 or 2 |
| `sampleHz` | 4 | Integer 1–60 samples per second in sampled mode |
| `maxEdge` | 384 | Integer 64–1280 pixels on the longest analysis edge |
| `delta` | 36 | Integer 1–255, inclusive channel threshold |
| `minPercent` | 0.2 | 0.001–100, percentage of the whole analysis grid |
| `minCluster` | 1 | Integer 1–1,638,400, minimum connected area outside allowed regions |
| `offsetMs` | 0 | Integer from −86,400,000 through 86,400,000 milliseconds |
| `audio` | false | Boolean, enable audio level comparison |
| `regions` | [] | Up to 32 rectangles |

The synthetic demo uses `minPercent=0.02` to pick up the small title change. Loading the demo also loads its rules. Adjust thresholds using a pair of unchanged exports from your own workflow.

Editors can associate [the rule schema](rules.schema.json) with rule files in their workspace settings. Keep the schema reference outside the JSON input. Runtime validation also checks that rectangles fit and end times follow start times. The browser limits full JSON imports to 128 MiB.

## Time and geometry

- The common timeline starts after trimming the leader of B for a positive offset or A for a negative offset. Add `grid.trimA` or `grid.trimB` to a report time to locate it in the source. Only the overlap is compared.
- A rectangle uses fractions of the frame. `x` and `y` locate the top left. `w` and `h` must be positive. The entire rectangle must fit within the unit square. The top and left edges include pixel centers on the boundary. The other edges exclude them.
- `start` defaults to 0. `end` defaults to `null` for the rest of the overlap. Both use seconds between 0 and 86,400. A numeric end must be later than the start. A region applies at the start and expires exactly at the end.
- `requiredPixels` defaults to 0 and accepts integers through 1,638,400. Each region has its own peak count. An overlapping change can satisfy more than one requirement. A moving object or noise inside an allowed area can also satisfy it. Verify the edit visually.
- The browser and default CLI compare samples at `i / sampleHz` before the end of the overlap. A short event between two samples may be missed. In the CLI, `--every-frame` asks ffprobe for frame timestamps relative to the first video frame of each file. Both sequences must increase strictly and match within about 1 ms. This supports aligned variable frame rates. Frame count mismatches, missing timestamps and nonzero offsets fail the run.
- Each file may be up to 24 hours long. A run accepts at most 100,000 samples or decoded frames. Memory for results grows with the number of samples, patches and regions. Use shorter segments for long material.

## Pixel comparison

Both inputs are mapped to the baseline analysis grid. The baseline keeps its aspect ratio and is never upscaled. A pixel changes when the largest absolute RGB channel difference reaches `delta`. Alpha is ignored. Decoder scaling and color conversion may differ between a browser and FFmpeg.

1. Measure every active region before filtering. A region without any sampled pixel center at an active time is `inactive`. A sampled region below its requested peak count is `missing`. Otherwise its status is `ok`.
2. Exclude the union of active rectangles from the outside-area test. Count each masked change once in `ignored`.
3. Group outside differences by eight-way connectivity. Discard groups smaller than `minCluster`. Save `totalPatches`, the union `box` and up to the 12 largest individual `boxes`. The score counts **all** retained pixels.
4. Compute `100 × changed / (width × height)`. A score at or above `minPercent` flags the sample. Adjacent flagged samples form a span ending at the next sample time or the overlap end. The first maximum supplies the peak time and boxes.

Raising `maxEdge` helps with small labels. Raising `delta` or `minCluster` can suppress re-encoding noise and can also hide real changes. Retest required pixel counts whenever the grid or threshold changes.

## Audio

The CLI checks track counts, first-track channel counts and changes over 50 ms in audio start time relative to video, even when level checks are off. `--audio` enables comparison of the first audio track. Browser audio is opt-in and depends on Web Audio decoding.

The level check uses mono 16 kHz PCM and consecutive 100 ms RMS windows. A difference of at least 8 dB is flagged if the louder window reaches −48 dBFS. Consecutive windows of the same direction form one audio interval. The decoded track starts are compared after the selected trims. Inspect start-time warnings manually. Level checks cannot establish matching speech, music, phase or channel placement.

The CLI checks up to 600 seconds including the longer trim. For browser audio, each source must be at most 600 seconds and 96 MiB. Missing data, excessive duration and insufficient coverage produce warnings or decode errors. Use the CLI for unsupported browser codecs.

## Interpreting results

`cutfence/2` includes source metadata, the normalized rules, the analysis grid, samples, region coverage, video spans and audio findings. `status` is `review` for any flagged sample or grid warning. A clean result means only that the selected checks found no issue. Check both the status and process exit code. A failed decode cannot produce a successful single-pair result.

| Warning | Review action |
| --- | --- |
| `dimensions` or `duration` | Check resizing and any unmatched tail. Duration differences over 1 ms warn. |
| `offset` | Inspect the trimmed leader and unmatched tail separately. |
| `inactive` or `missing` | Check the region timing, geometry, expected change and detection size. |
| `unprotected` | At least one sample had the entire frame allowed. Narrow the mask. |
| `clusterTooLarge` | The minimum patch size exceeds the whole grid. Lower it. |
| `audio` | Inspect `audio.warnings` and `audio.spans`. |

Browser reviews add a decision and note to visual spans. Marking a finding Keep does not change the measured status. To restore notes, reopen the source pair and import the complete browser report. Source metadata and all rescanned spans must match. For each span, CutFence checks timing, peak percentage, the combined bounding box, patch count and the locations and pixel counts of the recorded peak patches. If one span differs, no saved decisions are applied. This check helps avoid accidental mix-ups. It does not authenticate the files.
