/**
 * Finds the job description on the page: the selection first, then known job boards, then the
 * block that reads most like one. Runs inside the page, also through scripting.executeScript,
 * so it must not use anything from outside its own body.
 */
export function extractJob(): { text: string; how: string; url: string } {
  const MAX = 20_000;
  const found = (text: string, how: string) => ({
    text: text.slice(0, MAX),
    how,
    url: location.href,
  });
  const read = (el: Element | null) =>
    ((el as HTMLElement | null)?.innerText || '').replace(/\n{3,}/g, '\n\n').trim();

  const selection = String(window.getSelection() || '').trim();
  if (selection.length > 250) return found(selection, 'your selection');

  const known = [
    '#job-details',
    '.jobs-description__content',
    '.jobs-box__html-content',
    '.jobs-description-content__text',
    '[data-automation-id="jobPostingDescription"]',
    '#content .job__description',
    '.posting-page .section-wrapper',
    '[data-testid="job-description"]',
    '.job-description',
    '#jobDescriptionText',
    '.description__text',
    '.ashby-job-posting-right-pane',
    'article.posting',
  ];
  for (const query of known) {
    const text = read(document.querySelector(query));
    if (text.length > 400) return found(text, 'the job section');
  }

  const noise = /(^|\s)(nav|footer|header|aside|menu|sidebar|cookie|banner|advert|promo|related|similar|recommend)/i;
  const blocks = document.querySelectorAll('main, article, [role="main"], section, div');
  let best: { el: Element; text: string; score: number } | undefined;
  const candidates: { el: Element; text: string; score: number }[] = [];
  for (const el of blocks) {
    if (el.querySelector('main, article')) continue;
    const text = read(el);
    if (text.length < 400) continue;
    const name = `${el.getAttribute('class') || ''} ${el.id}`;
    if (noise.test(name)) continue;
    let linked = 0;
    const links = el.querySelectorAll('a');
    links.forEach((a) => (linked += a.innerText.length));
    if (linked / text.length > 0.45) continue;
    let score = text.length + el.querySelectorAll('p, li, br').length * 40 - links.length * 12;
    if (/job|posting|description|role|position|vacancy|career/i.test(name)) score += 1500;
    candidates.push({ el, text, score });
    if (!best || score > best.score) best = candidates[candidates.length - 1];
  }
  if (best) {
    // prefer a tighter block inside the winner that holds nearly all of its text
    let chosen = best;
    for (const c of candidates) {
      if (c !== best && best.el.contains(c.el) && c.text.length > best.text.length * 0.85) chosen = c;
    }
    return found(chosen.text, 'the job section');
  }
  const body = read(document.body);
  return body.length > 400 ? found(body, 'the whole page') : found('', '');
}
