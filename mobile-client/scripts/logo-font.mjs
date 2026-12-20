/**
 * Makes assets/logo-motion.otf: the moving parts of the logo as letters, because the phone app has no
 * SVG library and a letter stays sharp at any size. Run it again when web/logo.ts changes:
 *
 *   npm install --no-save opentype.js@1 && node scripts/logo-font.mjs
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import opentype from 'opentype.js';

const here = import.meta.dirname;
const source = readFileSync(path.join(here, '../../client/src/components/common/shared/web/logo.ts'), 'utf8');
const copy = path.join(mkdtempSync(path.join(tmpdir(), 'logo-')), 'logo.ts');
writeFileSync(copy, source.replace("import './logo.css';", '') + '\nexport { CURRENTS, POSES, SPAN, STREAKS, ROCKET, corners, stretch, ribbon };\n');
const logo = await import(pathToFileURL(copy).href);

// what one letter covers, in the logo's units: 360 by 360, from -80
const FROM = -80;
const SCALE = 1000 / 360;
const place = ([x, y]) => [(x - FROM) * SCALE, 1000 - (y - FROM) * SCALE];

/** Absolute M, L and C commands of an SVG path (enough of the syntax for this logo). */
function read(d) {
  const out = [];
  let [x, y, sx, sy] = [0, 0, 0, 0];
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    const up = letter.toUpperCase();
    const rel = letter !== up;
    if (up === 'Z') {
      out.push(['Z']);
      [x, y] = [sx, sy];
      continue;
    }
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6 }[up];
    for (let i = 0; i < n.length; i += size) {
      const [ox, oy] = rel ? [x, y] : [0, 0];
      if (up === 'C') {
        const p = [0, 2, 4].map((k) => [n[i + k] + ox, n[i + k + 1] + oy]);
        out.push(['C', ...p]);
        [x, y] = p[2];
        continue;
      }
      if (up === 'H') x = n[i] + ox;
      else if (up === 'V') y = n[i] + oy;
      else [x, y] = [n[i] + ox, n[i + 1] + oy];
      const start = up === 'M' && i === 0;
      if (start) [sx, sy] = [x, y];
      out.push([start ? 'M' : 'L', [x, y]]);
    }
  }
  return out;
}

const K = 0.5523;
const circle = (cx, cy, r, back) => {
  const s = back ? -1 : 1;
  const p = (a, b) => [cx + a * r, cy + b * r * s];
  return [['M', p(1, 0)], ['C', p(1, K), p(K, 1), p(0, 1)], ['C', p(-K, 1), p(-1, K), p(-1, 0)], ['C', p(-1, -K), p(-K, -1), p(0, -1)], ['C', p(K, -1), p(1, -K), p(1, 0)], ['Z']];
};
const move = (commands, f) => commands.map(([c, ...points]) => [c, ...points.map(f)]);

/** The part of a straight-sided shape that is in front of the case: below its leaning middle line. */
function nearHalf(commands, lean) {
  const a = (lean * Math.PI) / 180;
  const side = ([x, y]) => (y - 114) * Math.cos(a) - (x - 100) * Math.sin(a);
  const points = commands.filter((c) => c[1]).map((c) => c[1]);
  const kept = points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length];
    const [sp, sq] = [side(p), side(q)];
    const cut = sp >= 0 !== sq >= 0 ? [[p[0] + ((q[0] - p[0]) * sp) / (sp - sq), p[1] + ((q[1] - p[1]) * sp) / (sp - sq)]] : [];
    return [...(sp >= 0 ? [p] : []), ...cut];
  });
  return kept.length ? [...kept.map((p, i) => [i ? 'L' : 'M', p]), ['Z']] : [];
}

const glyphs = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 1000, path: new opentype.Path() })];
function letter(code, commands) {
  const shape = new opentype.Path();
  for (const [c, ...points] of move(commands, place)) {
    if (c === 'M') shape.moveTo(...points[0]);
    if (c === 'L') shape.lineTo(...points[0]);
    if (c === 'C') shape.curveTo(...points.flat());
    if (c === 'Z') shape.close();
  }
  glyphs.push(new opentype.Glyph({ name: `u${code.toString(16)}`, unicode: code, advanceWidth: 1000, path: shape }));
}

// LogoMotion.tsx finds a letter by the same sum
logo.CURRENTS.forEach((c, i) => {
  for (let k = 0; k < logo.POSES; k++) {
    const head = ((k + 1) / logo.POSES) * (1 + logo.SPAN * 0.7);
    const bolt = (extra) => read(logo.stretch(logo.corners(c, 0), (n) => c.folds[n][2] + extra, head - logo.SPAN, head));
    const wire = read(logo.stretch(logo.corners(c, k % 2 ? 1 : 0.6), () => 2.4, head - logo.SPAN * 1.25, head - 0.05));
    [bolt(3), bolt(0), wire].forEach((shape, kind) => {
      const code = 0xe000 + kind * 32 + i * 8 + k;
      letter(code, shape);
      if (c.orbit) letter(code + 96, nearHalf(shape, c.lean));
    });
  }
});

// the rocket, upright round its own middle and then leaned as in the logo
const lean = ([x, y]) => {
  const s = Math.SQRT1_2 * 1.06;
  return [98 + (x - y) * s, 124 + (x + y) * s];
};
/** Closed straight-sided shapes, all running the way the body does: where two that run opposite ways overlap, a font leaves a hole. */
const sameWay = (commands) => {
  const points = commands.filter((c) => c[1]).map((c) => c[1]);
  const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0);
  return area > 0 ? commands : [...points.reverse().map((p, i) => [i ? 'L' : 'M', p]), ['Z']];
};
const [body, fins] = logo.ROCKET;
// the window is cut out, so it runs the other way round
letter(0xe100, move([...read(body), ...fins.split(/(?<=Z)/).flatMap((d) => sameWay(read(d))), ...circle(0, -12, 8, true)], lean));
letter(0xe101, move(read('M-9 31C-8 40-3 46 0 52c3-6 8-12 9-21Z'), lean));
letter(0xe102, logo.STREAKS.flatMap((p) => read(logo.ribbon(p, [9, 0]))));
letter(0xe103, [112, 132].flatMap((radius, ring) =>
  Array.from({ length: 18 }, (_, i) => ((i + ring / 2) / 18) * Math.PI * 2).flatMap((a) => circle(100 + Math.cos(a) * radius, 110 + Math.sin(a) * radius, ring ? 2.5 : 4.5)),
));

const font = new opentype.Font({ familyName: 'JumpJob Motion', styleName: 'Regular', unitsPerEm: 1000, ascender: 1000, descender: -1, glyphs });
writeFileSync(path.join(here, '../assets/logo-motion.otf'), Buffer.from(font.toArrayBuffer()));
console.log(`${glyphs.length} letters`);
