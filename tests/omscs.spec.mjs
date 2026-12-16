import { test, expect } from '@playwright/test';

const degreeTitle = 'M.S. in Computer Science at Georgia Tech';

test('the desktop menu opens by keyboard, dismisses outside, and links between pages', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const toggle = page.locator('.portfolio-menu .menu-toggle');
  const intro = page.locator('.hero');
  const top = (await intro.boundingBox()).y;
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.portfolio-menu .section-menu')).toBeVisible();
  expect((await intro.boundingBox()).y).toBe(top);
  await intro.locator('.lede').click();
  await expect(page.locator('.portfolio-menu .section-menu')).toBeHidden();

  const omscs = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: degreeTitle });
  await omscs.click();
  await expect(page).toHaveURL(/\/omscs\/$/);
  await expect(omscs).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(degreeTitle);
  await expect(page.locator('.omscs-intro .eyebrow:has(+ h1)')).toHaveText('Specialization in Computational Perception and Robotics');
  await expect(page).toHaveTitle(`${degreeTitle} | Nilabro Saha`);
  await page.goto('/omscs/#cs-7638');
  await expect(page.getByRole('heading', { name: 'Robotics: AI Techniques' })).toBeInViewport();
  await toggle.click();
  await page.locator('.portfolio-menu').getByRole('link', { name: 'Publications', exact: true }).click();
  await expect(page).toHaveURL(/\/#publications$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/omscs\/#cs-7638$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/#publications$/);
  const portfolio = page.getByRole('link', { name: 'Portfolio', exact: true });
  await portfolio.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(intro).toBeInViewport();
  await omscs.click();
  await portfolio.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(portfolio).toHaveAttribute('aria-current', 'page');
});

test('the MSCS section menu is available from both pages and jumps to each course', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const portfolioToggle = page.locator('.portfolio-menu summary');
  const toggle = page.locator('.omscs-menu summary');
  const menu = page.locator('.omscs-menu .section-menu');
  const intro = page.locator('.hero');
  const closedY = (await intro.boundingBox()).y;

  await portfolioToggle.click();
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await expect(page.locator('.portfolio-menu .section-menu')).toBeHidden();
  expect((await intro.boundingBox()).y).toBeGreaterThan(closedY);
  const bounds = await menu.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await menu.getByRole('link', { name: /CS 8001 ODT/ }).click();
  await expect(page).toHaveURL(/\/omscs\/#cs-8001-odt$/);
  await expect(page.locator('#cs-8001-odt h2')).toBeInViewport();

  for (const id of ['cs-6601', 'cs-7638']) {
    await toggle.click();
    await menu.locator(`a[href="#${id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/omscs/#${id}$`));
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
    await expect(menu).toBeHidden();
  }
});

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`cross-page slides respect ${reducedMotion} motion preference`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      document.addEventListener('animationstart', event => {
        if (event.target.id !== 'main' || !event.animationName.startsWith('page-slide-')) return;
        const slides = JSON.parse(sessionStorage.getItem('test-page-slides') ?? '[]');
        slides.push({
          name: event.animationName,
          offset: getComputedStyle(document.documentElement).getPropertyValue('--page-slide-offset').trim(),
          header: getComputedStyle(document.querySelector('.site-header')).animationName,
          body: getComputedStyle(document.body).animationName,
          footer: getComputedStyle(document.querySelector('.site-footer')).animationName,
        });
        sessionStorage.setItem('test-page-slides', JSON.stringify(slides));
      });
    });
    const recordedSlides = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('test-page-slides') ?? '[]'));
    const expected = reducedMotion === 'reduce' ? [] : [
      { name: 'page-slide-in', offset: '28vw', header: 'none', body: 'none', footer: 'page-slide-in' },
      { name: 'page-slide-in', offset: '-28vw', header: 'none', body: 'none', footer: 'page-slide-in' },
    ];
    await page.goto('/');
    expect(await recordedSlides()).toEqual([]);
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: degreeTitle }).click();
    await expect(page).toHaveURL(/\/omscs\/$/);
    await expect.poll(recordedSlides).toEqual(expected.slice(0, 1));
    await expect(page.locator('html.page-slide-in')).toHaveCount(0);
    await page.getByRole('link', { name: 'Portfolio', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(recordedSlides).toEqual(expected);
  });
}

