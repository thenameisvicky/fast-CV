import './logo.css';

/**
 * The animated logo: the rocket flies in from the bottom left, stops dead on the suitcase, and the
 * hit sends gold currents round it. Plain DOM, because the launcher on job pages has no React.
 */

type Point = [number, number];

export const svg = (tag: string, attributes: Record<string, string | number>, ...children: SVGElement[]) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  node.append(...children);
  return node;
};

/** A ribbon that is thickest where `widths` says and closes into one outline. */
function ribbon(points: Point[], widths: number[]): string {
  const side = (sign: number) =>
    points.map(([x, y], i) => {
      const [ax, ay] = points[Math.max(i - 1, 0)]!;
      const [bx, by] = points[Math.min(i + 1, points.length - 1)]!;
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const reach = (sign * widths[i]!) / 2;
      return `${(x - ((by - ay) / length) * reach).toFixed(1)} ${(y + ((bx - ax) / length) * reach).toFixed(1)}`;
    });
  return `M${[...side(1), ...side(-1).reverse()].join('L')}Z`;
}

interface Current {
  /** half width and half height of the loop round the case, and how far it leans, in degrees */
  rx: number;
  ry: number;
  lean: number;
  /** passes behind the case on its far side, instead of running round its outline */
  orbit?: boolean;
  /** the folds: where on the loop in degrees, how far off it, and how thick the bolt is there */
  folds: [angle: number, off: number, width: number][];
}

// Few, long and straight, with hard folds: thick at one fold and a hairline at the next.
const CURRENTS: Current[] = [
  {
    rx: 132, ry: 46, lean: -26, orbit: true,
    folds: [[150, 10, 2], [196, 26, 20], [238, -10, 5], [300, 16, 12], [352, 34, 24], [28, -8, 6], [88, 6, 17], [140, 22, 3]],
  },
  {
    rx: 118, ry: 104, lean: 0,
    folds: [[128, 14, 2], [168, -4, 7], [204, 34, 22], [246, -6, 5], [282, 26, 15], [322, 34, 24], [4, -6, 5], [46, 26, 18], [84, 2, 3]],
  },
  {
    rx: 130, ry: 42, lean: 30, orbit: true,
    folds: [[20, 24, 3], [332, 30, 21], [286, -8, 4], [226, 18, 14], [184, 34, 20], [142, -6, 4], [84, 8, 16], [40, 20, 2]],
  },
  {
    rx: 110, ry: 94, lean: 0,
    folds: [[330, 22, 2], [12, 4, 10], [42, 30, 18], [74, 0, 4], [112, 16, 12], [142, 30, 16], [172, 4, 2]],
  },
];
/** How many held poses a current takes on its way round, and how much of the loop each one spans. */
const POSES = 8;
const SPAN = 0.42;

/** The loop's folds as points. `slack` moves them off, for the wire that trails the bolt. */
function corners(c: Current, slack: number): Point[] {
  const lean = (c.lean * Math.PI) / 180;
  return c.folds.map(([angle, off], i) => {
    const turn = ((angle + slack * (i % 2 ? 11 : -9)) * Math.PI) / 180;
    const push = off + slack * (i % 2 ? -13 : 15);
    const x = Math.cos(turn) * (c.rx + push);
    const y = Math.sin(turn) * (c.ry + push);
    return [100 + x * Math.cos(lean) - y * Math.sin(lean), 114 + x * Math.sin(lean) + y * Math.cos(lean)];
  });
}

/** The stretch of a current that shows in one pose, pointed at both ends. */
function stretch(points: Point[], width: (i: number) => number, from: number, to: number): string {
  const last = points.length - 1;
  const at = (t: number): Point => {
    const i = Math.min(Math.floor(t), last - 1);
    const [a, b] = [points[i]!, points[i + 1]!];
    return [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)];
  };
  const [start, end] = [Math.max(0, from * last), Math.min(last, to * last)];
  if (end - start < 0.2) return '';
  const inside = points.map((_, i) => i).filter((i) => i > start + 0.05 && i < end - 0.05);
  return ribbon([at(start), ...inside.map((i) => points[i]!), at(end)], [0.3, ...inside.map(width), 0.3]);
}

