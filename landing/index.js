// JumpJob landing: theme, nav, reveals, and the scripted demos.
// The product shots are HTML copies of the real dashboard with mock data.
document.documentElement.classList.add('js');

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Theme ---------- */

const themeMeta = $('meta[name="theme-color"]');
function paintTheme() {
  const light = document.documentElement.dataset.theme === 'light';
  themeMeta.content = light ? '#fbf7ef' : '#131315';
  $$('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme'));
}
$$('[data-theme-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch (e) {}
    paintTheme();
  }),
);
paintTheme();

/* ---------- Mobile nav ---------- */

const nav = $('.nav');
const navToggle = $('.nav-toggle');
function setNav(open) {
  nav.dataset.open = String(open);
  navToggle.setAttribute('aria-expanded', String(open));
}
navToggle?.addEventListener('click', () => setNav(nav.dataset.open !== 'true'));
$$('.nav-links a').forEach((a) => a.addEventListener('click', () => setNav(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.dataset.open === 'true') {
    setNav(false);
    navToggle.focus();
  }
});

/* ---------- The logo: plays on arrival, and again when someone points at it or presses it ---------- */

$$('[data-play-logo]').forEach((host) => {
  Lightning.playLogo(host);
  host.addEventListener('click', () => Lightning.playLogo(host));
});
$$('[data-play-logo], .nav .brand').forEach((host) => host.addEventListener('pointerenter', () => Lightning.playLogo(host)));

/* ---------- Plans: the one place for prices and limits on this site ---------- */

// Prices are in rupees and include taxes. TODO(intl): international pricing.
// Credits, watched pages and every other limit are PER MONTH on every billing period:
// a quarterly or yearly plan gets its monthly credits at the start of each month,
// and unused credits do not roll over.
const PERIODS = [
  { key: 'monthly', label: 'Monthly', billed: 'billed monthly' },
  { key: 'quarterly', label: 'Quarterly', billed: 'billed every 3 months' },
  { key: 'yearly', label: 'Yearly', billed: 'billed yearly' },
];
const PERIOD_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };
const DEFAULT_PERIOD = 'yearly';
const TOP_UP = { price: 49, credits: 50 };
const TRIAL_CREDITS = 10; // managed credits, once per verified account
const REFUND = { days: 7, underCredits: 10 }; // quarterly and yearly plans

const PLANS = [
  {
    key: 'free',
    name: 'Free',
    blurb: 'Your own key or a local model.',
    prices: { monthly: 0, quarterly: 0, yearly: 0 },
    limits: { versions: 3, tracker: 25, watchPages: 10, watchEvery: '3 hours' },
    features: (l) => [
      'Your own API key or a local model, unlimited',
      `${TRIAL_CREDITS} managed credits to try, once per verified account`,
      `${l.versions} saved resume versions`,
      `Track ${l.tracker} jobs`,
      `Watch ${l.watchPages} pages, checked every ${l.watchEvery}`,
      'Alerts in the extension and by email',
      'Phone app notifications',
      'Community support',
    ],
  },
  {
    key: 'go',
    name: 'Go',
    recommended: true,
    blurb: 'Managed AI for a steady job search.',
    prices: { monthly: 99, quarterly: 267, yearly: 949 },
    limits: { credits: 100, versions: 10, watchPages: 25, watchEvery: '30 minutes' },
    features: (l) => [
      `Managed AI, ${l.credits} credits a month`,
      `${l.versions} saved resume versions`,
      'Unlimited job tracking',
      'Cover letters and gap fixer',
      `Watch ${l.watchPages} pages, checked every ${l.watchEvery}`,
      'Alerts in the extension and by email',
      'Phone app notifications',
      `Top up ${TOP_UP.credits} credits for ${rupees(TOP_UP.price)}`,
      'Email support',
    ],
  },
  {
    key: 'pro',
    name: 'Pro',
    blurb: 'For an all-out search.',
    prices: { monthly: 599, quarterly: 1699, yearly: 5999 },
    limits: { credits: 500, versions: 20, watchPages: 100, watchEvery: '15 minutes', whatsapp: 100, autoApply: 100, followUps: 30 },
    features: (l) => [
      'Everything in Go, and:',
      `Managed AI, ${l.credits} credits a month`,
      `${l.versions} saved resume versions`,
      `Watch ${l.watchPages} pages, checked every ${l.watchEvery}`,
      `WhatsApp alerts, up to ${l.whatsapp} a month, as a digest`,
      `Auto-apply with your resume: opt-in, up to ${l.autoApply} a month, you solve captchas`,
      `Follow-up emails: drafts you approve, up to ${l.followUps} a day`,
      'Priority email support',
    ],
  },
];

