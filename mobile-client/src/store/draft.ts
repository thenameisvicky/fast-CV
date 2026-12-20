import { createStore } from './create';

/** What is being crafted. It outlives the screen, so a share or a sign-in does not lose it. */
const store = createStore({ jobText: '', jobUrl: '' });

export const useDraft = store.use;
export const setDraft = store.set;

const URL_IN_TEXT = /https?:\/\/[^\s]+/;

/** Many apps share only a link. That fills the link field; longer text is the job itself. */
export function receiveShare(shared: string) {
  const text = shared.trim();
  const link = text.match(URL_IN_TEXT)?.[0] ?? '';
  const rest = text.replace(URL_IN_TEXT, '').trim();
  // a title beside a link is not a job description
  if (link && rest.length < 80) store.set({ jobUrl: link.slice(0, 2000), jobText: '' });
  else store.set({ jobText: text.slice(0, 20_000), jobUrl: link.slice(0, 2000) });
}