function pose(c: Current, k: number): SVGElement {
  // the first poses grow out of the start of the loop and the last ones run off its end
  const head = ((k + 1) / POSES) * (1 + SPAN * 0.7);
  return svg(
    'g',
    { class: 'jj-pose', style: `--k:${k}` },
    svg('path', { class: 'jj-wire', d: stretch(corners(c, k % 2 ? 1 : 0.6), () => 2.4, head - SPAN * 1.25, head - 0.05) }),
    svg('path', { class: 'jj-bolt', d: stretch(corners(c, 0), (i) => c.folds[i]![2], head - SPAN, head) }),
  );
}

// behind the rocket, along its flight
const STREAKS: [Point, Point][] = [
  [[58, 164], [-40, 262]],
  [[40, 150], [-30, 220]],
  [[74, 178], [4, 248]],
];

const ROCKET = [
  'M0-46C17-32 23-8 15 26h-30C-23-8-17-32 0-46Z',
  'M-14 2-31 34l18-9ZM14 2l17 32-18-9Z',
];

const rocket = (layer: 'over' | 'under') =>
  svg(
    'g',
    { class: `jj-rocket jj-${layer}` },
    svg(
      'g',
      { transform: 'translate(98 124) rotate(45) scale(1.06)' },
      ...ROCKET.map((d) => svg('path', { d, class: 'jj-body' })),
      svg('circle', { cy: -12, r: 8, class: 'jj-window' }),
      svg('path', { d: 'M-9 31C-8 40-3 46 0 52c3-6 8-12 9-21Z', class: 'jj-flame' }),
    ),
  );

/** Comic-book dots, pushed out by the hit. */
const dots = () =>
  svg(
    'g',
    { class: 'jj-dots' },
    ...[112, 132].flatMap((radius, ring) =>
      Array.from({ length: 18 }, (_, i) => {
        const angle = ((i + ring / 2) / 18) * Math.PI * 2;
        return svg('circle', {
          cx: (100 + Math.cos(angle) * radius).toFixed(1),
          cy: (110 + Math.sin(angle) * radius).toFixed(1),
          r: ring ? 2.5 : 4.5,
        });
      }),
    ),
  );

let made = 0;

/** `once` plays on arrival, `loop` keeps the lightning going while something is being worked on. */
export type Motion = 'once' | 'loop' | 'still';

export function drawLogo(size: number, motion: Motion = 'once'): SVGElement {
  const id = `jj-${++made}`;
  const moving = motion !== 'still';
  // an orbit is drawn twice: its far half behind the case, its near half in front of it
  const currents = (half: 'back' | 'front') =>
    CURRENTS.flatMap((c, i) =>
      half === 'back' && !c.orbit
        ? []
        : svg(
            'g',
            { style: `--n:${i}`, ...(c.orbit && { 'clip-path': `url(#${id}-${half}-${i})` }) },
            ...Array.from({ length: POSES }, (_, k) => pose(c, k)),
          ),
    );
  const halves = CURRENTS.flatMap((c, i) =>
    c.orbit
      ? (['back', 'front'] as const).map((half) =>
          svg(
            'clipPath',
            { id: `${id}-${half}-${i}` },
            svg('rect', { x: -140, y: half === 'back' ? -126 : 114, width: 480, height: 240, transform: `rotate(${c.lean} 100 114)` }),
          ),
        )
      : [],
  );
  const shell = { x: 14, y: 54, width: 172, height: 130, rx: 24 };
  return svg(
    'svg',
    { viewBox: '8 15 184 184', width: size, height: size, class: 'jj-logo', 'data-motion': motion, 'aria-hidden': 'true' },
    svg('clipPath', { id: `${id}-case` }, svg('rect', shell)),
    ...halves,
    ...(moving ? [dots(), ...currents('back'), svg('g', { class: 'jj-streaks' }, ...STREAKS.map((p) => svg('path', { d: ribbon(p, [9, 0]) })))] : []),
    rocket('under'),
    svg(
      'g',
      { class: 'jj-case' },
      svg('path', { d: 'M70 58V46a16 16 0 0 1 16-16h28a16 16 0 0 1 16 16v12', class: 'jj-handle' }),
      svg('rect', { ...shell, class: 'jj-shell' }),
      svg('path', { d: 'M40 46h16v26H40zM144 46h16v26h-16z', class: 'jj-strap' }),
      // inside the case the rocket is cut out of it, so it changes colour as it crosses the edge
      svg('g', { 'clip-path': `url(#${id}-case)` }, rocket('over')),
      svg('rect', { ...shell, class: 'jj-flash' }),
    ),
    ...(moving ? currents('front') : []),
  );
}
