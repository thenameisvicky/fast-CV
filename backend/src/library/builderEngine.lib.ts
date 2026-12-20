import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Bullet, FitStep, Issue, ResumeContent, Verification } from '../builderEngine/types';

/* ---------- Render: a resume as a one-page HTML document ---------- */

const FONT_DIR = path.resolve('assets/fonts');

export const M = {
  pageW: 595.276,
  pageH: 841.89,
  marginX: 37.44,
  contentW: 520.4,
  marginTop: 36,
  nameSize: 17.2,
  bodySize: 10.9,
  headSize: 12,
  leading: 13.6,
  bulletIndent: 12.26,
  bulletHang: -1.44,

  contactGap: -1.0, // name baseline -> contact baseline
  secGap: 5.2, // last body line -> next section heading
  firstSecGap: 10.8, // contact line -> first section heading
  ruleTop: 1.2, // heading -> rule
  ruleBottom: 4.4, // rule -> first line of section body
  firstEntryGap: 3.5, // section body start -> first entry
  entryGap: 2.0, // entry -> entry
  bulletsGap: 5.1, // role line -> first bullet
  projBulletsGap: 11.2, // project heading -> first bullet (wider in the source)
  bulletGap: 1.0, // bullet -> bullet
  skillFirstGap: -0.3, // rule -> first skill row
  sepGap: 6.7, // space each side of the '|' in the contact line
};

const FACES = [
  { family: 'LMRoman10', file: 'lmroman10-regular.otf', weight: 400, style: 'normal' },
  { family: 'LMRoman10', file: 'lmroman10-bold.otf', weight: 700, style: 'normal' },
  { family: 'LMRoman10', file: 'lmroman10-italic.otf', weight: 400, style: 'italic' },
  { family: 'LMRoman12', file: 'lmroman12-bold.otf', weight: 700, style: 'normal' },
];

const cache = new Map<string, string>();

function dataUri(file: string): string {
  let uri = cache.get(file);
  if (!uri) {
    uri = `data:font/otf;base64,${readFileSync(path.join(FONT_DIR, file)).toString('base64')}`;
    cache.set(file, uri);
  }
  return uri;
}

function fontFaceCss(base: string): string {
  return FACES.map((f) => {
    const src =
      base === 'data'
        ? `url('${dataUri(f.file)}') format('opentype')`
        : `url('${base}/${f.file}') format('opentype')`;
    return (
      `@font-face{font-family:'${f.family}';src:${src};` +
      `font-weight:${f.weight};font-style:${f.style};font-display:block}`
    );
  }).join('\n');
}

export function ladder(): FitStep[] {
  return [
    { ws: 0, lh: M.leading },
    { ws: -0.15, lh: M.leading },
    { ws: -0.3, lh: M.leading },
    { ws: -0.45, lh: M.leading },
    { ws: -0.45, lh: M.leading - 0.2 },
    { ws: -0.6, lh: M.leading - 0.4 },
    { ws: -0.7, lh: M.leading - 0.6 },
  ];
}

export function availableHeight(): number {
  return M.pageH - M.marginTop * 2;
}

function fitScript(): string {
  const avail = availableHeight();
  return `
(function(){
  var AVAIL = ${avail};
  var LADDER = ${JSON.stringify(ladder())};
  function contentHeight(page){
    var kids = page.children, bottom = 0;
    var top = page.getBoundingClientRect().top + ${M.marginTop} * 96 / 72;
    for (var i = 0; i < kids.length; i++) {
      var r = kids[i].getBoundingClientRect();
      if (r.bottom > bottom) bottom = r.bottom;
    }
    return (bottom - top) * 72 / 96;
  }
  window.jwFit = function(){
    var page = document.getElementById('jw-page');
    if (!page) return null;
    var used = 0, step = 0;
    for (step = 0; step < LADDER.length; step++) {
      page.style.wordSpacing = LADDER[step].ws + 'pt';
      page.style.lineHeight = LADDER[step].lh + 'pt';
      used = contentHeight(page);
      if (used <= AVAIL) break;
    }
    var overflow = used > AVAIL;
    if (step >= LADDER.length) step = LADDER.length - 1;
    var state = {
      fits: !overflow,
      compressed: step > 0,
      step: step,
      usedPt: Math.round(used * 10) / 10,
      availPt: Math.round(AVAIL * 10) / 10,
      overflowPt: Math.round(Math.max(0, used - AVAIL) * 10) / 10
    };
    window.__jwFit = state;
    document.documentElement.setAttribute('data-jw-fit', overflow ? 'overflow' : (step > 0 ? 'compressed' : 'exact'));
    try { window.dispatchEvent(new CustomEvent('jw-fit', {detail: state})); } catch (e) {}
    return state;
  };
  if (document.readyState === 'complete') { setTimeout(window.jwFit, 0); }
  else { window.addEventListener('load', function(){ setTimeout(window.jwFit, 0); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ setTimeout(window.jwFit, 0); });
})();
`;
}

