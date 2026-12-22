import { projects } from '../src/content/projects';
import { skills } from '../src/content/skills';
import { expect, markIntroSeen, scrollToY, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await markIntroSeen(page);
});

test('home page shows name, role, experience and projects without waiting', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Deepanshu Gupta' })).toBeVisible();
  await expect(page.getByText('Frontend Engineer').first()).toBeVisible();
  await expect(page.locator('#experience')).toContainText('Accenture');
  await expect(page.locator('#projects')).toContainText('Formsmith');
});

test('every project page loads', async ({ page }) => {
  for (const p of projects) {
    const res = await page.goto(`/projects/${p.slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: p.title })).toBeVisible();
  }
});

test('unknown project shows the not-found page with a 404 status', async ({ page, consoleErrors }) => {
  // next.config rewrites unknown slugs to the static 404 page (no function runs), so the
  // status is a real 404 rather than PPR's streamed 200.
  const res = await page.goto('/projects/does-not-exist');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'This reel is blank.' })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
  // Chromium logs the 404 document itself as a console error; that one is expected.
  const expected = 'Failed to load resource: the server responded with a status of 404 (Not Found)';
  consoleErrors.splice(0, consoleErrors.length, ...consoleErrors.filter((e) => e !== expected));
});

test('no link anywhere points at the PLACEHOLDER sentinel', async ({ page }) => {
  // Every link is real today; a PLACEHOLDER added later must render as "Coming soon",
  // never as a dead link.
  for (const path of ['/', ...projects.map((p) => `/projects/${p.slug}`)]) {
    await page.goto(path);
    expect(await page.locator('a[href*="PLACEHOLDER"]').count(), path).toBe(0);
  }
});

for (const slug of ['real-estate', 'crypto-tracker', 'travel']) {
  test(`a project with no github link shows no GitHub pill at all (${slug})`, async ({ page }) => {
    await page.goto(`/projects/${slug}`);
    await expect(page.getByRole('link', { name: /Visit live site/ })).toBeVisible();
    await expect(page.getByText(/GitHub/)).toHaveCount(0);
  });
}

test('carousel keyboard navigation moves between projects (desktop)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const section = page.locator('#projects');
  const top = await section.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await scrollToY(page, top + 200);
  const carousel = page.getByRole('group', { name: 'Projects' });
  await carousel.getByRole('button', { name: 'Next project' }).focus();
  const live = carousel.locator('[aria-live="polite"]');
  await expect(live).toContainText('Project 1 of 6');
  await page.keyboard.press('ArrowRight');
  await expect(live).toContainText('Project 2 of 6', { timeout: 5000 });
  await page.keyboard.press('ArrowRight');
  await expect(live).toContainText('Project 3 of 6', { timeout: 5000 });
  await page.keyboard.press('ArrowLeft');
  await expect(live).toContainText('Project 2 of 6', { timeout: 5000 });
});

test('mobile shows the swipe carousel, not the pinned gallery', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.locator('[data-gl-slot="projects"]')).toHaveCount(0);
  await expect(page.locator('#projects li[data-index]')).toHaveCount(6);
});

for (const width of [1440, 375]) {
  test(`outline D is gone behind Skills and Contact @ ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 400 ? 900 : 812 });
    await page.goto('/');
    await page.waitForTimeout(1500); // desktop: pinned reel mounts and refreshes triggers
    const outline = page.locator('[data-outline-d]');
    for (const id of ['experience', 'skills', 'contact']) {
      const top = await page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
      await scrollToY(page, top + (id === 'experience' ? 400 : 0));
      await page.waitForTimeout(600);
      const opacity = await outline.evaluate((el) => Number(getComputedStyle(el).opacity));
      if (id === 'experience') expect(opacity, 'outline D shows behind Experience').toBeGreaterThan(0.5);
      else expect(opacity, `outline D hidden behind ${id}`).toBe(0);
    }
  });
}

test('skills: every group is real HTML; desktop carousel pins and turns through all groups', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const section = page.locator('#skills');
  for (const { label, items } of skills) {
    await expect(section.getByRole('heading', { level: 3, name: label, exact: true })).toHaveCount(1);
    for (const item of items) await expect(section).toContainText(item);
  }
  await expect(section).toContainText('B.Tech in Computer Science');
  const top = await section.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await scrollToY(page, top);
  const groups = section.getByRole('list', { name: 'Skill groups' });
  await expect(groups.locator('[aria-current="step"]')).toContainText('Languages');
  await groups.getByRole('button', { name: /AI/ }).click();
  await expect(groups.locator('[aria-current="step"]')).toContainText('AI', { timeout: 5000 });
});

test('skills @ 375px: unpinned depth carousel moves by buttons and arrow keys, no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const section = page.locator('#skills');
  const top = await section.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await scrollToY(page, top);
  const counter = section.locator('[aria-live="polite"]');
  await expect(counter).toContainText('01');
  await section.getByRole('button', { name: 'Next skill group' }).click();
  await expect(counter).toContainText('Frameworks');
  await section.getByRole('group', { name: /Skill groups carousel/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(counter).toContainText('Styling');
  await page.keyboard.press('ArrowLeft');
  await expect(counter).toContainText('Frameworks');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