function rupees(n) {
  return `₹${n.toLocaleString('en-IN')}`;
}
/** What a plan costs a month on a period, and how much that saves against paying monthly. */
function quote(plan, period) {
  const months = PERIOD_MONTHS[period];
  const total = plan.prices[period];
  const full = plan.prices.monthly * months;
  return {
    total,
    perMonth: Math.round(total / months),
    save: full ? Math.round((1 - total / full) * 100) : 0,
  };
}
function waitlistHref(plan, period) {
  const subject = `JumpJob waitlist (${plan.name}${plan.prices.monthly ? `, ${period}` : ''})`;
  const body = `Hi, please add me to the JumpJob waitlist.\n\nPlan: ${plan.name}${plan.prices.monthly ? ` (${period})` : ''}\nBrowser: `;
  return `mailto:b@jumpjob.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const periodsEl = $('[data-periods]');
const plansEl = $('[data-plans]');
let calmPlan = null; // takes the lightning off the recommended plan's button

function renderPlans(period) {
  calmPlan?.();
  const periodInfo = PERIODS.find((p) => p.key === period);
  plansEl.innerHTML = PLANS.map((plan) => {
    const q = quote(plan, period);
    const paid = plan.prices.monthly > 0;
    const billed = !paid
      ? 'Free forever'
      : period === 'monthly'
        ? 'Billed monthly'
        : `${rupees(q.total)} ${periodInfo.billed}${q.save ? ` · save ${q.save}%` : ''}`;
    const items = plan
      .features(plan.limits)
      .map((f) =>
        f.endsWith(':')
          ? `<li class="lead">${f}</li>`
          : `<li><svg class="i" aria-hidden="true"><use href="#i-check" /></svg>${f}</li>`,
      )
      .join('');
    return `<article class="plan${plan.recommended ? ' plan-main' : ''}">
      <h3>${plan.name}${plan.recommended ? ' <span class="rec">Recommended</span>' : ''}</h3>
      <p class="dim">${plan.blurb}</p>
      <p class="price"><span class="amount">${rupees(q.perMonth)}</span><span class="per">/month</span></p>
      <p class="billed">${billed}</p>
      <ul class="ticks">${items}</ul>
      <a class="btn ${plan.recommended ? 'btn-primary' : 'btn-ghost'} full" href="${waitlistHref(plan, period)}">Join the waitlist</a>
    </article>`;
  }).join('');
  calmPlan = Lightning.electrify($('.plan-main .btn', plansEl), { thick: 9, lap: 2200 });
  $$('button', periodsEl).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.period === period)));
}

if (periodsEl && plansEl) {
  periodsEl.innerHTML = PERIODS.map((p) => {
    const best = Math.max(...PLANS.map((plan) => quote(plan, p.key).save));
    return `<button type="button" data-period="${p.key}">${p.label}${best ? ` <span class="save">save up to ${best}%</span>` : ''}</button>`;
  }).join('');
  periodsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-period]');
    if (b) renderPlans(b.dataset.period);
  });
  renderPlans(DEFAULT_PERIOD);
}

/* ---------- Waitlist: an email link does nothing without an email app, so offer webmail too ---------- */

const join = $('[data-join]');
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="mailto:"][href*="waitlist"]');
  if (!link || link.closest('[data-join]')) return;
  e.preventDefault();
  const { pathname: to, search } = new URL(link.href);
  // URLSearchParams would write spaces as "+", which some mail pages show as they are
  const [subject, body] = ['subject', 'body'].map((k) => encodeURIComponent(new URLSearchParams(search).get(k) ?? ''));
  $('[data-join-gmail]').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`;
  $('[data-join-outlook]').href = `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${subject}&body=${body}`;
  $('[data-join-app]').href = link.href;
  $('[data-join-copy]').textContent = 'Copy';
  join.showModal();
});
join?.addEventListener('click', (e) => {
  if (e.target === join || e.target.closest('[data-join-close]')) join.close();
});
$('[data-join-copy]')?.addEventListener('click', async (e) => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText('b@jumpjob.in');
    button.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren($('.join-copy b'));
    button.textContent = 'Press Ctrl+C';
  }
});

