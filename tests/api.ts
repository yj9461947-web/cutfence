// Type-level contract for consumers importing the source tree.
import { compareFiles, diff, rules, markdown, srt, type Report, type RuleInput } from '..';
const options: RuleInput = {
  sampleHz: 24,
  regions: [{ x: 0, y: 0.8, w: 1, h: 0.2, requiredPixels: 16 }],
};
const input = new Uint8ClampedArray(16);
const frame = diff(input, input, 2, 2, rules(options), 0);
const area: number = frame.percent;
async function analyze(a: string, b: string): Promise<string> {
  const r: Report = await compareFiles(a, b, { rules: options, everyFrame: true });
  const cues: string = srt(r, true);
  return markdown(r, true, false) + cues;
}
// @ts-expect-error A flag must use a boolean.
rules({ audio: 'no' });
// @ts-expect-error A region must specify height.
rules({ regions: [{ x: 0, y: 0, w: 0.5 }] });
void area;
void analyze;
