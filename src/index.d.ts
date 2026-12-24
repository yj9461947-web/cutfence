/** Coordinates are fractions of the full frame. Times are seconds unless indicated. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Region extends Box {
  start?: number;
  end?: number | null;
  requiredPixels?: number;
}
export interface RuleInput {
  version?: 1 | 2;
  sampleHz?: number;
  maxEdge?: number;
  delta?: number;
  minPercent?: number;
  minCluster?: number;
  offsetMs?: number;
  audio?: boolean;
  regions?: Region[];
}
export interface Rules extends Required<RuleInput> {
  version: 2;
  regions: Required<Region>[];
}
export interface Video {
  name: string;
  width: number;
  height: number;
  duration: number;
  bytes?: number;
  audioTracks?: number;
  channels?: number;
  audioStart?: number | null;
}
export type Warning =
  | 'dimensions'
  | 'duration'
  | 'offset'
  | 'inactive'
  | 'unprotected'
  | 'missing'
  | 'audio'
  | 'clusterTooLarge';
export interface Plan {
  width: number;
  height: number;
  trimA: number;
  trimB: number;
  duration: number;
  warnings: Warning[];
  total: number;
  mode: 'sampled' | 'every-frame';
}
export interface Patch extends Box {
  pixels: number;
}
interface Location {
  box: Box | null;
  boxes: Patch[];
  totalPatches: number;
}
export interface Sample extends Location {
  t: number;
  changed: number;
  rawChanged: number;
  ignored: number;
  protectedPixels: number;
  percent: number;
  hits: Array<number | null>;
  flagged: boolean;
}
export interface Span extends Location {
  start: number;
  end: number;
  peak: number;
  peakPercent: number;
  box: Box;
  review?: { decision: 'pending' | 'fix' | 'keep'; note: string };
}
export interface Coverage {
  region: number;
  samples: number;
  peakPixels: number;
  peak: number | null;
  requiredPixels: number;
  status: 'inactive' | 'missing' | 'ok';
}
export interface Audio {
  mode: 'off' | 'metadata' | 'levels' | 'unavailable';
  warnings: string[];
  windows?: number;
  spans: Array<{
    start: number;
    end: number;
    peak: number;
    deltaDb: number;
    kind: 'quieter' | 'louder';
    aDb: number;
    bDb: number;
  }>;
}
export interface Summary {
  flagged: number;
  total: number;
  allowedSamples: number;
  unprotected: number;
  coverage: Coverage[];
  spans: Span[];
}
export interface Report extends Summary {
  format: 'cutfence/2';
  engine: string;
  baseline: Video;
  revision: Video;
  grid: Plan;
  rules: Rules;
  status: 'clear' | 'review';
  samples: Sample[];
  audio: Audio;
}
export const defaults: Readonly<Rules>;
export const limit: number;
export function rules(input?: RuleInput): Rules;
export function plan(a: Video, b: Video, cfg: Rules): Plan;
export function size(width: number, height: number, edge: number): [number, number];
export function count(duration: number, hz: number): number;
export function active(region: Required<Region>, time: number): boolean;
export function maskFor(
  width: number,
  height: number,
  areas: Required<Region>[],
  time: number,
): Uint8Array;
export type RGBA = Uint8Array | Uint8ClampedArray;
export function diff(
  a: RGBA,
  b: RGBA,
  width: number,
  height: number,
  cfg: Rules,
  time: number,
  overlay?: RGBA,
): Sample;
export function summarize(
  samples: Sample[],
  duration: number,
  cfg: Rules,
  times?: number[] | null,
): Summary;
export function report(
  a: Video,
  b: Video,
  cfg: Rules,
  samples: Sample[],
  engine: string,
  options?: { times?: number[] | null; audio?: Audio },
): Report;
export function clock(time: number): string;
export function compareFiles(
  original: string,
  revision: string,
  options?: { rules?: RuleInput; everyFrame?: boolean; signal?: { throwIfAborted(): void } },
): Promise<Report>;
export function markdown(report: Report, english?: boolean, includeNames?: boolean): string;
/** Pending and Fix visual cues, timed from the start of the untrimmed revision. */
export function srt(report: Report, english?: boolean): string;
export function html(report: Report, english?: boolean, images?: string[]): string;
