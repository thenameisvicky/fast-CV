import { expect } from 'chai';
import sinon from 'sinon';
import { RESUME } from '../seed/resume';
import { startWireApp, type WireApp } from '../seed/wire';
import type { Bullet, ResumeContent } from '../../builderEngine/types';
import { buildVocab, overlapRatio, unattested, verifyRun } from '../../library/builderEngine.lib';

describe('render library', () => {
  let app: WireApp;
  afterEach(async () => {
    sinon.restore();
    await app.t.close();
  });

  it('escapes resume text in the preview', async () => {
    app = await startWireApp();
    const { t, user } = app;
    const run = { ...RESUME, name: '<img src=x onerror=alert(1)>' };
    const res = await t.request('POST', '/api/v1/wire/render', { run }, user.auth);
    expect(res.status, JSON.stringify(res.body)).to.equal(200);
    expect(res.body.body).to.not.contain('<img');
    expect(res.body.css).to.contain('data:');
  });
});

const eq = (a: unknown, b: unknown, message?: string) => expect(a, message).to.equal(b);
const same = (a: unknown, b: unknown) => expect(a).to.deep.equal(b);
const ok = (a: unknown, message?: string) => expect(Boolean(a), message).to.equal(true);

const facts = {
  name: 'VIGNESHWARAN B',
  summary: {
    id: 's-1',
    text: 'Software Engineer with experience building SaaS apps. Used RabbitMQ Qdrant FastAPI Docker and MongoDB. Integrated FHIR EHR APIs with Azure Blob Storage over SFTP. Voice AI agent timelines.',
  },
  experience: [
    {
      id: 'e-2',
      org: 'Voxy India Private Limited',
      dates: 'October 2025 – Present',
      role: 'SDE Full time',
      location: '',
      bullets: [
        {
          id: 'b-3',
          text: 'Designed transcript reconciliation workflows to merge AI and human conversation streams into consistent production records.',
        },
      ],
    },
  ],
  skills: [
    {
      id: 'k-18',
      label: 'Backend',
      items: [
        'RAG',
        'RabbitMQ',
        'Qdrant',
        'FastAPI',
        'Docker',
        'MongoDB',
        'FHIR',
        'EHR',
        'Azure',
        'Blob',
        'Storage',
        'SFTP',
        'AWS',
      ],
    },
  ],
};

const vocab = buildVocab(facts);

const clone = <T>(o: T): T => structuredClone(o);

// The real bullet these tests rewrite, so expectations stay honest.
const SRC = facts.experience[0].bullets[0];

function runWith(bullets: Bullet[], extra: Partial<ResumeContent> = {}) {
  return verifyRun(
    {
      name: facts.name,
      summary: { id: facts.summary.id, text: facts.summary.text },
      experience: [{ ...facts.experience[0], bullets }],
      projects: [],
      skills: clone(facts.skills),
      ...extra,
    },
    facts,
  );
}

describe('verify library: no invented facts', () => {
  it('a faithful rewrite using only attested terms passes clean', () => {
    const out = runWith([
      {
        id: SRC.id,
        from: SRC.id,
        text: 'Built transcript reconciliation services for production voice workflows, merging AI-agent and human conversation timelines.',
      },
    ]);
    eq(out.verification.rejected.length, 0);
    eq(out.verification.flagged.length, 0);
    eq(out.experience![0].bullets.length, 1);
  });

  it('invented technologies are flagged', () => {
    const out = runWith([
      {
        id: SRC.id,
        from: SRC.id,
        text: 'Built transcript reconciliation services on Kubernetes and AWS Bedrock, merging AI-agent and human conversation timelines for production voice workflows.',
      },
    ]);
    const flags = out.verification.flagged;
    eq(flags.length, 1);
    const tokens = flags[0].issues[0].tokens!;
    ok(tokens.includes('Kubernetes'), `expected Kubernetes, got ${tokens}`);
    ok(tokens.includes('Bedrock'), `expected Bedrock, got ${tokens}`);
  });

  it('invented metrics are flagged', () => {
    const out = runWith([
      {
        id: SRC.id,
        from: SRC.id,
        text: 'Built transcript reconciliation services merging AI-agent and human conversation timelines, cutting review time by 40% for production voice workflows.',
      },
    ]);
    const tokens = out.verification.flagged[0].issues[0].tokens!;
    ok(
      tokens.some((t: string) => t.includes('40')),
      `expected the 40% claim, got ${tokens}`,
    );
  });

  it('an uncited bullet is rejected, not shown', () => {
    const out = runWith([{ id: SRC.id, text: 'Led a team of eight engineers.' }]);
    eq(out.verification.rejected.length, 1);
    eq(out.verification.rejected[0].issues[0].kind, 'no-citation');
  });

  it('a citation to a non-existent fact is rejected', () => {
    const out = runWith([
      { id: SRC.id, from: 'b-999', text: 'Built transcript reconciliation services.' },
    ]);
    eq(out.verification.rejected[0].issues[0].kind, 'bad-citation');
  });

  it('a bullet that drifts from its cited source is rejected and reverted', () => {
    const out = runWith([
      {
        id: SRC.id,
        from: SRC.id,
        text: 'Owned the company hiring strategy and closed twelve enterprise accounts.',
      },
    ]);
    eq(out.verification.rejected[0].issues[0].kind, 'weak-citation');
    eq(out.experience![0].bullets[0].text, SRC.text, 'should revert to the original wording');
    eq(out.experience![0].bullets[0].reverted, true);
  });

  it('skills cannot gain items that are not already yours', () => {
    const skills = clone(facts.skills);
    skills[0].items = ['Kubernetes', 'Terraform', ...skills[0].items];
    const out = runWith([{ id: SRC.id, from: SRC.id, text: SRC.text }], { skills });
    ok(!out.skills![0].items.includes('Kubernetes'));
    ok(!out.skills![0].items.includes('Terraform'));
    ok(out.skills![0].items.includes('RAG'), 'real skills must survive');
    const invented = out.verification.rejected.filter((r) => r.issues[0].kind === 'invented-skill');
    eq(invented.length, 2);
  });

  it('skill re-ordering is allowed', () => {
    const skills = clone(facts.skills);
    skills[0].items = [...skills[0].items].reverse();
    const out = runWith([{ id: SRC.id, from: SRC.id, text: SRC.text }], { skills });
    eq(out.skills![0].items.length, facts.skills[0].items.length);
    eq(out.verification.rejected.length, 0);
  });

  it('ordinary English words are not mistaken for invented claims', () => {
    same(unattested('Built and shipped production services with strong reliability.', vocab), []);
    same(unattested('Developed pipelines for quality and workflow reliability.', vocab), []);
  });

  it('terms genuinely in the resume are never flagged', () => {
    same(unattested('Used RabbitMQ, Qdrant, FastAPI, Docker and MongoDB.', vocab), []);
    same(unattested('Integrated FHIR/EHR APIs with Azure Blob Storage over SFTP.', vocab), []);
  });

  it('overlap ratio separates a rewrite from a replacement', () => {
    ok(overlapRatio(SRC.text, SRC.text) === 1);
    ok(overlapRatio('Built transcript reconciliation for voice workflows', SRC.text) > 0.5);
    ok(overlapRatio('Managed procurement budgets across three regions', SRC.text) < 0.2);
  });
});
