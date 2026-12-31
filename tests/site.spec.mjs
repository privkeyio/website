import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SECTIONS, emptySections, fillSections } from '../scripts/sections.mjs';

const FEED = 'https://api.rss2json.com/**';
const FORM = 'https://formspree.io/**';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Retry-After' };

async function fillForm(page, name = 'Satoshi') {
    await page.getByLabel('Name').fill(name);
    await page.getByLabel('Email').fill('satoshi@example.com');
    await page.getByLabel('What do you need?').fill('A review of our custody setup.');
}

// Without the saved copy, a section only has content if the script rendered it.
const serveEmptied = page => page.route('**/index.html', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: emptySections(await response.text()).replace('; upgrade-insecure-requests', '') });
});

test.beforeEach(async ({ context, browserName }) => {
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.request().isNavigationRequest() ? route.fulfill({ body: '' }) : route.abort());
    // WebKit upgrades even local requests to HTTPS, which the plain HTTP test server cannot answer.
    if (browserName === 'webkit') await context.route(/\/(index|404)\.html$/, async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()).replace('; upgrade-insecure-requests', '') });
    });
});

// The hero falls back to the photo without saying why, so a failed test prints what WebGL reported.
test.beforeEach(({ page }) => page.addInitScript(() => {
    window.webgl = [];
    const note = text => window.webgl.push(`${Math.round(performance.now())}ms ${text}`);
    for (const type of ['webglcontextlost', 'webglcontextcreationerror']) document.addEventListener(type, e => note(`${type} ${e.statusMessage}`), true);
    const { getError, getProgramParameter } = WebGLRenderingContext.prototype;
    WebGLRenderingContext.prototype.getError = function () { const code = getError.call(this); note(`getError ${code}`); return code; };
    WebGLRenderingContext.prototype.getProgramParameter = function (...args) { const value = getProgramParameter.apply(this, args); note(`linked ${value}`); return value; };
}));
test.afterEach(async ({ page }, info) => {
    if (info.status !== info.expectedStatus) console.log(info.title, await page.evaluate(() => [document.querySelector('.city')?.className, ...window.webgl]).catch(String));
});

