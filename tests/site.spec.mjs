import { test, expect } from '@playwright/test';

const FEED = 'https://api.rss2json.com/**';
const FORM = 'https://formspree.io/**';

test.beforeEach(async ({ context }) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.request().isNavigationRequest() ? route.fulfill({ body: '' }) : route.abort());
});

test('renders without script errors or horizontal overflow', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/index.html');
    await expect(page.locator('#contributions-stat')).toHaveText(/^\d+ contributions shipped across \d+ open-source projects$/);
    await expect(page.locator('#posts a')).toHaveText('Read the posts on Substack');
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    for (const width of [320, 390, 699, 700, 999, 1000, 1100, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${width}px`).toBe(0);
    }
    expect(errors).toEqual([]);
});

test('every section renders its data', async ({ page }) => {
    await page.goto('/index.html');
    for (const selector of ['#services-list details', '#products .keep .item', '#products .group .item', '#contributions-list details', '#highlights dt', '#team article']) {
        await expect(page.locator(selector), selector).not.toHaveCount(0);
    }
    expect(await page.locator('body').innerText()).not.toMatch(/undefined|\[object/);
});

test('services and contribution categories expand and collapse', async ({ page }) => {
    await page.goto('/index.html');
    for (const [list, title, content] of [['#services-list', 'Security Auditing', '.more'], ['#contributions-list', 'Lightning', 'li']]) {
        const details = page.locator(`${list} details`, { has: page.getByRole('heading', { name: title, exact: true }) });
        const body = details.locator(content).first();
        await expect(body).toBeHidden();
        await details.locator('summary').click();
        await expect(body).toBeVisible();
        await details.locator('summary').click();
        await expect(body).toBeHidden();
    }
});

test('signer needs two of three keys', async ({ page }) => {
    await page.goto('/index.html');
    const output = page.locator('#signer output');
    await page.getByRole('button', { name: 'Phone' }).click();
    await expect(output).toContainText('Turn one more');
    await page.getByRole('button', { name: 'Hardware' }).click();
    await expect(output).toContainText('Signed');
    await expect(page.locator('.key.turned')).toHaveCount(2);
    await page.getByRole('button', { name: 'Phone' }).click();
    await expect(output).toContainText('Turn one more');
});

test('external links are https and open safely', async ({ page }) => {
    await page.goto('/index.html');
    const bad = await page.evaluate(() => [...document.querySelectorAll('#products a, #contributions-list a, a[target="_blank"]')]
        .filter(a => !a.href.startsWith('https://') || (a.target === '_blank' && !/noopener/.test(a.rel)))
        .map(a => a.outerHTML.slice(0, 120)));
    expect(bad).toEqual([]);
});

test('in-page links point at real sections', async ({ page }) => {
    await page.goto('/index.html');
    expect(await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.querySelector(a.hash)).map(a => a.hash))).toEqual([]);
});

test('blog posts render as text with trusted links only', async ({ page }) => {
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [
        { title: 'One <img src=x onerror=alert(1)>', link: 'https://privkey.substack.com/p/one', pubDate: '2026-11-10 12:00:00', description: '<p>Keys &amp; coins</p>' },
        { title: 'Two', link: 'javascript:alert(1)', pubDate: '2026-11-09 12:00:00', description: 'x' },
        { title: 'Three', link: 'https://privkey.substack.com.evil.example/p', pubDate: '2026-11-08 12:00:00', description: 'x' },
        { title: 'Four', link: 'https://other.substack.com/p/x', pubDate: '2026-11-07 12:00:00', description: 'x' }
    ] } }));
    await page.goto('/index.html');
    const posts = page.locator('#posts .post');
    await expect(posts).toHaveCount(4);
    await expect(posts.first()).toContainText('One <img src=x onerror=alert(1)>');
    await expect(posts.first()).toContainText('Keys & coins');
    await expect(posts.locator('img')).toHaveCount(0);
    expect(await posts.evaluateAll(a => a.map(p => p.href))).toEqual(['https://privkey.substack.com/p/one', 'https://privkey.substack.com/', 'https://privkey.substack.com/', 'https://privkey.substack.com/']);
});

test('contact form validates, then sends', async ({ page }) => {
    const sent = [];
    await page.route(FORM, route => { sent.push(route.request().postData()); return route.fulfill({ json: { ok: true }, headers: { 'Access-Control-Allow-Origin': '*' } }); });
    await page.goto('/index.html');
    const send = page.getByRole('button', { name: 'Send message' });
    await page.getByLabel('Name').fill('   ');
    await send.click();
    expect(sent).toHaveLength(0);
    await page.getByLabel('Name').fill(' A ');
    await page.getByLabel('Email').fill('satoshi@example.com');
    await page.getByLabel('What do you need?').fill('  short  ');
    await send.click();
    await page.getByLabel('Name').fill('Satoshi');
    await send.click();
    expect(sent).toHaveLength(0);
    await page.getByLabel('Name').fill('Satoshi');
    await page.getByLabel('Email').fill('satoshi@example.com');
    await page.getByLabel('What do you need?').fill('A review of our custody setup.');
    await send.click();
    await expect(page.locator('#contact-form output')).toHaveText('Thank you! Your message has been sent.');
    expect(sent).toHaveLength(1);
    for (const part of ['name="name"', 'Satoshi', 'name="Referral"', 'GitHub', 'custody setup']) expect(sent[0]).toContain(part);
});

test('contact form reports a rate limit and stays locked', async ({ page }) => {
    await page.route(FORM, route => route.fulfill({ status: 429, json: {}, headers: { 'Access-Control-Allow-Origin': '*' } }));
    await page.goto('/index.html');
    await page.getByLabel('Name').fill('Satoshi');
    await page.getByLabel('Email').fill('satoshi@example.com');
    await page.getByLabel('What do you need?').fill('A review of our custody setup.');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.locator('#contact-form output')).toContainText('Please wait 60 seconds');
    await expect(page.locator('#contact-form button')).toBeDisabled();
});

test('menu opens, scrolls on a short screen, and closes after a link', async ({ page }) => {
    test.skip(page.viewportSize().width >= 1000, 'small screens only');
    await page.setViewportSize({ width: page.viewportSize().width, height: 420 });
    await page.goto('/index.html');
    const nav = page.locator('#nav');
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(nav).toBeVisible();
    await page.mouse.move(100, 300);
    await page.mouse.wheel(0, 2000);
    await expect(nav.locator('.button')).toBeInViewport({ ratio: 1 });
    await nav.getByRole('link', { name: 'Contact' }).click();
    await expect(nav).toBeHidden();
    await expect(page.locator('#contact h2')).toBeInViewport();
});

test('desktop header fits on one line', async ({ page }) => {
    test.skip(page.viewportSize().width < 1000, 'desktop only');
    for (const width of [1000, 1024, 1200]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/index.html');
        const heights = await page.locator('#nav a').evaluateAll(a => a.map(l => l.getBoundingClientRect().height));
        expect(Math.max(...heights)).toBeLessThan(48);
        const [logo, first] = [await page.locator('.bar img').boundingBox(), await page.locator('#nav a').first().boundingBox()];
        expect(first.x).toBeGreaterThan(logo.x + logo.width);
    }
});

test('skyline scene runs, and stays still for reduced motion', async ({ page }) => {
    const frames = () => page.evaluate(() => new Promise(done => {
        const draw = WebGLRenderingContext.prototype.drawArrays;
        let count = 0;
        WebGLRenderingContext.prototype.drawArrays = function (...args) { count++; return draw.apply(this, args); };
        setTimeout(() => { WebGLRenderingContext.prototype.drawArrays = draw; done(count); }, 400);
    }));
    await page.goto('/index.html');
    await expect(page.locator('.city')).toHaveClass(/live/);
    expect(await frames()).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.locator('.city')).toHaveClass(/live/);
    await expect.poll(frames).toBe(0);
});

test('skyline falls back to the photo when the WebGL context is lost', async ({ page }) => {
    await page.goto('/index.html');
    const city = page.locator('.city');
    await expect(city).toHaveClass(/live/);
    await city.evaluate(c => c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
    await expect(city).not.toHaveClass(/live/);
    await page.waitForTimeout(300);
    await expect(city).not.toHaveClass(/live/);
});

test('menu closes when the screen grows to desktop width', async ({ page }) => {
    test.skip(page.viewportSize().width >= 1000, 'small screens only');
    await page.goto('/index.html');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.setViewportSize({ width: 1100, height: 800 });
    await expect.poll(() => page.locator('#nav').evaluate(n => n.matches(':popover-open'))).toBe(false);
    await expect(page.locator('#nav')).toBeVisible();
});