// numbers named in the FAQ
const BIND = {
  trialCredits: TRIAL_CREDITS,
  topUpCredits: TOP_UP.credits,
  topUpPrice: rupees(TOP_UP.price),
  autoApply: PLANS.find((p) => p.key === 'pro').limits.autoApply,
  followUps: PLANS.find((p) => p.key === 'pro').limits.followUps,
  refundDays: REFUND.days,
  refundCredits: REFUND.underCredits,
};
$$('[data-bind]').forEach((el) => (el.textContent = String(BIND[el.dataset.bind])));

// structured data for search engines, from the same plans and the visible FAQ
function addJsonLd(data) {
  const s = document.createElement('script');
  s.type = 'application/ld+json';
  s.textContent = JSON.stringify(data);
  document.head.append(s);
}
addJsonLd({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': 'https://www.jumpjob.in/#app',
  offers: PLANS.flatMap((plan) =>
    (plan.prices.monthly ? PERIODS : PERIODS.slice(0, 1)).map((p) => ({
      '@type': 'Offer',
      name: plan.prices.monthly ? `${plan.name} (${p.label.toLowerCase()})` : plan.name,
      price: String(plan.prices[p.key]),
      priceCurrency: 'INR',
      ...(plan.prices.monthly && {
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: String(plan.prices[p.key]),
          priceCurrency: 'INR',
          billingDuration: `P${PERIOD_MONTHS[p.key]}M`,
        },
      }),
    })),
  ),
});
addJsonLd({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: $$('.faq details').map((d) => ({
    '@type': 'Question',
    name: $('summary', d).textContent.trim(),
    acceptedAnswer: { '@type': 'Answer', text: $('p', d).textContent.trim() },
  })),
});

/* ---------- Reveal on scroll ---------- */

const revealer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
    }
  },
  { rootMargin: '0px 0px -10% 0px' },
);
$$('.reveal').forEach((el) => revealer.observe(el));

/* ---------- Stages: a fixed design size, scaled to fit ---------- */

function fit(wrap) {
  const stage = $('.stage', wrap);
  const width = wrap.clientWidth;
  const narrow = wrap.dataset.nw && width < (wrap.dataset.below ?? 640);
  const w = Number(narrow ? wrap.dataset.nw : wrap.dataset.w);
  const h = Number(narrow ? wrap.dataset.nh : wrap.dataset.h);
  const s = width / w;
  wrap.dataset.size = narrow ? 'narrow' : 'wide';
  stage.style.setProperty('--w', `${w}px`);
  stage.style.setProperty('--h', `${h}px`);
  stage.style.setProperty('--s', String(s));
  wrap.style.aspectRatio = 'auto';
  wrap.style.height = `${h * s}px`;
}
const sizer = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
$$('.stage-wrap').forEach((wrap) => {
  fit(wrap);
  sizer.observe(wrap);
});

/* ---------- Player: runs a demo script, pausable at every wait ---------- */

