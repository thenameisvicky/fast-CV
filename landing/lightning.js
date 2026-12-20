// The animated logo and the gold lightning, loaded before index.js.
// The logo is the extension's (client/src/components/common/shared/web/logo.ts), kept in step by hand: this site has no build.
const Lightning = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function svg(tag, attributes, ...children) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
    node.append(...children);
    return node;
  }

  /** A ribbon that is as thick at each point as `widths` says, closed into one outline. */
  function ribbon(points, widths) {
    const side = (sign) =>
      points.map(([x, y], i) => {
        const [ax, ay] = points[Math.max(i - 1, 0)];
        const [bx, by] = points[Math.min(i + 1, points.length - 1)];
        const length = Math.hypot(bx - ax, by - ay) || 1;
        const reach = (sign * widths[i]) / 2;
        return `${(x - ((by - ay) / length) * reach).toFixed(1)} ${(y + ((bx - ax) / length) * reach).toFixed(1)}`;
      });
    return `M${[...side(1), ...side(-1).reverse()].join('L')}Z`;
  }

  /* ---------- The logo ---------- */

  // Loops round the case. Folds are [where on the loop in degrees, how far off it, how thick there].
  const CURRENTS = [
    { rx: 132, ry: 46, lean: -26, orbit: true, folds: [[150, 10, 2], [196, 26, 20], [238, -10, 5], [300, 16, 12], [352, 34, 24], [28, -8, 6], [88, 6, 17], [140, 22, 3]] },
    { rx: 118, ry: 104, lean: 0, folds: [[128, 14, 2], [168, -4, 7], [204, 34, 22], [246, -6, 5], [282, 26, 15], [322, 34, 24], [4, -6, 5], [46, 26, 18], [84, 2, 3]] },
    { rx: 130, ry: 42, lean: 30, orbit: true, folds: [[20, 24, 3], [332, 30, 21], [286, -8, 4], [226, 18, 14], [184, 34, 20], [142, -6, 4], [84, 8, 16], [40, 20, 2]] },
    { rx: 110, ry: 94, lean: 0, folds: [[330, 22, 2], [12, 4, 10], [42, 30, 18], [74, 0, 4], [112, 16, 12], [142, 30, 16], [172, 4, 2]] },
  ];
  const POSES = 8;
  const SPAN = 0.42;

  function corners(c, slack) {
    const lean = (c.lean * Math.PI) / 180;
    return c.folds.map(([angle, off], i) => {
      const turn = ((angle + slack * (i % 2 ? 11 : -9)) * Math.PI) / 180;
      const push = off + slack * (i % 2 ? -13 : 15);
      const x = Math.cos(turn) * (c.rx + push);
      const y = Math.sin(turn) * (c.ry + push);
      return [100 + x * Math.cos(lean) - y * Math.sin(lean), 114 + x * Math.sin(lean) + y * Math.cos(lean)];
    });
  }

  function stretch(points, width, from, to) {
    const last = points.length - 1;
    const at = (t) => {
      const i = Math.min(Math.floor(t), last - 1);
      const [a, b] = [points[i], points[i + 1]];
      return [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)];
    };
    const [start, end] = [Math.max(0, from * last), Math.min(last, to * last)];
    if (end - start < 0.2) return '';
    const inside = points.map((_, i) => i).filter((i) => i > start + 0.05 && i < end - 0.05);
    return ribbon([at(start), ...inside.map((i) => points[i]), at(end)], [0.3, ...inside.map(width), 0.3]);
  }

  function pose(c, k) {
    const head = ((k + 1) / POSES) * (1 + SPAN * 0.7);
    return svg(
      'g',
      { class: 'jj-pose', style: `--k:${k}` },
      svg('path', { class: 'jj-wire', d: stretch(corners(c, k % 2 ? 1 : 0.6), () => 2.4, head - SPAN * 1.25, head - 0.05) }),
      svg('path', { class: 'jj-bolt', d: stretch(corners(c, 0), (i) => c.folds[i][2], head - SPAN, head) }),
    );
  }

  const STREAKS = [
    [[58, 164], [-40, 262]],
    [[40, 150], [-30, 220]],
    [[74, 178], [4, 248]],
  ];
  const ROCKET = ['M0-46C17-32 23-8 15 26h-30C-23-8-17-32 0-46Z', 'M-14 2-31 34l18-9ZM14 2l17 32-18-9Z'];

  const rocket = (layer) =>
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

  const dots = () =>
    svg(
      'g',
      { class: 'jj-dots' },
      ...[112, 132].flatMap((radius, ring) =>
        Array.from({ length: 18 }, (_, i) => {
          const angle = ((i + ring / 2) / 18) * Math.PI * 2;
          return svg('circle', { cx: (100 + Math.cos(angle) * radius).toFixed(1), cy: (110 + Math.sin(angle) * radius).toFixed(1), r: ring ? 2.5 : 4.5 });
        }),
      ),
    );

  let made = 0;

  function drawLogo(size) {
    const id = `jj-${++made}`;
    // an orbit is drawn twice: its far half behind the case, its near half in front of it
    const currents = (half) =>
      CURRENTS.flatMap((c, i) =>
        half === 'back' && !c.orbit
          ? []
          : svg('g', { style: `--n:${i}`, ...(c.orbit && { 'clip-path': `url(#${id}-${half}-${i})` }) }, ...Array.from({ length: POSES }, (_, k) => pose(c, k))),
      );
    const halves = CURRENTS.flatMap((c, i) =>
      c.orbit
        ? ['back', 'front'].map((half) =>
            svg('clipPath', { id: `${id}-${half}-${i}` }, svg('rect', { x: -140, y: half === 'back' ? -126 : 114, width: 480, height: 240, transform: `rotate(${c.lean} 100 114)` })),
          )
        : [],
    );
    const shell = { x: 14, y: 54, width: 172, height: 130, rx: 24 };
    return svg(
      'svg',
      { viewBox: '8 15 184 184', width: size, height: size, class: 'logo jj-logo', 'aria-hidden': 'true' },
      svg('clipPath', { id: `${id}-case` }, svg('rect', shell)),
      ...halves,
      dots(),
      ...currents('back'),
      svg('g', { class: 'jj-streaks' }, ...STREAKS.map((p) => svg('path', { d: ribbon(p, [9, 0]) }))),
      rocket('under'),
      svg(
        'g',
        { class: 'jj-case' },
        svg('path', { d: 'M70 58V46a16 16 0 0 1 16-16h28a16 16 0 0 1 16 16v12', class: 'jj-handle' }),
        svg('rect', { ...shell, class: 'jj-shell' }),
        svg('path', { d: 'M40 46h16v26H40zM144 46h16v26h-16z', class: 'jj-strap' }),
        svg('g', { 'clip-path': `url(#${id}-case)` }, rocket('over')),
        svg('rect', { ...shell, class: 'jj-flash' }),
      ),
      ...currents('front'),
    );
  }

  const lastPlayed = new WeakMap();

  /** Swaps the still logo inside `host` for one that plays. Ignored while it is already playing. */
  function playLogo(host) {
    const now = performance.now();
    if (still.matches || now - (lastPlayed.get(host) ?? -Infinity) < 1500) return;
    lastPlayed.set(host, now);
    const old = host.querySelector('.logo');
    old.replaceWith(drawLogo(old.getAttribute('width')));
  }

  /* ---------- A current that runs round a box ---------- */

  const TICK = 80; // each pose is held, not tweened, like the logo's
  const between = (a, b) => a + Math.random() * (b - a);

  /** Folds round a w × h box, clockwise from the top left. Each has its distance along the edge. */
  function edgeFolds(w, h, thick) {
    const sides = [
      { length: w, at: (d, off) => [d, -off] },
      { length: h, at: (d, off) => [w + off, d] },
      { length: w, at: (d, off) => [w - d, h + off] },
      { length: h, at: (d, off) => [-off, h - d] },
    ];
    const folds = [];
    let gone = 0;
    for (const side of sides) {
      // a fold just before and after every corner, so a bolt goes round it and never across the text
      const count = Math.max(2, Math.round(side.length / (thick * 5.5)));
      for (let i = 0; i < count; i++) {
        const d = side.length * ((i + 0.5) / count) + between(-0.36, 0.36) * (side.length / count);
        const out = folds.length % 2 === 0;
        folds.push({
          along: gone + d,
          point: side.at(d, out ? between(0.5, 1.15) * thick : -between(0.3, 0.9) * thick),
          width: out ? between(0.6, 1.2) * thick : thick * 0.16,
        });
      }
      gone += side.length;
      const [x, y] = side.at(side.length, 0);
      const reach = thick * 0.45;
      folds.push({ along: gone, point: [x + (x ? reach : -reach), y + (y ? reach : -reach)], width: thick * 0.4 });
    }
    return { folds, round: gone };
  }

  /** The piece of the loop between two distances, as points and widths. */
  function piece({ folds, round }, from, to) {
    const laps = [-1, 0, 1].flatMap((lap) => folds.map((f) => ({ ...f, along: f.along + lap * round })));
    const at = (d) => {
      const i = laps.findIndex((f) => f.along > d);
      const [a, b] = [laps[i - 1], laps[i]];
      const t = (d - a.along) / (b.along - a.along);
      return [a.point[0] + (b.point[0] - a.point[0]) * t, a.point[1] + (b.point[1] - a.point[1]) * t];
    };
    const inside = laps.filter((f) => f.along > from + 2 && f.along < to - 2);
    return { points: [at(from), ...inside.map((f) => f.point), at(to)], widths: [0.3, ...inside.map((f) => f.width), 0.3] };
  }

  /**
   * Lightning round an element. Without `laps` it never stops, but rests while off screen or in a
   * hidden tab. With reduced motion it is one still pose. Returns a function that removes it.
   */
  function electrify(el, { thick = 13, bolts = 2, lap = 2600, laps = Infinity } = {}) {
    if (still.matches && laps !== Infinity) return () => {};
    const layer = svg('svg', { class: 'jj-ring', 'aria-hidden': 'true', style: `--ink:${thick * 0.09}` });
    const runs = Array.from({ length: bolts }, (_, i) => {
      const run = { start: i / bolts, wire: svg('path', { class: 'jj-wire' }), bolt: svg('path', { class: 'jj-bolt' }) };
      layer.append(run.wire, run.bolt);
      return run;
    });
    el.append(layer);

    let edge;
    let pose = 0;
    let timer = null;
    let seen = false;
    const size = () => {
      edge = edgeFolds(el.offsetWidth, el.offsetHeight, thick);
    };

    function draw() {
      const gone = (pose * TICK) / lap;
      if (gone >= laps) return stop();
      // a fresh set of folds every third of a lap, so no two laps look alike
      if (pose % Math.round(lap / TICK / 3) === 0) size();
      for (const run of runs) {
        const { round } = edge;
        const head = ((gone + run.start) % 1) * round;
        // a single lap grows out of its start and shrinks into its end
        const length = round * 0.3 * Math.min(1, gone * 6 + (laps === Infinity ? 1 : 0.1), (laps - gone) * 6);
        const bolt = piece(edge, head - length, head);
        run.bolt.setAttribute('d', ribbon(bolt.points, bolt.widths));
        const wire = piece(edge, head - length * 1.2, head - length * 0.1);
        const slack = wire.points.map(([x, y]) => [x + between(-0.5, 0.5) * thick, y + between(-0.5, 0.5) * thick]);
        run.wire.setAttribute('d', ribbon(slack, slack.map(() => thick * 0.14)));
      }
      pose++;
    }
    function update() {
      const go = seen && !document.hidden && !still.matches;
      if (go && !timer) timer = setInterval(draw, TICK);
      if (!go && timer) timer = clearInterval(timer) ?? null;
    }
    const watch = new IntersectionObserver((entries) => {
      seen = entries.at(-1).isIntersecting;
      update();
    });
    const resize = new ResizeObserver(() => {
      size();
      if (still.matches) draw();
    });
    function stop() {
      clearInterval(timer);
      watch.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', update);
      still.removeEventListener('change', update);
      layer.remove();
    }

    size();
    draw();
    watch.observe(el);
    resize.observe(el);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    return stop;
  }

  return { playLogo, electrify };
})();