test('slow cross-page navigation shows a centered status and waits for the destination to load', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const documentGate = Promise.withResolvers();
  const imageGate = Promise.withResolvers();
  await page.route('**/omscs/', async route => {
    await documentGate.promise;
    await route.continue();
  });
  await page.route('**/thumbs/solar-system.webp?*', async route => {
    await imageGate.promise;
    await route.continue();
  });

  try {
    await page.goto('/');
    const loader = page.locator('.navigation-loading');
    const main = page.locator('#main');
    const waiting = await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: degreeTitle }).evaluate(link => {
      link.click();
      const status = document.querySelector('.navigation-loading');
      const sourceMain = document.querySelector('#main');
      const { x, y, width, height } = status.getBoundingClientRect();
      return {
        displayed: getComputedStyle(status).display,
        animation: getComputedStyle(sourceMain).animationName,
        visibility: getComputedStyle(sourceMain).visibility,
        x: x + width / 2,
        y: y + height / 2,
      };
    });
    expect(waiting).toMatchObject({ displayed: 'flex', animation: 'none', visibility: 'visible' });
    expect(waiting.x).toBeCloseTo(page.viewportSize().width / 2, 0);
    expect(waiting.y).toBeCloseTo(page.viewportSize().height / 2, 0);

    documentGate.resolve();
    await page.waitForURL(/\/omscs\/$/, { waitUntil: 'commit' });
    await expect(loader).toBeVisible();
    await expect(main).toHaveCSS('visibility', 'hidden');
    await expect(page.locator('.site-header')).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/page-slide-in/);

    imageGate.resolve();
    await expect(loader).toBeHidden();
    await expect(main).toBeVisible();
  } finally {
    documentGate.resolve();
    imageGate.resolve();
  }
});