const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export function css(fontBase: string): string {
  return `
${fontFaceCss(fontBase)}

*{margin:0;padding:0;box-sizing:border-box}
@page{size:${M.pageW}pt ${M.pageH}pt;margin:0}
html,body{background:#fff}
.page{
  width:${M.pageW}pt;min-height:${M.pageH}pt;
  padding:${M.marginTop}pt ${M.marginX}pt;
  background:#fff;color:#000;
  font-family:'LMRoman10',serif;
  font-size:${M.bodySize}pt;
  line-height:${M.leading}pt;
  text-align:justify;
  -webkit-font-smoothing:antialiased;
}
.name{font-family:'LMRoman12',serif;font-size:${M.nameSize}pt;font-weight:700;text-align:center;line-height:${M.nameSize * 1.05}pt}
.contact{text-align:center;margin-top:${M.contactGap}pt}
.contact a{color:#000;text-decoration:none}
.contact .sep{margin:0 ${M.sepGap}pt}

.sec{margin-top:${M.secGap}pt}
.sec:first-of-type{margin-top:${M.firstSecGap}pt}
.sec > h2{
  font-family:'LMRoman12',serif;
  font-size:${M.headSize}pt;font-weight:700;text-align:left;
  line-height:${M.headSize * 1.15}pt;
}
.rule{border-bottom:0.4pt solid #000;margin-top:${M.ruleTop}pt;margin-bottom:${M.ruleBottom}pt}

.summary{margin-top:0}
.entry{margin-top:${M.entryGap}pt}
.rule + .entry{margin-top:${M.firstEntryGap}pt}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:10pt;text-align:left}
.row .l{font-weight:700}
.row.sub .l{font-weight:400;font-style:italic}
.row .r{font-weight:inherit;font-style:inherit;white-space:nowrap;flex:none}
.row.sub .r{font-style:italic}
.proj-head{text-align:left}
.proj-head .nm{font-weight:700}
.proj-head .st{font-style:italic;margin-left:4pt}

ul{list-style:none;margin-top:${M.bulletsGap}pt}
.proj-head + ul{margin-top:${M.projBulletsGap}pt}
li{position:relative;padding-left:${M.bulletIndent}pt;margin-top:${M.bulletGap}pt}
li:first-child{margin-top:0}
li::before{content:'\\2022';position:absolute;left:${M.bulletHang}pt;top:0}

.skill{margin-top:0}
.rule + .skill{margin-top:${M.skillFirstGap}pt}
.skill .lb{font-weight:700}

[contenteditable]:focus{outline:1.5pt solid #2563eb;outline-offset:1pt;background:#eff6ff}
.jw-flag{background:#fee2e2;box-shadow:0 0 0 1pt #ef4444}
`;
}

function ed(id: string, text: string, editable: boolean): string {
  const attr = editable ? ` contenteditable="true" spellcheck="false" data-jw="${esc(id)}"` : '';
  return `<span${attr}>${esc(text)}</span>`;
}

function bullets(list: Bullet[] | undefined, editable: boolean): string {
  if (!list?.length) return '';
  return `<ul>${list.map((b) => `<li>${ed(b.id, b.text, editable)}</li>`).join('')}</ul>`;
}

