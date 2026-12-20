// The panel inside a web page cannot size or close its own iframe, so it asks the launcher to.
export type FrameMessage = { jumpjob: 'height'; height: number } | { jumpjob: 'close' };

export const inFrame = window.parent !== window;

const tell = (message: FrameMessage) => window.parent.postMessage(message, '*');

export const closeFrame = () => tell({ jumpjob: 'close' });

/** Keeps the iframe exactly as tall as what it shows. */
export function followHeight(element: HTMLElement) {
  if (!inFrame) return;
  new ResizeObserver(() => tell({ jumpjob: 'height', height: element.offsetHeight })).observe(element);
  addEventListener('keydown', (e) => e.key === 'Escape' && closeFrame());
}