test('renders without script errors or horizontal overflow', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('/index.html');
    await expect(page.locator('#contributions-stat')).toHaveText(/^\d+ contributions shipped across \d+ open-source projects$/);
    await expect(page.locator('#posts a')).toHaveText('Read the posts on our blog');
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    for (const width of [320, 390, 699, 700, 999, 1000, 1100, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${width}px`).toBe(0);
    }
    expect(errors).toEqual([]);
});

test('hero does not move when the web font arrives', async ({ page, browserName }) => {
    let release;
    const held = new Promise(done => { release = done; });
    await page.route('**/*.woff2', async route => { await held; await route.continue(); });
    const tops = () => page.evaluate(() => ['.hero h1', '.hero .actions', '.signer'].map(s => document.querySelector(s).getBoundingClientRect().top));
    const loaded = () => page.evaluate(() => [...document.fonts].some(f => f.family.includes('Instrument Sans') && f.status === 'loaded'));
    await page.goto('/index.html', { waitUntil: 'commit' });
    await expect(page.locator('.hero .button').first()).toHaveCSS('border-radius', '999px');
    const before = await tops();
    expect(await loaded()).toBe(false);
    release();
    await expect.poll(loaded).toBe(true);
    const after = await tops();
    after.forEach((top, i) => expect(Math.abs(top - before[i])).toBeLessThan(3));
    for (const [weight, selector] of [[400, '#services p'], [500, 'h1'], [600, '.hero .button']]) {
        // WebKit on Linux cannot find a bold system font by name, so it uses the next font in the list.
        if (weight === 600 && browserName === 'webkit') continue;
        const ratio = await page.evaluate(async ([weight, selector]) => {
            const text = [...document.querySelectorAll(selector)].map(e => e.textContent.trim().replace(/\s+/g, ' ')).join(' ');
            const context = document.createElement('canvas').getContext('2d');
            const width = async family => {
                const font = `${weight} 100px "${family}"`;
                if (!(await document.fonts.load(font)).length) return NaN;
                context.font = font;
                return context.measureText(text).width;
            };
            return await width('Instrument Fallback') / await width('Instrument Sans');
        }, [weight, selector]);
        expect(Math.abs(ratio - 1), `weight ${weight} width`).toBeLessThan(.03);
    }
});

test('missing pages get a page that leads back to the site', async ({ page }) => {
    // GitHub Pages serves this file at the missing address, so every path in it has to start at the root.
    await page.goto('/404.html');
    const version = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').match(/site\.css\?v=\d+/)[0];
    for (const file of ['404.html', 'privacy/index.html']) expect(version(file)).toBe(version('index.html'));
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.locator('main .button').first()).toHaveCSS('border-radius', '999px');
    expect(await page.evaluate(() => [...document.querySelectorAll('[href], [src]')].map(e => e.getAttribute('href') ?? e.getAttribute('src')).filter(u => !/^(\/|https:|#main$)/.test(u)))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('every section renders its data', async ({ page }) => {
    await serveEmptied(page);
    await page.goto('/index.html');
    for (const selector of ['#services-list details', '#products .keep .item', '#products .group .item', '#contributions-list details', '#highlights dt', '#team article']) {
        await expect(page.locator(selector), selector).not.toHaveCount(0);
    }
    expect(await page.locator('body').innerText()).not.toMatch(/undefined|\[object/);
});

test('index.html holds the same content that the script renders', async ({ page }) => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    await serveEmptied(page);
    await page.goto('/index.html');
    const contents = await page.evaluate(ids => ids.map(id => document.getElementById(id).innerHTML), SECTIONS);
    expect(fillSections(html, contents) === html, 'index.html is out of date, run npm run prerender').toBe(true);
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

test('spacing and borders come from the design system', () => {
    const css = readFileSync(new URL('../assets/css/site.css', import.meta.url), 'utf8');
    const values = pattern => [...css.matchAll(pattern)].map(m => m[1].trim());
    expect(values(/[ {](?:margin|padding|gap|row-gap|column-gap)[a-z-]*: ([^;}]+)/g).filter(v => /\d(px|rem|em)\b/.test(v) && !v.includes('--tap'))).toEqual([]);
    expect(values(/border-color: ([^;}]+)/g).filter(v => !/^var\(--(field|mint|error)\)$/.test(v))).toEqual([]);
    expect(values(/border[a-z-]*: 1px solid ([^;}]+)/g).filter(v => !/^(transparent|var\(--(rule|edge|field)\))$/.test(v))).toEqual([]);
});

test('standalone links and controls are easy to tap', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#posts a')).toBeVisible();
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    const small = await page.evaluate(() => [...document.querySelectorAll('a, button, summary, input, select, textarea')]
        .filter(e => e.checkVisibility() && !e.closest('p:not(.loading), .trap') && !e.matches('.skip') && e.getBoundingClientRect().height < 43.9)
        .map(e => `${e.textContent.trim()} ${e.getBoundingClientRect().height}`));
    expect(small).toEqual([]);
    const covered = await page.evaluate(() => {
        document.documentElement.style.scrollBehavior = 'auto';
        return [...document.querySelectorAll('main a, main button, footer a')].filter(e => e.checkVisibility() && !e.closest('p')).filter(e => {
            e.scrollIntoView({ block: 'center' });
            const box = e.getBoundingClientRect();
            return [.15, .5, .85].some(at => !e.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height * at)));
        }).map(e => e.textContent.trim());
    });
    expect(covered, 'something sits on top of these').toEqual([]);
});

test('open and close icons survive high contrast mode', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'WebKit has no forced colors');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/index.html');
    const [icon, text] = await page.locator('summary').first().evaluate(e => [getComputedStyle(e, '::before').backgroundColor, getComputedStyle(document.body).color]);
    expect(icon).toBe(text);
    await expect(page.locator('select')).toHaveCSS('background-image', 'none');
});

test('rows that are links show an arrow', async ({ page }) => {
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [{ title: 'One', link: 'https://blog.privkey.io/one/', pubDate: '2026-11-10 12:00:00', description: 'x' }] } }));
    await page.goto('/index.html');
    await expect(page.locator('#posts .post')).toHaveCount(1);
    const marks = await page.evaluate(() => [...document.querySelectorAll('.item b, .post h3')].map(e => getComputedStyle(e, '::after').backgroundImage));
    expect(marks.length).toBeGreaterThan(1);
    for (const mark of marks) expect(mark).toContain('arrow.svg');
    for (const name of ['arrow', 'chevron']) expect((await page.request.get(`/assets/images/${name}.svg`)).ok()).toBe(true);
});

test('in-page links point at real sections', async ({ page }) => {
    await page.goto('/index.html');
    expect(await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.querySelector(a.hash)).map(a => a.hash))).toEqual([]);
});

test('privacy policy is linked, finished, and covers the outside services the site uses', async ({ page, browserName }) => {
    const contacted = new Set();
    page.on('request', r => { const { hostname } = new URL(r.url()); if (hostname !== '127.0.0.1') contacted.add(hostname); });
    await page.goto('/index.html');
    await expect(page.locator('#posts a')).toHaveText('Read the posts on our blog');
    await expect(page.locator('footer a[href="/privacy/"], #contact-form a[href="/privacy/"]')).toHaveCount(2);
    expect([...contacted], 'update the privacy policy when this changes').toEqual(['api.rss2json.com']);
    const allowed = await page.evaluate(() => [document.querySelector('meta[http-equiv]').content, document.querySelector('#contact-form').action]);
    const csp = "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'self' https://formspree.io https://api.rss2json.com; base-uri 'self'; form-action 'self' https://formspree.io; frame-ancestors 'none'" + (browserName === 'webkit' ? '' : '; upgrade-insecure-requests');
    expect(allowed, 'update the privacy policy when this changes').toEqual([csp, expect.stringMatching(/^https:\/\/formspree\.io\//)]);
    contacted.clear();
    await page.goto('/privacy/index.html');
    const policy = page.locator('.legal');
    for (const name of ['rss2json', 'Formspree', 'Setmore', 'Mailgun', 'GitHub Pages']) await expect(policy).toContainText(name);
    for (const width of [320, 390, 1000]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${width}px`).toBe(0);
    }
    expect([...contacted]).toEqual([]);
    await expect(page.locator('.wide').first()).toHaveCSS('overflow-x', 'auto');
    await expect(policy, 'fill in the effective date before publishing').toContainText(/Effective [A-Z][a-z]+ \d{1,2}, \d{4}/);
    await expect(policy).not.toContainText(/\[|DRAFT/);
});

