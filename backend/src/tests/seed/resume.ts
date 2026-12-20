import type { ResumeContent } from '../../builderEngine/types';

export const RESUME: ResumeContent = {
  name: 'Asha Rao',
  contacts: [{ label: 'asha@example.com', url: 'mailto:asha@example.com' }],
  summary: { id: 'sum', text: 'Backend engineer building payment services in Go and PostgreSQL.' },
  experience: [
    {
      id: 'exp1',
      org: 'Ledger Co',
      role: 'Engineer',
      dates: '2023 - 2025',
      location: 'Chennai',
      bullets: [
        { id: 'b1', text: 'Built payment services in Go handling card settlements.' },
        { id: 'b2', text: 'Tuned PostgreSQL queries to cut report latency.' },
      ],
    },
  ],
  skills: [{ id: 's1', label: 'Languages', items: ['Go', 'SQL'] }],
  education: [
    { id: 'ed1', school: 'Anna University', degree: 'BE', dates: '2019 - 2023', location: '' },
  ],
};

export const JOB =
  'We are hiring a backend engineer to work on payment services using Go, PostgreSQL and Kubernetes.';

/** A model reply that rewrites one bullet faithfully and invents another. */
export const REPLY = JSON.stringify({
  jd: { title: 'Backend Engineer', company: 'Pay Co', keywords: ['Go', 'Kubernetes'] },
  summary: 'Backend engineer building payment services in PostgreSQL and Go.',
  bullets: [
    { from: 'b2', text: 'Tuned PostgreSQL queries to cut report latency.' },
    { from: 'b1', text: 'Operated Kubernetes clusters for 40 microservices at Netflix.' },
  ],
  skills: [{ id: 's1', items: ['SQL', 'Go', 'Rust'] }],
});