function section(title: string, inner: string): string {
  if (!inner) return '';
  return `<section class="sec"><h2>${esc(title)}</h2><div class="rule"></div>${inner}</section>`;
}

export function renderBody(facts: ResumeContent, editable: boolean): string {
  const parts: string[] = [];

  parts.push(`<div class="name">${esc(facts.name)}</div>`);

  const contact = (facts.contacts || [])
    .map((c) => (c.url ? `<a href="${esc(c.url)}">${esc(c.label)}</a>` : esc(c.label)))
    .join('<span class="sep">|</span>');
  parts.push(`<div class="contact">${contact}</div>`);

  if (facts.summary) {
    parts.push(
      section(
        facts.summary.sectionTitle || 'Summary',
        `<div class="summary">${ed(facts.summary.id, facts.summary.text, editable)}</div>`,
      ),
    );
  }

  if (facts.experience && facts.experience.length) {
    const inner = facts.experience
      .map(
        (e) => `
      <div class="entry">
        <div class="row"><span class="l">${ed(e.id + ':org', e.org, editable)}</span><span class="r">${esc(e.dates)}</span></div>
        <div class="row sub"><span class="l">${ed(e.id + ':role', e.role, editable)}</span><span class="r">${esc(e.location)}</span></div>
        ${bullets(e.bullets, editable)}
      </div>`,
      )
      .join('');
    parts.push(section(facts.experienceTitle || 'Experience', inner));
  }

  if (facts.projects && facts.projects.length) {
    const inner = facts.projects
      .map(
        (p) => `
      <div class="entry">
        <div class="proj-head"><span class="nm">${ed(p.id + ':name', p.name, editable)}</span><span class="st">${ed(p.id + ':stack', p.stack, editable)}</span></div>
        ${bullets(p.bullets, editable)}
      </div>`,
      )
      .join('');
    parts.push(section(facts.projectsTitle || 'Personal Projects', inner));
  }

  if (facts.skills && facts.skills.length) {
    const inner = facts.skills
      .map(
        (s) => `
      <div class="skill"><span class="lb">${esc(s.label)}:</span> ${ed(s.id, (s.items || []).join(', '), editable)}</div>
    `,
      )
      .join('');
    parts.push(section(facts.skillsTitle || 'Skills', inner));
  }

  if (facts.education && facts.education.length) {
    const inner = facts.education
      .map(
        (e) => `
      <div class="entry">
        <div class="row"><span class="l">${esc(e.school)}</span><span class="r">${esc(e.dates)}</span></div>
        <div class="row sub"><span class="l">${esc(e.degree)}</span><span class="r">${esc(e.location)}</span></div>
      </div>`,
      )
      .join('');
    parts.push(section(facts.educationTitle || 'Education', inner));
  }

  return parts.join('\n');
}

export function renderHtml(facts: ResumeContent): string {
  const script = fitScript();
  const hash = createHash('sha256').update(script).digest('base64');
  const policy = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; script-src 'sha256-${hash}'`;
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><title>${esc(facts.name)}</title>
<style>${css('data')}</style></head>
<body><div class="page" id="jw-page">${renderBody(facts, false)}</div>
<script>${script}</script></body></html>`;
}

/* ---------- Verify: nothing in a crafted resume that the original does not back ---------- */

// Tailoring may reorder, re-weight, drop and re-phrase what is already in
// the user's resume (`facts`). It may never introduce a technology, employer, metric or claim
// that is not attested there. These checks enforce that mechanically, so the
// guarantee does not rest on the model following instructions.

// Capitalised words that legitimately start sentences / connect clauses and so
// must not be treated as unattested proper nouns.
const COMMON = new Set(
  `a an the and or but of for to in on with within across using
built develop developed developing design designed implement implemented integrate
integrated create created led lead work worked ship shipped drove drive own owned
maintained maintain improved improve reduced reduce increased increase delivered
deliver enabled enable support supported migrated migrate refactored refactor
automated automate optimised optimized optimise optimize scaled scale wrote write
added add set up build building engineered engineer architected architect
production system systems service services pipeline pipelines feature features
platform api apis backend frontend full stack data database quality reliability
performance latency throughput team teams user users customer customers business
end to end real time based driven first class high low new existing multiple
various several this that these those it its their there they we i my our
experienced experience skills tools technologies including such as well also
while when where which who whom whose what how why if then than so because
is are was were be been being has have had do does did will would can could
may might must shall should not no yes all any some most many few more less
over under between during before after above below up down out off again
further once here both each other same own too very just only own`.split(/\s+/),
);