class Player {
  constructor(root, { script, setup, poster }) {
    this.root = root;
    // small feature demos have no .stage; they run on their UI block
    this.stage = $('.stage', root) || $('.ui', root) || root;
    this.script = script;
    this.poster = poster;
    this.visible = false;
    this.userPaused = false;
    this.playing = false;
    this.running = false;
    this.pending = null;
    this.timer = null;
    setup?.(this);

    const toggle = $('.demo-toggle', root);
    toggle?.addEventListener('click', () => {
      this.userPaused = !this.userPaused;
      root.classList.toggle('paused', this.userPaused);
      toggle.setAttribute('aria-label', this.userPaused ? 'Play demo' : 'Pause demo');
      this.update();
    });
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.update();
    }, { threshold: 0.2 }).observe(root);
    document.addEventListener('visibilitychange', () => this.update());
    reduce.addEventListener('change', () => this.update());
    if (reduce.matches) poster?.(this);
  }

  update() {
    if (reduce.matches) {
      this.halt();
      this.playing = false;
      this.poster?.(this);
      return;
    }
    const go = this.visible && !this.userPaused && !document.hidden;
    if (go === this.playing) return;
    this.playing = go;
    if (!go) return this.halt();
    if (!this.running) this.loop();
    else this.arm();
  }

  async loop() {
    this.running = true;
    for (;;) await this.script(this);
  }

  wait(ms) {
    return new Promise((resolve) => {
      this.pending = { resolve, left: ms, at: 0 };
      if (this.playing) this.arm();
    });
  }

  arm() {
    const p = this.pending;
    if (!p || this.timer) return;
    p.at = performance.now();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.pending = null;
      p.resolve();
    }, p.left);
  }

  halt() {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.pending.left -= performance.now() - this.pending.at;
  }

  el(name) {
    return $(`[data-el="${name}"]`, this.stage);
  }
  set(name, value = '') {
    this.stage.setAttribute(`data-${name}`, value);
  }
  unset(...names) {
    names.forEach((n) => this.stage.removeAttribute(`data-${n}`));
  }
  size() {
    const s = parseFloat(this.stage.style.getPropertyValue('--s')) || 1;
    return { s, w: parseFloat(this.stage.style.getPropertyValue('--w')), h: parseFloat(this.stage.style.getPropertyValue('--h')) };
  }

  /** Where an element's middle sits, in the stage's own unscaled pixels. */
  point(target) {
    const el = typeof target === 'string' ? this.el(target) : target;
    const { s } = this.size();
    const r = el.getBoundingClientRect();
    const o = this.stage.getBoundingClientRect();
    return [(r.left - o.left + r.width / 2) / s, (r.top - o.top + r.height / 2) / s];
  }
  place(x, y, ms) {
    const c = this.el('cursor');
    c.style.setProperty('--move', `${ms}ms`);
    // the arrow's tip is about 4px in from the svg corner
    c.style.setProperty('--cx', `${x - 4}px`);
    c.style.setProperty('--cy', `${y - 3}px`);
  }
  async move(target, ms = 900) {
    const [x, y] = Array.isArray(target) ? target : this.point(target);
    this.place(x, y, ms);
    await this.wait(ms + 60);
  }
  async click(name) {
    const c = this.el('cursor');
    c.classList.remove('click');
    void c.offsetWidth;
    c.classList.add('click');
    const t = name && this.el(name);
    t?.classList.add('press');
    await this.wait(260);
    t?.classList.remove('press');
  }
  async count(el, from, to, ms, fmt = String) {
    const steps = Math.max(1, Math.round(ms / 40));
    for (let i = 1; i <= steps; i++) {
      el.textContent = fmt(Math.round(from + ((to - from) * i) / steps));
      await this.wait(ms / steps);
    }
  }
  async type(el, text, perSecond = 30) {
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      await this.wait(1000 / perSecond);
    }
  }
  async fadeOut() {
    this.stage.classList.add('fade');
    await this.wait(500);
  }
}

/* ---------- Job tracker: one card moves Saved → Applied → Interview ---------- */

function boardCounts(board) {
  $$('.col', board).forEach((col) => {
    $('[data-count]', col).textContent = String($$('.bcard', col).length);
  });
}

/** Puts a card at the top of a column and lets it glide there from where it was. */
function placeCard(c, card, col) {
  const { s } = c.size();
  const first = card.getBoundingClientRect();
  card.style.transform = '';
  col.insertBefore(card, $('.col-h', col).nextSibling);
  const last = card.getBoundingClientRect();
  // the stage is scaled, so screen pixels are turned back into its own pixels
  const dx = (first.left - last.left) / s;
  const dy = (first.top - last.top) / s;
  boardCounts(c.el('board'));
  return { dx, dy };
}

