// Renders assets/icon*.svg to the PNG sizes browsers need (public/icon/<size>.png).
// Usage: npm run icons   (needs `npx playwright install chromium` once)
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const SIZES = [16, 32, 48, 96, 128];
const browser = await chromium.launch();
const page = await browser.newPage();
await mkdir('public/icon', { recursive: true });
for (const size of SIZES) {
  const svg = await readFile(size <= 32 ? 'assets/icon-small.svg' : 'assets/icon.svg', 'utf8');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`,
  );
  await page.screenshot({ path: `public/icon/${size}.png`, omitBackground: true });
  console.log(`public/icon/${size}.png`);
}
await browser.close();