test('pages set no cookies and store nothing in the browser', async ({ page }) => {
    for (const path of ['/index.html', '/privacy/index.html', '/404.html']) {
        await page.goto(path);
        if (path === '/index.html') await expect(page.locator('#posts a')).toHaveText('Read the posts on our blog');
        expect(await page.evaluate(() => [document.cookie, localStorage.length, sessionStorage.length]), `${path}: update the privacy policy when this changes`).toEqual(['', 0, 0]);
    }
});

test('blog section reads the PrivKey feed and links to its signup', async ({ page }) => {
    const feed = page.waitForRequest(FEED);
    await page.goto('/index.html');
    expect(new URL((await feed).url()).searchParams.get('rss_url')).toBe('https://blog.privkey.io/rss/');
    await expect(page.locator('.blog-cta')).toHaveAttribute('href', 'https://blog.privkey.io/#/portal/signup');
});

test('blog posts render as text with trusted links only', async ({ page }) => {
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [
        { title: 'One <img src=x onerror=alert(1)>', link: 'https://blog.privkey.io/one/', pubDate: '2026-11-10 12:00:00', description: '<p>Keys &amp; coins</p>' },
        { title: 'Two', link: 'javascript:alert(1)', pubDate: '2026-11-09 12:00:00', description: 'x' },
        { title: 'Three', link: 'https://blog.privkey.io.evil.example/p', pubDate: '2026-11-08 12:00:00', description: 'x' },
        { title: 'Four', link: 'https://docs.privkey.io/one/', pubDate: '2026-11-07 12:00:00', description: 'x' },
        { title: 'Five', link: 'http://blog.privkey.io/one/', pubDate: '2026-11-06 12:00:00', description: 'x' },
        { title: 'Six', link: 'https://blog.privkey.io:8443/one/', pubDate: '2026-11-05 12:00:00', description: 'x' }
    ] } }));
    await page.goto('/index.html');
    const posts = page.locator('#posts .post');
    await expect(posts).toHaveCount(6);
    await expect(posts.first()).toContainText('One <img src=x onerror=alert(1)>');
    await expect(posts.first()).toContainText('Keys & coins');
    await expect(posts.locator('img')).toHaveCount(0);
    expect(await posts.evaluateAll(a => a.map(p => p.href))).toEqual(['https://blog.privkey.io/one/', ...Array(5).fill('https://blog.privkey.io/')]);
});

