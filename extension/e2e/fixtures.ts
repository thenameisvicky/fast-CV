import { chromium, test as base, type BrowserContext } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import path from 'node:path';

export const DASHBOARD = process.env.E2E_DASHBOARD_URL ?? 'http://localhost:3000';
export const MODEL_PORT = 11499;

const JOB = `Site Reliability Engineer at Acme. We are looking for an engineer who writes Go,
runs PostgreSQL in production, and is comfortable with Kubernetes. You will own services,
improve reliability, review code, and help the team ship safely. ${'Good communication matters. '.repeat(12)}`;

/** Stands in for a job board and for Ollama. */
function fakeWorld(): Server {
  return createServer((req, res) => {
    if (req.url === '/job') {
      res.setHeader('content-type', 'text/html');
      return res.end(`<!doctype html><title>Site Reliability Engineer, Acme</title><nav>Home</nav><div class="job-description"><p>${JOB}</p></div>`);
    }
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const prompt: string = JSON.parse(body || '{}').messages?.[1]?.content ?? '';
      const answer = prompt.includes('JOB POSTING')
        ? { title: 'Site Reliability Engineer', company: 'Acme', keywords: ['Go', 'Kubernetes'] }
        : {};
      res.setHeader('content-type', 'application/json');
      res.setHeader('access-control-allow-origin', req.headers.origin ?? '*');
      // slow enough to see the progress screen
      setTimeout(() => res.end(JSON.stringify({ message: { content: JSON.stringify(answer) } })), 700);
    });
  });
}

export const test = base.extend<{ context: BrowserContext; extensionId: string }>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const server = fakeWorld();
    await new Promise<void>((resolve) => server.listen(MODEL_PORT, '127.0.0.1', resolve));
    const extension = path.resolve(import.meta.dirname, '../dist/chrome-mv3');
    // only Playwright's Chromium still loads an unpacked extension from the command line
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      viewport: { width: 1366, height: 850 },
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    await use(context);
    await context.close();
    server.close();
  },
  extensionId: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await use(new URL(worker.url()).host);
  },
});
export const expect = test.expect;
