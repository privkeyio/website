## Local Development

```bash
npx serve .
```

## Deployment

Upload all files to any static hosting (Netlify, Vercel, GitHub Pages, S3, etc.).

No build step required.

## Editing Content

Services, products, contributions and team content live in `DATA` in `assets/js/main.js`. After editing it, run `npm run prerender` to update the copy in `index.html`. A test fails if the two differ. The first time, run `npm ci` and `npx playwright install chromium` before it.