test('malformed posts are skipped or trimmed, not shown broken', async ({ page }) => {
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [
        null,
        { title: null, description: 'x' },
        { title: {}, description: 'x' },
        { title: 'Bare', link: 'https://blog.privkey.io/café/', pubDate: 'nope', description: null },
        { title: 'Long title '.repeat(50), link: 'https://blog.privkey.io/a"b', description: `<p>a${'😀'.repeat(200)}</p>` },
        { title: 'Styled', link: 'https://blog.privkey.io@evil.example/', pubDate: '2026-11-07 12:00:00', description: '<p>Hi</p><style>.leak{}</style><script>leak()</script>' }
    ] } }));
    await page.goto('/index.html');
    const posts = page.locator('#posts .post');
    await expect(posts).toHaveCount(3);
    expect(await page.locator('#posts').innerText()).not.toMatch(/undefined|null|\[object|Invalid|leak/);
    expect((await posts.nth(1).locator('h3').innerText()).length).toBeLessThanOrEqual(123);
    await expect(posts.nth(1).locator('p')).toContainText('😀...');
    expect(await posts.evaluateAll(a => a.map(p => p.href))).toEqual(['https://blog.privkey.io/caf%C3%A9/', 'https://blog.privkey.io/', 'https://blog.privkey.io/']);
});

test('post links only open a single post page', async ({ page }) => {
    const home = 'https://blog.privkey.io/';
    await page.goto('/index.html');
    const check = paths => page.evaluate(urls => urls.map(safePostUrl), paths.map(p => home + p));
    const good = ['one/', 'two-words_2/', 'café/', 'caf%C3%A9/', 'ghost-stories/', 'members-only/', 'rss-explained/'];
    expect(await check(good)).toEqual(good.map(p => home + p));
    const bad = ['ghost/', 'GHOST/', '%67host/', 'members/', 'rss/', 'members/?token=x', 'ghost/#/signin', 'one', 'one/two/', 'one/?a=b', 'one/#x', '../ghost/', './ghost/', '%2e%2e/', '/evil.example/', 'one/\n'];
    expect(await check(bad)).toEqual(bad.map(() => home));
    // U+017F matches "s" when case is ignored, but the link would open on our own site.
    expect(await page.evaluate(() => safePostUrl('http\u017f://blog.privkey.io/one/'))).toBe(home);
});

