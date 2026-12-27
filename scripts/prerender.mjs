// Writes the sections built from DATA in assets/js/main.js into index.html, for crawlers that do not run scripts.
// Run it after editing DATA: npm run prerender
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { SECTIONS, emptySections, fillSections } from './sections.mjs';

const file = new URL('../index.html', import.meta.url);
const script = readFileSync(new URL('../assets/js/main.js', import.meta.url), 'utf8');
const html = readFileSync(file, 'utf8');

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.route('**/*', route => {
    const { pathname, hostname } = new URL(route.request().url());
    if (hostname !== 'site.test') return route.abort();
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: emptySections(html) });
    if (pathname === '/assets/js/main.js') return route.fulfill({ contentType: 'text/javascript', body: script });
    return route.abort();
});
await page.goto('https://site.test/');
const contents = await page.evaluate(ids => ids.map(id => document.getElementById(id).innerHTML), SECTIONS);
await browser.close();

SECTIONS.forEach((id, i) => { if (!contents[i].trim()) errors.push(`#${id} is empty`); });
if (errors.length) throw new Error(`index.html was not changed. ${errors.join(', ')}`);
writeFileSync(file, fillSections(html, contents));