async function moveCard(c, card, colName) {
  const { dx, dy } = placeCard(c, card, $(`[data-col="${colName}"]`, c.stage));
  card.classList.add('lifted');
  card.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 12}px) rotate(-1.5deg)`, offset: 0.5 },
      { transform: 'none' },
    ],
    { duration: 900, easing: 'cubic-bezier(.45,0,.2,1)' },
  );
  await c.wait(920);
  card.classList.remove('lifted');
}

/** Lets a visitor move the cards: drag one to any column, or click it to send it to the next one. */
function playableBoard(c) {
  const board = c.el('board');
  let held = null;

  // from the first touch the board is the visitor's: the scripted demo does not come back
  function takeOver() {
    if (c.taken) return;
    c.taken = true;
    c.userPaused = true;
    c.update();
    board.style.opacity = '';
    $$('.lifted', board).forEach((card) => card.classList.remove('lifted'));
  }
  function drop(card, col) {
    const moved = card.parentElement !== col;
    const { dx, dy } = placeCard(c, card, col);
    if (!reduce.matches) {
      card.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    // on a phone the board is wider than the screen
    board.scrollTo({ left: col.offsetLeft - board.offsetLeft - 60, behavior: reduce.matches ? 'auto' : 'smooth' });
    if (moved && col.dataset.col === 'offer') Lightning.electrify(card, { thick: 10, lap: 900, laps: 1 });
  }
  function columnAt(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-col]');
  }
  function letGo() {
    const { card } = held;
    held = null;
    card.classList.remove('lifted', 'held');
    $('.col.over', board)?.classList.remove('over');
    return card;
  }

  board.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.bcard');
    if (!card || held || e.button !== 0) return;
    takeOver();
    held = { card, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - held.x, e.clientY - held.y];
    if (!held.dragging && Math.hypot(dx, dy) < 5) return;
    held.dragging = true;
    held.card.classList.add('lifted', 'held');
    const { s } = c.size();
    held.card.style.transform = `translate(${dx / s}px, ${dy / s}px) rotate(-1.5deg)`;
    const over = columnAt(e);
    $$('.col', board).forEach((col) => col.classList.toggle('over', col === over));
  });
  board.addEventListener('pointerup', (e) => {
    if (held?.id !== e.pointerId) return;
    const { dragging } = held;
    const over = columnAt(e);
    const card = letGo();
    const from = card.closest('.col');
    const cols = $$('.col', board);
    drop(card, dragging ? (board.contains(over) ? over : from) : cols[(cols.indexOf(from) + 1) % cols.length]);
  });
  // the browser took the gesture over to scroll the page
  board.addEventListener('pointercancel', () => {
    if (held) letGo().style.transform = '';
  });
}

const boardDemo = {
  setup(c) {
    c.initial = c.el('board').innerHTML;
    playableBoard(c);
  },
  poster(c) {
    if (!c.taken) c.el('board').innerHTML = c.initial;
  },
  async script(c) {
    const board = c.el('board');
    board.innerHTML = c.initial;
    board.style.opacity = '';
    await c.wait(1600);
    const card = $('[data-card="move"]', board);
    await moveCard(c, card, 'applied');
    await c.wait(1800);
    await moveCard(c, card, 'interview');
    await c.wait(3000);
    board.style.transition = 'opacity .4s';
    board.style.opacity = '0';
    await c.wait(450);
  },
};

/* ---------- Website Watcher ---------- */

function watcherReset(c) {
  c.unset('found', 'form');
  c.stage.classList.remove('fade');
  c.el('role-count').textContent = '0';
  c.el('watch-text').textContent = 'Watching · checked 2 min ago';
  c.el('watching').classList.remove('busy');
  ['n1', 'n2', 'n3'].forEach((n) => c.el(n).classList.remove('in'));
  c.el('f-name').textContent = '';
  c.el('f-mail').textContent = '';
  c.el('f-file').classList.remove('in');
  c.el('captcha').classList.remove('done');
  c.el('apply-btn').classList.remove('ready');
  c.place(380, 470, 0);
}

const watcherDemo = {
  poster(c) {
    watcherReset(c);
    c.set('found');
    c.set('form');
    c.el('role-count').textContent = '1';
    c.el('watch-text').textContent = 'New role found';
    c.el('f-name').textContent = c.el('f-name').dataset.text;
    c.el('f-mail').textContent = c.el('f-mail').dataset.text;
    c.el('f-file').classList.add('in');
    c.el('captcha').classList.add('done');
    c.el('apply-btn').classList.add('ready');
  },
  async script(c) {
    watcherReset(c);
    await c.wait(1500);
    c.el('watching').classList.add('busy');
    c.el('watch-text').textContent = 'Checking now…';
    await c.wait(1300);
    c.el('watching').classList.remove('busy');
    c.el('watch-text').textContent = 'New role found';
    c.set('found');
    c.el('role-count').textContent = '1';
    await c.wait(1000);
    for (const n of ['n1', 'n2', 'n3']) {
      c.el(n).classList.add('in');
      await c.wait(650);
    }
    await c.wait(1900);
    ['n1', 'n2', 'n3'].forEach((n) => c.el(n).classList.remove('in'));
    await c.wait(350);
    c.set('form');
    await c.wait(700);
    await c.type(c.el('f-name'), c.el('f-name').dataset.text, 26);
    await c.type(c.el('f-mail'), c.el('f-mail').dataset.text, 34);
    c.el('f-file').classList.add('in');
    await c.wait(600);
    await c.move($('.captcha .box', c.stage), 900);
    await c.click();
    c.el('captcha').classList.add('done');
    await c.wait(700);
    await c.move('apply-btn', 800);
    c.el('apply-btn').classList.add('ready');
    await c.wait(2600);
    await c.fadeOut();
  },
};

/* ---------- Start ---------- */

const DEMOS = { board: boardDemo, watcher: watcherDemo };
$$('[data-demo]').forEach((root) => {
  const demo = DEMOS[root.dataset.demo];
  if (demo) new Player(root, demo);
});
