import { CASE, SCENES, type Prop, type SceneName, type Step } from '../scenes';
import { drawLogo, svg } from './logo';

/** `launch` is the logo arriving, `craft` keeps its lightning going, the rest are scenes. */
export type Loading = SceneName | 'launch' | 'craft';

// drawn round 0,0; the steps place them
const DRAW: Record<Prop['kind'], () => SVGElement[]> = {
  sheet: () => [
    svg('rect', { x: -33, y: -42, width: 66, height: 84, rx: 6, class: 'jj-paper' }),
    svg('path', { d: 'M-21-26H5M-21-12h42M-21 0h42M-21 12h30', class: 'jj-lines' }),
  ],
  coin: () => [svg('circle', { r: 19, class: 'jj-gold' }), svg('circle', { r: 11, class: 'jj-lines' })],
  key: () => [svg('path', { d: 'M-44-5H8a20 20 0 1 1 0 10H-24V17h-9V5h-3v9h-8ZM27-7a7 7 0 1 0 0 14a7 7 0 0 0 0-14Z', 'fill-rule': 'evenodd', class: 'jj-gold' })],
  bar: () => [svg('rect', { x: -11, y: -52, width: 22, height: 104, rx: 4, class: 'jj-gold' })],
  ring: () => [svg('circle', { r: 9, class: 'jj-ring' })],
  dot: () => [svg('circle', { r: 10, class: 'jj-gold' })],
};

function act(node: SVGElement, steps: Step[], ms: number) {
  node.animate(
    steps.map((s) => ({
      offset: s.at,
      opacity: s.show ?? 1,
      transform: `translate(${s.x}px, ${s.y}px) rotate(${s.turn ?? 0}deg) scale(${s.scale ?? 1})`,
      easing: 'ease-in-out',
    })),
    { duration: ms, iterations: Infinity },
  );
  return node;
}

export function drawLoader(size: number, loading: Loading): SVGElement {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (loading === 'launch' || loading === 'craft' || still) {
    return drawLogo(size, still ? 'still' : loading === 'craft' ? 'loop' : 'once');
  }
  const { ms, case: moves, props } = SCENES[loading];
  const logo = drawLogo(184, 'still');
  logo.setAttribute('x', '-92');
  logo.setAttribute('y', '-99');
  const layer = (front: boolean) =>
    props.filter((p) => !!p.front === front).map((p) => act(svg('g', { class: 'jj-prop' }, ...DRAW[p.kind]()), p.steps, ms));
  return svg(
    'svg',
    // the same scale as the logo alone, so the case keeps its size from one to the next
    { viewBox: '8 15 184 184', width: size, height: size, class: 'jj-scene', 'aria-hidden': 'true' },
    ...layer(false),
    act(svg('g', { class: 'jj-prop' }, logo), moves.length ? moves : [{ at: 0, ...CASE }], ms),
    ...layer(true),
  );
}