for (const width of [320, 390, 768, 1280]) {
  test(`the course gallery and header fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/omscs/');
    await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: degreeTitle })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#cs-7638 .section-index')).toHaveText('CS 7638 · Fall 2026 · Completed · Grade A (96.74%)');
    await expect(page.locator('#cs-6601')).toContainText('CS 6601 · Spring 2027 · Upcoming');
    await expect(page.locator('#cs-8001-odt')).toContainText('CS 8001 ODT · Spring 2027 · Upcoming seminar');
    const gallery = page.locator('#cs-7638 .course-gallery');
    const tabs = gallery.getByRole('tab');
    await expect(tabs).toHaveCount(7);
    expect(await tabs.evaluateAll(items => items.map(item => item.getAttribute('aria-label') || item.textContent.trim()))).toEqual([
      'Hop Scotch', 'Solar System', 'Warehouse Path Search', 'Warehouse Path Smoothing', 'Drone PID Control',
      'Stochastic Warehouse Policy', 'Indiana Drones SLAM',
    ]);
    await expect(gallery.getByRole('tabpanel')).toHaveCount(1);
    await expect(gallery.getByRole('tab', { selected: true })).toHaveAccessibleName('Hop Scotch');
    const strip = gallery.getByRole('tablist');
    expect(await strip.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(width <= 768);
    await page.locator('.portfolio-menu .menu-toggle').click();
    await expect(page.locator('.portfolio-menu .section-menu')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('preloads matching GIFs from either portfolio page', async ({ page }) => {
  for (const path of ['/', '/omscs/']) {
    await page.goto(path);
    const preloads = page.locator('link[rel="preload"][as="image"][href*="-replay.gif"]');
    await expect(preloads).toHaveCount(6);
    const preloadUrls = await preloads.evaluateAll(links => links.map(link => link.href).sort());
    if (path === '/omscs/') {
      const previewUrls = await page.locator('[data-animation]').evaluateAll(
        images => images.map(image => new URL(image.dataset.animation, location.href).href).sort(),
      );
      expect(preloadUrls).toEqual(previewUrls);
    }
    await expect.poll(() => page.evaluate(() => {
      const gifs = performance.getEntriesByType('resource').map(entry => entry.name)
        .filter(url => new URL(url).pathname.endsWith('-replay.gif'));
      return new Set(gifs).size;
    })).toBe(6);
  }
});

test('arrow navigation shows stills until a thumbnail is activated', async ({ page }) => {
  await page.goto('/omscs/');
  const gallery = page.locator('.course-gallery');
  const activeImage = gallery.getByRole('tabpanel').getByRole('img');
  await expect(activeImage).toHaveAttribute('src', /hop-scotch-replay\.gif\?/);
  await expect(activeImage).toHaveAttribute('loading', 'eager');
  await gallery.getByRole('tab', { name: 'Hop Scotch', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(gallery.getByRole('tab', { selected: true })).toBeFocused();
  await expect(gallery.getByRole('tabpanel')).toHaveAccessibleName('Solar System');
  await expect(activeImage).toHaveAttribute('src', /solar-system\.webp/);
  await page.keyboard.press('Enter');
  await expect(activeImage).toHaveAttribute('src', /solar-system-replay\.gif\?/);
  await page.keyboard.press('End');
  await expect(gallery.getByRole('tabpanel')).toHaveAccessibleName('Indiana Drones SLAM');
  await expect(gallery.locator('#solar-system img')).toHaveAttribute('src', /solar-system\.webp/);
  await expect(activeImage).toHaveAttribute('src', /indiana-drones-slam\.webp/);
  await page.keyboard.press('Space');
  await expect(activeImage).toHaveAttribute('src', /indiana-drones-slam-replay\.gif\?/);
  await page.keyboard.press('Home');
  await expect(activeImage).toHaveAttribute('src', /hop-scotch\.webp$/);
});

test('reduced motion loads a still and allows the viewer to start and stop animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/omscs/#solar-system');
  const panel = page.getByRole('tabpanel');
  await expect(panel).toHaveAccessibleName('Solar System');
  await expect(page.locator('link[rel="preload"][href*="-replay.gif"]')).toHaveCount(0);
  const image = panel.getByRole('img');
  await expect(image).toHaveAttribute('src', /solar-system\.webp/);
  await panel.getByRole('button', { name: 'Play animation' }).click();
  await expect(image).toHaveAttribute('src', /solar-system-replay\.gif\?/);
  await panel.getByRole('button', { name: 'Show still' }).click();
  await expect(image).toHaveAttribute('src', /solar-system\.webp/);
});

test('each gallery project has a shareable link that opens its demo', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/omscs/?preview=links`);
  const gallery = page.locator('.course-gallery');
  const tabs = gallery.getByRole('tab');
  const projectTitles = [
    'Hop Scotch (Kalman Filter)',
    'Solar System (Particle Filter)',
    'Warehouse Path Search (A-star)',
    'Warehouse Path Smoothing (Gradient Descent)',
    'Drone PID Control',
    'Warehouse Policy Search (Stochastic Motion and Bellman Value Iteration)',
    'Indiana Drones (Online Graph SLAM with Landmarks)',
  ];
  await expect(tabs).toHaveText([
    'Hop Scotch', 'Solar System', 'Path Search', 'Path Smoothing', 'Drone PID', 'Warehouse Policy', 'Indiana Drones',
  ]);
  for (const [index, tab] of (await tabs.all()).entries()) {
    const href = await tab.getAttribute('href');
    await tab.click();
    const heading = gallery.getByRole('tabpanel').locator('.section-heading-line');
    const link = heading.getByRole('heading').getByRole('link');
    await expect(link).toHaveText(projectTitles[index]);
    await expect(link).toHaveAttribute('href', href);
    await heading.getByRole('button', { name: /^Copy link to / }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL(`/omscs/${href}`, page.url()).href);
    await expect(heading.getByRole('status')).toHaveText('Link copied');
  }

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  await page.goto(copied);
  await expect(tabs.filter({ hasText: 'Indiana Drones' })).toHaveAttribute('aria-selected', 'true');
  await page.evaluate(() => { location.hash = 'path-smoothing'; });
  await expect(tabs.filter({ hasText: 'Path Smoothing' })).toHaveAttribute('aria-selected', 'true');
  await expect(gallery.getByRole('tabpanel')).toHaveAccessibleName('Warehouse Path Smoothing');
});