test('a post with odd field types or a huge title does not hide the others', async ({ page }) => {
    const odd = { toString: 1, valueOf: 1 };
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [
        { title: 'Odd', link: odd, pubDate: odd, description: odd },
        { title: 'Array', link: ['https://blog.privkey.io/one/'], pubDate: ['2026-11-10 12:00:00'], description: 'x' },
        { title: 'x'.repeat(5000), link: 'https://blog.privkey.io/big/', pubDate: '2026-11-10 12:00:00', description: 'x' },
        { title: 'Good', link: 'https://blog.privkey.io/good/', pubDate: '2026-11-09 12:00:00', description: 'x' }
    ] } }));
    await page.goto('/index.html');
    const posts = page.locator('#posts .post');
    await expect(posts).toHaveCount(4);
    expect(await posts.evaluateAll(a => a.map(p => p.href))).toEqual(['https://blog.privkey.io/', 'https://blog.privkey.io/', 'https://blog.privkey.io/big/', 'https://blog.privkey.io/good/']);
    expect(await posts.locator('time').allTextContents()).toEqual(['', '', 'Nov 10, 2026', 'Nov 9, 2026']);
    await expect(posts.nth(2).locator('h3')).toHaveText('x'.repeat(120) + '...');
    expect(await page.evaluate(() => clip('x'.repeat(2 ** 28)))).toBe('x'.repeat(120) + '...');
    expect(await page.evaluate(() => safePostUrl(`https://blog.privkey.io/${'a'.repeat(2e7)}/`))).toBe('https://blog.privkey.io/');
});

test('long unbroken words in a post do not widen the page', async ({ page }) => {
    await page.route(FEED, route => route.fulfill({ json: { status: 'ok', items: [{ title: 'x'.repeat(110), link: '', pubDate: '', description: `https://example.com/${'y'.repeat(90)}` }] } }));
    await page.goto('/index.html');
    await expect(page.locator('#posts .post')).toHaveCount(1);
    for (const width of [320, 390, 1000]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `at ${width}px`).toBe(0);
    }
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
    let retry = {};
    await page.route(FORM, route => route.fulfill({ status: 429, json: {}, headers: { ...CORS, ...retry } }));
    await page.clock.install();
    await page.goto('/index.html');
    await fillForm(page);
    const button = page.locator('#contact-form button'), output = page.locator('#contact-form output');
    await button.click();
    await expect(output).toContainText('Please wait 60 seconds');
    await expect(button).toBeDisabled();
    await expect(button).toHaveText('Send message');
    await page.clock.fastForward(30000);
    await expect(button).toBeDisabled();
    await page.clock.fastForward(30000);
    await expect(button).toBeEnabled();
    retry = { 'Retry-After': '999999' };
    await button.click();
    await expect(output).toContainText('Please wait 3600 seconds');
});

test('contact form keeps the message after a failed send', async ({ page }) => {
    let reply;
    await page.route(FORM, route => reply(route));
    await page.goto('/index.html');
    await fillForm(page);
    const button = page.locator('#contact-form button'), output = page.locator('#contact-form output');
    const fail = route => route.fulfill({ status: 500, json: {}, headers: CORS });
    for (reply of [route => route.abort(), fail, fail, fail]) {
        await button.click();
        await expect(output).toHaveText('Sorry, there was an error. Please try again.');
        await expect(button).toBeEnabled();
        await expect(page.getByLabel('What do you need?')).toHaveValue('A review of our custody setup.');
    }
    reply = route => route.fulfill({ json: { ok: true }, headers: CORS });
    await button.click();
    await expect(output).toHaveText('Thank you! Your message has been sent.');
});

test('contact form does not claim failure when the reply times out', async ({ page }) => {
    await page.clock.install();
    await page.route(FORM, () => {});
    await page.goto('/index.html');
    await fillForm(page);
    await page.locator('#contact-form button').click();
    await expect(page.locator('#contact-form button')).toHaveText('Sending...');
    await page.clock.fastForward(20000);
    await expect(page.locator('#contact-form output')).toContainText('may have been sent');
    await expect(page.locator('#contact-form button')).toBeEnabled();
    await expect(page.getByLabel('Name')).toHaveValue('Satoshi');
});

