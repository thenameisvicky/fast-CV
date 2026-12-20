import { browser, createShadowRootUi, defineContentScript } from '#imports';
import { DASHBOARD_URL } from '@/lib/config';
import { extractJob } from '@/lib/jd';
import { JOB_SITES } from '@/lib/sites';
import type { FrameMessage } from '@/ui/frame';
import { drawLogo } from '@jumpjob/logo';
import './style.css';

type State = { bottom: number; hiddenHosts: string[] };

const launcher = (patch?: { bottom?: number; hide?: string }) =>
  browser.runtime
    .sendMessage({ method: 'launcher', args: [patch] })
    .then((r) => (r as { data: State }).data);

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string) =>
  Object.assign(document.createElement(tag), { className });

export default defineContentScript({
  // e2e builds add their test page through WXT_EXTRA_MATCH
  matches: [...JOB_SITES, ...(import.meta.env.WXT_EXTRA_MATCH ? [import.meta.env.WXT_EXTRA_MATCH] : [])],
  cssInjectionMode: 'ui',

  async main(ctx) {
    if (location.origin === new URL(DASHBOARD_URL).origin) return;

    browser.runtime.onMessage.addListener((message, _sender, reply) => {
      if ((message as { type?: string }).type === 'jumpjob:extract') reply(extractJob());
    });

    const state = await launcher();
    if (state.hiddenHosts.includes(location.hostname)) return;

    const ui = await createShadowRootUi(ctx, {
      name: 'jumpjob-launcher',
      position: 'overlay',
      zIndex: 2147483647,
      // closed: the page's scripts cannot reach in
      mode: 'closed',
      onMount(container) {
        const root = element('div', 'root');
        const button = element('button', 'button');
        const dismiss = element('button', 'dismiss');
        const panel = element('iframe', 'panel');

        button.type = dismiss.type = 'button';
        button.setAttribute('aria-label', 'Open JumpJob');
        button.setAttribute('aria-expanded', 'false');
        const draw = () => button.replaceChildren(drawLogo(30));
        draw();
        button.addEventListener('pointerenter', draw);
        dismiss.textContent = '×';
        dismiss.title = 'Hide on this site';
        dismiss.setAttribute('aria-label', 'Hide JumpJob on this site');
        panel.title = 'JumpJob';
        panel.hidden = true;

        const place = (bottom: number) =>
          root.style.setProperty('--bottom', `${Math.min(Math.max(bottom, 8), innerHeight - 56)}px`);
        place(state.bottom);

        const toggle = (open: boolean) => {
          // loaded on first use, so an unused launcher makes no calls
          if (open && !panel.src) panel.src = browser.runtime.getURL('/panel.html');
          panel.hidden = !open;
          button.setAttribute('aria-expanded', String(open));
        };

        // the page can post messages too, so only the panel's own window is listened to
        ctx.addEventListener(window, 'message', (e) => {
          if (e.source !== panel.contentWindow) return;
          const message = e.data as FrameMessage;
          if (message.jumpjob === 'close') toggle(false);
          if (message.jumpjob === 'height') panel.style.setProperty('--height', `${message.height}px`);
        });

        // drag up and down; a press without movement is a click
        let from: { y: number; bottom: number } | null = null;
        let moved = false;
        button.addEventListener('pointerdown', (e) => {
          from = { y: e.clientY, bottom: parseFloat(root.style.getPropertyValue('--bottom')) };
          moved = false;
          button.setPointerCapture(e.pointerId);
        });
        button.addEventListener('pointermove', (e) => {
          if (!from) return;
          if (Math.abs(e.clientY - from.y) > 4) moved = true;
          if (moved) place(from.bottom + from.y - e.clientY);
        });
        button.addEventListener('pointerup', () => {
          from = null;
          if (moved) void launcher({ bottom: parseFloat(root.style.getPropertyValue('--bottom')) });
        });
        button.addEventListener('click', () => {
          if (!moved) toggle(panel.hidden);
          moved = false;
        });
        root.addEventListener('keydown', (e) => e.key === 'Escape' && toggle(false));
        dismiss.addEventListener('click', () => {
          void launcher({ hide: location.hostname });
          ui.remove();
        });

        root.append(panel, button, dismiss);
        container.append(root);
      },
    });
    ui.mount();
  },
});