test('GIFs load, MP4s download, and the smoothing image opens under a repository path', async ({ page }) => {
  await page.context().route('**/portfolio-preview/**', route => {
    const url = new URL(route.request().url());
    url.pathname = url.pathname.replace('/portfolio-preview/', '/');
    return route.continue({ url: url.href });
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/portfolio-preview/');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: degreeTitle }).click();
  await expect(page).toHaveURL(/\/portfolio-preview\/omscs\/$/);

  const gallery = page.locator('#cs-7638 .course-gallery');
  const thumbnails = gallery.getByRole('tablist').locator('img');
  await expect(thumbnails).toHaveCount(7);
  for (const thumbnail of await thumbnails.all()) {
    expect(await thumbnail.evaluate(async image => {
      await image.decode();
      return image.naturalWidth;
    })).toBe(224);
  }
  const previews = gallery.locator('img[data-animation]');
  await expect(previews).toHaveCount(6);
  for (const preview of await previews.all()) {
    const panel = preview.locator('..');
    const panelId = await panel.getAttribute('id');
    const tab = gallery.locator(`.gallery-thumb[href="#${panelId}"]`);
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(preview).toBeVisible();
    const media = await preview.evaluate(async image => {
      await image.decode();
      return { source: image.currentSrc, width: image.naturalWidth, height: image.naturalHeight };
    });
    expect(media.source).toContain('/portfolio-preview/assets/cs7638/');
    expect(new URL(media.source).pathname).toMatch(/-replay\.gif$/);
    expect(media.width).toBeGreaterThanOrEqual(800);
    expect(media.width / media.height).toBeCloseTo(1.44);

    const replay = panel.getByRole('link', { name: /^Download MP4/ });
    await expect(replay).toHaveAttribute('download', '');
    const downloadUrl = new URL(await replay.getAttribute('href'), page.url());
    expect(downloadUrl.pathname).toBe(new URL(media.source).pathname.replace('.gif', '.mp4'));
  }

  await gallery.getByRole('tab', { name: 'Warehouse Path Smoothing', exact: true }).click();
  await expect(gallery.getByRole('tabpanel')).toHaveAccessibleName('Warehouse Path Smoothing');
  await expect(previews.last()).toHaveAttribute('src', /indiana-drones-slam\.webp/);
  const smoothing = gallery.getByRole('link', { name: /^View full-size image for Warehouse Path Smoothing/ });
  await expect(smoothing).toHaveAttribute('target', '_blank');
  const image = gallery.getByRole('tabpanel').getByRole('img');
  expect(await image.evaluate(async element => {
    await element.decode();
    return [element.naturalWidth, element.naturalHeight];
  })).toEqual([1440, 1000]);
  expect(await smoothing.getAttribute('href')).toBe(await image.getAttribute('src'));
  const [fullSize] = await Promise.all([page.waitForEvent('popup'), smoothing.click()]);
  await expect(fullSize).toHaveURL(/\/portfolio-preview\/assets\/cs7638\/warehouse-path-smoothing\.webp$/);
  await expect(fullSize.locator('img')).toHaveJSProperty('naturalWidth', 1440);

  // Chrome's download requests bypass the route that emulates the repository path.
  await page.goto('/omscs/');
  for (const preview of await previews.all()) {
    const panel = preview.locator('..');
    const panelId = await panel.getAttribute('id');
    await gallery.locator(`.gallery-thumb[href="#${panelId}"]`).click();
    const replay = panel.getByRole('link', { name: /^Download MP4/ });
    const [download] = await Promise.all([page.waitForEvent('download'), replay.click()]);
    const animationUrl = new URL(await preview.getAttribute('data-animation'), page.url());
    const expectedFilename = animationUrl.pathname.split('/').at(-1).replace('.gif', '.mp4');
    expect(download.suggestedFilename()).toBe(expectedFilename);
    expect(await download.failure()).toBeNull();
  }
  expect(errors).toEqual([]);
});
