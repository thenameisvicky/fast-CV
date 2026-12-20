/**
 * What the suitcase does while something loads. Each scene shows the work being waited for. The
 * dashboard and the extension draw these as SVG, the phone as native views, all from this one list.
 *
 * Units are the logo's own: the case spans x 14 to 186 and y 54 to 184, and x/y place a thing's middle.
 */
export type SceneName = 'bars' | 'stages' | 'pack' | 'print' | 'coins' | 'key';

export interface Step {
  /** when, from 0 to 1 */
  at: number;
  x: number;
  y: number;
  turn?: number;
  scale?: number;
  /** 0 is hidden; 1 when left out */
  show?: number;
}

export interface Prop {
  kind: 'sheet' | 'coin' | 'key' | 'bar' | 'ring' | 'dot';
  /** in front of the case instead of behind it */
  front?: boolean;
  steps: Step[];
}

export interface Scene {
  ms: number;
  case: Step[];
  props: Prop[];
}

/** The middle of the case. */
export const CASE = { x: 100, y: 114 };

const still: Step[] = [
  { at: 0, ...CASE },
  { at: 1, ...CASE },
];

/** The case dips as each thing lands in it. */
const dips = (times: number[]): Step[] => [
  still[0]!,
  ...times.flatMap((t) => [
    { at: t - 0.03, ...CASE },
    { at: t + 0.02, x: CASE.x, y: CASE.y + 7 },
    { at: t + 0.09, ...CASE },
  ]),
  still[1]!,
];

/** Falls from above and goes in behind the case's front. */
const drop = (kind: Prop['kind'], x: number, from: number, turn: number): Prop => ({
  kind,
  steps: [
    { at: 0, x, y: -50, turn, show: 0 },
    { at: from, x, y: -50, turn, show: 0 },
    { at: from + 0.08, x, y: -28, turn: turn * 0.7 },
    { at: from + 0.24, x: CASE.x + (x - CASE.x) * 0.8, y: 125, turn: 0 },
    { at: from + 0.25, x: CASE.x, y: 125, show: 0 },
    { at: 1, x: CASE.x, y: 125, show: 0 },
  ],
});

const STOPS = [-5, 65, 135, 205];
const GROUND = 214;
/** The moment the case lands on each stop. */
const LANDS = [0.12, 0.34, 0.56, 0.78];

const bar = (i: number, top: number): Prop => ({
  kind: 'bar',
  steps: [
    { at: 0, x: 36 + i * 32, y: 128 },
    { at: 0.04 + i * 0.06, x: 36 + i * 32, y: 128 },
    { at: 0.3 + i * 0.06, x: 36 + i * 32, y: top },
    { at: 0.8, x: 36 + i * 32, y: top },
    { at: 1, x: 36 + i * 32, y: 128 },
  ],
});

export const SCENES: Record<SceneName, Scene> = {
  // a chart grows out of the case: the overview's numbers
  bars: { ms: 2400, case: still, props: [58, 30, 44, 8, -12].map((top, i) => bar(i, top)) },
  // the case hops along the tracker's stages and lights each one
  stages: {
    ms: 3200,
    case: [
      { at: 0, x: -50, y: 130, scale: 0.5, show: 0 },
      ...STOPS.flatMap((x, i) => [
        { at: LANDS[i]! - 0.08, x: x - 30, y: 122, scale: 0.5, turn: -7 },
        { at: LANDS[i]!, x, y: 170, scale: 0.5 },
        { at: LANDS[i]! + 0.06, x, y: 170, scale: 0.5 },
      ]),
      { at: 0.93, x: 205, y: 170, scale: 0.5 },
      { at: 1, x: 250, y: 130, scale: 0.5, show: 0 },
    ],
    props: STOPS.flatMap((x, i): Prop[] => [
      { kind: 'ring', steps: [{ at: 0, x, y: GROUND }, { at: 1, x, y: GROUND }] },
      {
        kind: 'dot',
        steps: [
          { at: 0, x, y: GROUND, scale: 0.2, show: 0 },
          { at: LANDS[i]!, x, y: GROUND, scale: 0.2, show: 0 },
          { at: LANDS[i]! + 0.06, x, y: GROUND, scale: 1.35 },
          { at: LANDS[i]! + 0.11, x, y: GROUND },
          { at: 0.93, x, y: GROUND },
          { at: 1, x, y: GROUND, show: 0 },
        ],
      },
    ]),
  },
  // pages go into the case
  pack: {
    ms: 2400,
    case: dips([0.22, 0.52, 0.82]),
    props: [drop('sheet', 66, 0, -14), drop('sheet', 138, 0.3, 12), drop('sheet', 96, 0.6, -6)],
  },
  // a page comes out of it
  print: {
    ms: 2200,
    case: dips([0.1]),
    props: [
      {
        kind: 'sheet',
        steps: [
          { at: 0, x: 100, y: 125 },
          { at: 0.14, x: 100, y: 125 },
          { at: 0.46, x: 100, y: 2 },
          { at: 0.7, x: 100, y: 2 },
          { at: 0.92, x: 138, y: -44, turn: 14, show: 0 },
          { at: 1, x: 138, y: -44, turn: 14, show: 0 },
        ],
      },
    ],
  },
  coins: {
    ms: 2400,
    case: dips([0.2, 0.43, 0.66, 0.86]),
    props: [drop('coin', 72, 0, 0), drop('coin', 128, 0.22, 0), drop('coin', 88, 0.44, 0), drop('coin', 114, 0.65, 0)],
  },
  // a key goes into the side of the case and turns
  key: {
    ms: 2200,
    case: [
      { at: 0, ...CASE },
      { at: 0.46, ...CASE },
      { at: 0.52, ...CASE, turn: -3 },
      { at: 0.58, ...CASE, turn: 3 },
      { at: 0.64, ...CASE },
      { at: 1, ...CASE },
    ],
    props: [
      {
        kind: 'key',
        steps: [
          { at: 0, x: 262, y: 114, show: 0 },
          { at: 0.14, x: 244, y: 114 },
          { at: 0.36, x: 204, y: 114 },
          { at: 0.46, x: 204, y: 114, turn: 22 },
          { at: 0.58, x: 204, y: 114, turn: -22 },
          { at: 0.66, x: 204, y: 114 },
          { at: 0.9, x: 250, y: 114 },
          { at: 1, x: 262, y: 114, show: 0 },
        ],
      },
    ],
  },
};