test('contact form sends text unaltered and locks it while sending', async ({ page }) => {
    let release, body;
    const held = new Promise(done => { release = done; });
    await page.route(FORM, async route => {
        body = route.request().postData();
        await held;
        await route.fulfill({ json: { ok: true }, headers: CORS });
    });
    await page.goto('/index.html');
    await fillForm(page, 'A & B <c>');
    await page.locator('#contact-form button').click();
    await expect(page.locator('#contact-form button')).toHaveText('Sending...');
    await expect(page.getByLabel('What do you need?')).not.toBeEditable();
    release();
    await expect(page.locator('#contact-form output')).toHaveText('Thank you! Your message has been sent.');
    await expect(page.getByLabel('What do you need?')).toBeEditable();
    expect(body).toContain('A & B <c>');
});

test('contact form ignores bots and limits sends per minute', async ({ page }) => {
    let requests = 0;
    await page.route(FORM, route => { requests++; return route.fulfill({ json: { ok: true }, headers: CORS }); });
    await page.goto('/index.html');
    const button = page.locator('#contact-form button'), output = page.locator('#contact-form output');
    const trap = value => page.locator('[name=_gotcha]').evaluate((f, v) => { f.value = v; }, value);
    await fillForm(page);
    await trap('bot');
    await button.click();
    await page.waitForTimeout(300);
    await expect(output).toBeEmpty();
    expect(requests).toBe(0);
    await trap('');
    for (let i = 1; i <= 3; i++) {
        await fillForm(page);
        await button.click();
        await expect(output).toHaveText('Thank you! Your message has been sent.');
        expect(requests).toBe(i);
    }
    await fillForm(page);
    await button.click();
    await expect(output).toHaveText('Too many requests. Please wait a moment.');
    expect(requests).toBe(3);
});

test('menu opens, scrolls on a short screen, and closes after a link', async ({ page, browserName, isMobile }) => {
    test.skip(page.viewportSize().width >= 1000, 'small screens only');
    await page.setViewportSize({ width: page.viewportSize().width, height: 420 });
    await page.goto('/index.html');
    const nav = page.locator('#nav');
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(nav).toBeVisible();
    await page.mouse.move(100, 300);
    // Playwright cannot turn the wheel in mobile WebKit.
    if (browserName === 'webkit' && isMobile) await nav.evaluate(n => n.scrollBy(0, 2000));
    else await page.mouse.wheel(0, 2000);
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

test('skyline stops drawing when scrolled out of view', async ({ page }) => {
    await page.addInitScript(() => {
        window.drawn = 0;
        const draw = WebGLRenderingContext.prototype.drawArrays;
        WebGLRenderingContext.prototype.drawArrays = function (...args) { window.drawn++; return draw.apply(this, args); };
    });
    await page.goto('/index.html');
    await expect.poll(() => page.evaluate(() => window.drawn)).toBeGreaterThan(1);
    await page.evaluate(() => document.querySelector('footer').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(400);
    const stopped = await page.evaluate(() => window.drawn);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.drawn)).toBe(stopped);
});

test('hero keeps the photo and hides the pause button without WebGL', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.goto('/index.html');
    await expect(page.locator('#contributions-stat')).toContainText('shipped');
    await expect(page.locator('.city')).not.toHaveClass(/live/);
    await expect(page.locator('.pause')).toBeHidden();
    expect(errors).toEqual([]);
});

test('keyboard focus stays visible on a turned key', async ({ page }) => {
    await page.goto('/index.html');
    const phone = page.getByRole('button', { name: 'Phone' });
    await phone.focus();
    await page.keyboard.press('Space');
    await expect(phone).toHaveAttribute('aria-pressed', 'true');
    await expect(phone).toHaveCSS('outline-style', 'solid');
    await expect(phone).toHaveCSS('outline-color', 'rgb(1, 8, 6)');
});