export const norm = (s: string) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9+#.]/g, '');

function collectText(facts: ResumeContent): string[] {
  const out: string[] = [];
  if (facts.name) out.push(facts.name);
  for (const c of facts.contacts || []) out.push(c.label);
  if (facts.summary) out.push(facts.summary.text);
  for (const e of facts.experience || []) {
    out.push(e.org, e.role, e.dates, e.location);
    for (const b of e.bullets || []) out.push(b.text);
  }
  for (const p of facts.projects || []) {
    out.push(p.name, p.stack);
    for (const b of p.bullets || []) out.push(b.text);
  }
  for (const s of facts.skills || []) {
    out.push(s.label);
    for (const i of s.items || []) out.push(i);
  }
  for (const e of facts.education || []) out.push(e.school, e.degree, e.dates, e.location);
  return out.filter(Boolean);
}

export function buildVocab(facts: ResumeContent): Set<string> {
  const vocab = new Set<string>();
  for (const text of collectText(facts)) {
    for (const tok of String(text).split(/[\s,;:()/|]+/)) {
      const n = norm(tok);
      if (n) vocab.add(n);
      // "SFTP-to-Azure" and "rule-based" also attest their parts.
      for (const part of tok.split(/[-–—]/)) {
        const p = norm(part);
        if (p) vocab.add(p);
      }
    }
  }
  return vocab;
}

