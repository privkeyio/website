import { defineConfig } from '@playwright/test';

const sizes = {
    mobile: { viewport: { width: 390, height: 844 }, hasTouch: true },
    tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
    desktop: { viewport: { width: 1300, height: 900 } }
};
const browsers = {
    chromium: { executablePath: process.env.PW_CHROMIUM },
    firefox: {},
    webkit: {}
};

export default defineConfig({
    testDir: 'tests',
    forbidOnly: !!process.env.CI,
    reporter: process.env.CI ? 'github' : 'list',
    use: { baseURL: 'http://127.0.0.1:8347' },
    projects: Object.entries(browsers).flatMap(([browserName, launchOptions]) => Object.entries(sizes).map(([size, use]) => ({
        name: `${browserName}-${size}`,
        // Playwright has no mobile emulation for Firefox.
        use: { ...use, browserName, launchOptions, isMobile: size === 'mobile' && browserName !== 'firefox' }
    }))),
    webServer: {
        command: 'python3 -m http.server 8347 --bind 127.0.0.1',
        url: 'http://127.0.0.1:8347/index.html',
        reuseExistingServer: !process.env.CI
    }
});