test('pause button freezes the hero, and play resumes where it stopped', async ({ page }) => {
    await page.addInitScript(() => {
        window.clock = [];
        const at = WebGLRenderingContext.prototype.getUniformLocation, set = WebGLRenderingContext.prototype.uniform1f;
        let time;
        WebGLRenderingContext.prototype.getUniformLocation = function (program, name) { const found = at.call(this, program, name); if (name === 'time') time = found; return found; };
        WebGLRenderingContext.prototype.uniform1f = function (where, value) { if (where === time) window.clock.push(value); return set.call(this, where, value); };
    });
    const clock = () => page.evaluate(() => window.clock);
    await page.goto('/index.html');
    const pause = page.getByRole('button', { name: 'Pause background motion' }), play = page.getByRole('button', { name: 'Play background motion' });
    await expect(pause).toBeVisible();
    await expect.poll(async () => (await clock()).length).toBeGreaterThan(2);
    await pause.click();
    await expect(play).toBeVisible();
    await page.waitForTimeout(200);
    const stopped = await clock();
    await page.waitForTimeout(600);
    expect((await clock()).length).toBe(stopped.length);
    await page.getByRole('button', { name: 'Phone' }).click();
    await page.getByRole('button', { name: 'Hardware' }).click();
    await expect.poll(async () => (await clock()).length).toBeGreaterThan(stopped.length);
    expect((await clock()).at(-1)).toBe(stopped.at(-1));
    await play.click();
    await expect.poll(async () => (await clock()).at(-1)).toBeGreaterThan(stopped.at(-1));
    const resumed = (await clock()).find(t => t > stopped.at(-1));
    expect(resumed - stopped.at(-1)).toBeLessThanOrEqual(.11);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(pause).toBeHidden();
});

test('skyline shows keys turned before it loads', async ({ page }) => {
    let release;
    const held = new Promise(done => { release = done; });
    await page.route('**/city.js*', async route => { await held; await route.continue(); });
    await page.addInitScript(() => {
        window.values = [];
        const set = WebGLRenderingContext.prototype.uniform1f;
        WebGLRenderingContext.prototype.uniform1f = function (at, value) { window.values.push(value); return set.call(this, at, value); };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html', { waitUntil: 'commit' });
    await expect(page.locator('#contributions-stat')).toContainText('shipped');
    await page.getByRole('button', { name: 'Phone' }).click();
    await page.getByRole('button', { name: 'Hardware' }).click();
    release();
    await expect(page.locator('.city')).toHaveClass(/live/);
    expect(await page.evaluate(() => window.values.slice(0, 3))).toEqual([4, 5, 1]);
});

test('liquid starts below the hero buttons at every size', async ({ page }) => {
    await page.addInitScript(() => {
        const at = WebGLRenderingContext.prototype.getUniformLocation, set = WebGLRenderingContext.prototype.uniform1f;
        let fold;
        WebGLRenderingContext.prototype.getUniformLocation = function (program, name) { const found = at.call(this, program, name); if (name === 'fold') fold = found; return found; };
        WebGLRenderingContext.prototype.uniform1f = function (where, value) { if (where === fold) window.fold = value; return set.call(this, where, value); };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    await expect(page.locator('.city')).toHaveClass(/live/);
    for (const width of [page.viewportSize().width, 340, 620]) {
        await page.setViewportSize({ width, height: 800 });
        await expect.poll(() => page.evaluate(() => {
            const canvas = document.querySelector('.city').getBoundingClientRect(), buttons = document.querySelector('.hero .actions').getBoundingClientRect();
            return Math.abs(canvas.bottom - window.fold * canvas.height - buttons.bottom);
        }), `at ${width}px`).toBeLessThan(2);
    }
});

test('skyline resolution is capped on large screens', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/index.html');
    const city = page.locator('.city');
    await expect(city).toHaveClass(/live/);
    const size = () => city.evaluate(c => ({ drawn: c.width * c.height, shown: c.clientWidth * c.clientHeight, stretch: c.width / c.height / (c.clientWidth / c.clientHeight) }));
    await page.setViewportSize({ width: 3000, height: 1800 });
    await expect.poll(async () => (await size()).drawn).toBeGreaterThan(1.99e6);
    const { drawn, shown, stretch } = await size();
    expect(shown).toBeGreaterThan(2.1e6);
    expect(drawn).toBeLessThan(2.01e6);
    expect(stretch).toBeCloseTo(1, 2);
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