// Tokens worth checking: proper nouns, acronyms, camelCase, versions, numbers.
function checkableTokens(text: string): string[] {
  const out: string[] = [];
  const words = String(text).split(/[\s,;:()/|]+/);
  for (const word of words) {
    const raw = word.replace(/[.]$/, '');
    if (!raw) continue;
    for (const piece of raw.split(/[-–—]/)) {
      if (!piece) continue;
      const bare = piece.replace(/[^A-Za-z0-9+#.%]/g, '');
      if (!bare) continue;
      const isNumeric = /\d/.test(bare);
      const isAcronym = /^[A-Z0-9+#.]{2,}$/.test(bare);
      const isCamel = /^[a-z]+[A-Z]/.test(bare) || /[a-z][A-Z]/.test(bare);
      const isProper = /^[A-Z]/.test(bare);
      if (!(isNumeric || isAcronym || isCamel || isProper)) continue;
      if (!isNumeric && COMMON.has(bare.toLowerCase())) continue;
      out.push(bare);
    }
  }
  return out;
}

export function unattested(text: string, vocab: Set<string>): string[] {
  const bad: string[] = [];
  for (const tok of checkableTokens(text)) {
    if (!vocab.has(norm(tok))) bad.push(tok);
  }
  return [...new Set(bad)];
}

function indexSources(facts: ResumeContent): Map<string, string> {
  const byId = new Map<string, string>();
  if (facts.summary) byId.set(facts.summary.id, facts.summary.text);
  for (const e of facts.experience || []) {
    for (const b of e.bullets || []) byId.set(b.id, b.text);
  }
  for (const p of facts.projects || []) {
    for (const b of p.bullets || []) byId.set(b.id, b.text);
  }
  for (const s of facts.skills || []) byId.set(s.id, (s.items || []).join(', '));
  return byId;
}

// A rewritten bullet must still be a rewrite. If it shares almost no content
// words with its cited source, the citation is decorative and we reject it.
export function overlapRatio(a: string, b: string): number {
  const setA = new Set(
    String(a)
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3 && !COMMON.has(w)),
  );
  const setB = new Set(
    String(b)
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3 && !COMMON.has(w)),
  );
  if (!setA.size) return 0;
  let hit = 0;
  for (const w of setA) if (setB.has(w)) hit++;
  return hit / setA.size;
}

const MIN_OVERLAP = 0.34;

function checkBullet(out: Bullet, vocab: Set<string>, sources: Map<string, string>): Issue[] {
  const issues: Issue[] = [];
  if (out.id && sources.has(out.id) && out.text === sources.get(out.id)) {
    return [];
  }
  const src = out.from ? sources.get(out.from) : null;
  if (!out.from) {
    issues.push({ level: 'reject', kind: 'no-citation', detail: 'bullet cites no source fact' });
  } else if (!src) {
    issues.push({ level: 'reject', kind: 'bad-citation', detail: `unknown source id ${out.from}` });
  } else {
    const ov = overlapRatio(out.text, src);
    if (ov < MIN_OVERLAP) {
      issues.push({
        level: 'reject',
        kind: 'weak-citation',
        detail: `only ${Math.round(ov * 100)}% content overlap with ${out.from}`,
        source: src,
      });
    }
  }
  const bad = unattested(out.text, vocab);
  if (bad.length) {
    issues.push({
      level: 'flag',
      kind: 'unattested',
      detail: `not found anywhere in your resume: ${bad.join(', ')}`,
      tokens: bad,
    });
  }
  return issues;
}

// Rejected items are dropped and the original is restored; flagged items are
// kept but marked red in the modal for a human decision.
export function verifyRun<T extends ResumeContent>(
  run: T,
  facts: ResumeContent,
): T & { verification: Verification } {
  const vocab = buildVocab(facts);
  const sources = indexSources(facts);
  const report: Verification = { rejected: [], flagged: [], checked: 0 };

  const scrub = (list: Bullet[]): Bullet[] =>
    (list || [])
      .map((b): Bullet | null => {
        report.checked++;
        const issues = checkBullet(b, vocab, sources);
        const fatal = issues.filter((i) => i.level === 'reject');
        const flags = issues.filter((i) => i.level === 'flag');
        if (fatal.length) {
          const original = sources.get(b.from ?? '') || sources.get(b.id) || null;
          report.rejected.push({ id: b.id, text: b.text, issues: fatal, restored: original });
          return original ? { ...b, text: original, reverted: true } : null;
        }
        if (flags.length) {
          report.flagged.push({ id: b.id, text: b.text, issues: flags });
          return { ...b, flags: flags.flatMap((f) => f.tokens ?? []) };
        }
        return b;
      })
      .filter((b) => b !== null);

  if (run.summary) {
    const s = run.summary;
    report.checked++;
    const bad = unattested(s.text, vocab);
    const srcText = facts.summary ? facts.summary.text : '';
    const ov = overlapRatio(s.text, srcText);
    if (ov < 0.25) {
      report.rejected.push({
        id: 'summary',
        text: s.text,
        issues: [{ kind: 'weak-citation', detail: 'summary drifted from your own summary' }],
        restored: srcText,
      });
      run.summary = { ...s, text: srcText, reverted: true };
    } else if (bad.length) {
      report.flagged.push({
        id: 'summary',
        text: s.text,
        issues: [{ kind: 'unattested', detail: bad.join(', '), tokens: bad }],
      });
      run.summary = { ...s, flags: bad };
    }
  }

  for (const e of run.experience || []) e.bullets = scrub(e.bullets);
  for (const p of run.projects || []) p.bullets = scrub(p.bullets);

  // Skills may only ever be a re-ordering / subset of the master list.
  const masterSkills = new Map<string, Set<string>>();
  for (const s of facts.skills || []) masterSkills.set(s.label, new Set((s.items || []).map(norm)));
  for (const s of run.skills || []) {
    const allowed = masterSkills.get(s.label);
    if (!allowed) {
      s.items = [];
      continue;
    }
    const kept: string[] = [];
    for (const item of s.items || []) {
      if (allowed.has(norm(item))) kept.push(item);
      else
        report.rejected.push({
          id: s.id,
          text: item,
          issues: [{ kind: 'invented-skill', detail: `"${item}" is not in your skills` }],
        });
    }
    s.items = kept;
  }

  return Object.assign(run, { verification: report });
}
