import { DASHBOARD, expect, MODEL_PORT, test } from './fixtures';

const email = `e2e-${Date.now()}@example.com`;
const shots = process.env.E2E_SHOTS;

test('sign up on the web, craft from a job page, track it on the board', async ({ context, extensionId }) => {
  const errors: string[] = [];
  const web = await context.newPage();
  web.on('pageerror', (e) => errors.push(e.message));
  const shot = async (page: typeof web, name: string) => {
    if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
  };

  await web.goto(`${DASHBOARD}/signin`);
  await web.getByRole('button', { name: 'Create an account' }).click();
  await web.getByLabel('Email').fill(email);
  await web.getByLabel('Password').fill('password-123');
  await web.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(web.getByRole('heading', { name: 'Add your resume' })).toBeVisible();
  await shot(web, 'onboarding');
  await web.getByText('No PDF? Start from a template:').locator('..').getByRole('button').first().click();
  await expect(web.getByRole('heading', { name: 'Choose your model' })).toBeVisible();
  await web.getByRole('radio', { name: /Local model/ }).click();
  await web.getByRole('button', { name: 'Continue' }).click();
  await web.getByRole('button', { name: 'Go to the dashboard' }).click();
  await expect(web.getByRole('heading', { name: 'Overview' })).toBeVisible();

  // the sign-in survives a reload, and the refresh token is out of reach of scripts
  await web.reload();
  await expect(web.getByRole('heading', { name: 'Overview' })).toBeVisible();
  expect(await web.evaluate(() => document.cookie + JSON.stringify(localStorage))).not.toContain('jumpjob_rt');
  const cookie = (await context.cookies()).find((c) => c.name === 'jumpjob_rt');
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict' });

  const options = await context.newPage();
  await options.goto(`chrome-extension://${extensionId}/options.html`);
  await options.getByLabel('Address').fill(`http://127.0.0.1:${MODEL_PORT}`);
  await options.getByRole('button', { name: 'Save' }).click();
  await expect(options.getByRole('button', { name: 'Saved ✓' })).toBeVisible();
  await shot(options, 'ext-options');

  // the launcher on a job page; its shadow root is closed, so it is clicked by position
  const job = await context.newPage();
  job.on('pageerror', (e) => errors.push(e.message));
  await job.goto(`http://127.0.0.1:${MODEL_PORT}/job`);
  await expect(job.locator('jumpjob-launcher')).toBeAttached();
  await job.waitForTimeout(500);
  await job.mouse.click(40, 850 - 48);
  await expect.poll(() => job.frames().some((f) => f.url().includes('panel.html'))).toBe(true);
  const panel = job.frames().find((f) => f.url().includes('panel.html'))!;

  await panel.getByLabel('Email').fill(email);
  await panel.getByLabel('Password').fill('password-123');
  await panel.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(panel.getByRole('radio', { name: 'Local' })).toBeChecked();
  await expect(panel.getByLabel('Job description')).toHaveValue(/Site Reliability Engineer at Acme/);
  await panel.getByRole('button', { name: 'Craft resume' }).click();
  const result = panel.getByRole('region', { name: 'Result' });
  await expect(result).toContainText('Site Reliability Engineer');
  await shot(job, 'ext-craft');
  await panel.getByRole('tab', { name: 'Gaps & ATS' }).click();
  await expect(panel.getByText(/keywords are in your resume/)).toBeVisible();
  await shot(job, 'ext-gaps');
  await panel.getByRole('tab', { name: 'Tracker' }).click();
  await expect(panel.getByText('Acme')).toBeVisible();

  await web.goto(`${DASHBOARD}/tracker`);
  const card = web.getByRole('region', { name: 'Saved' }).getByText('Acme');
  await expect(card).toBeVisible();
  await shot(web, 'tracker-board');
  const from = (await card.boundingBox())!;
  const to = (await web.getByRole('region', { name: 'Applied' }).boundingBox())!;
  await web.mouse.move(from.x + 5, from.y + 5);
  await web.mouse.down();
  await web.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 12 });
  await web.mouse.up();
  await expect(web.getByRole('region', { name: 'Applied' }).getByText('Acme')).toBeVisible();
  await web.reload();
  await expect(web.getByRole('region', { name: 'Applied' }).getByText('Acme')).toBeVisible();

  await web.getByRole('tab', { name: 'Table' }).click();
  await web.getByRole('cell', { name: 'Acme' }).click();
  await expect(web.getByTitle('Resume preview')).toBeVisible();
  await shot(web, 'application');

  for (const [path, name] of [
    ['dashboard', 'overview'],
    ['craft', 'craft'],
    ['resumes', 'resumes'],
    ['settings', 'settings'],
    ['plan', 'plan'],
  ]) {
    await web.goto(`${DASHBOARD}/${path}`);
    await expect(web.getByRole('heading', { level: 1 })).toBeVisible();
    await web.waitForLoadState('networkidle');
    await shot(web, name!);
  }
  await web.getByRole('button', { name: 'Use dark theme' }).click();
  await shot(web, 'plan-dark');
  await web.setViewportSize({ width: 390, height: 800 });
  await web.goto(`${DASHBOARD}/tracker`);
  await expect(web.getByRole('heading', { name: 'Job tracker' })).toBeVisible();
  expect(await web.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await shot(web, 'tracker-narrow');

  await web.getByRole('button', { name: 'Toggle sidebar' }).click();
  await web.getByRole('button', { name: 'Log out' }).click();
  await expect(web.getByRole('heading', { name: 'Log in' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the button can be moved and hidden; popup and side panel open', async ({ context, extensionId }) => {
  const errors: string[] = [];
  for (const name of ['popup', 'sidepanel']) {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`chrome-extension://${extensionId}/${name}.html`);
    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  }

  const job = await context.newPage();
  await job.goto(`http://127.0.0.1:${MODEL_PORT}/job`);
  await expect(job.locator('jumpjob-launcher')).toBeAttached();
  await job.waitForTimeout(500);
  const opened = () => job.frames().some((f) => f.url().includes('panel.html'));

  // drag it 300px up: that must move it, not open it
  await job.mouse.move(40, 802);
  await job.mouse.down();
  await job.mouse.move(40, 502, { steps: 8 });
  await job.mouse.up();
  await job.waitForTimeout(500);
  expect(opened()).toBe(false);

  // the new place is remembered
  await job.reload();
  await job.waitForTimeout(800);
  await job.mouse.click(40, 802);
  await job.waitForTimeout(300);
  expect(opened()).toBe(false);
  await job.mouse.click(40, 502);
  await expect.poll(opened).toBe(true);

  // hover shows the dismiss button at its top right
  await job.mouse.move(40, 502);
  await job.mouse.click(62, 480);
  await expect(job.locator('jumpjob-launcher')).not.toBeAttached();
  await job.reload();
  await job.waitForTimeout(800);
  await expect(job.locator('jumpjob-launcher')).not.toBeAttached();
  expect(errors).toEqual([]);
});
