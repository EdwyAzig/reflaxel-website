import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
await page.goto('http://localhost:5174/', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2000);
const text = await page.locator('body').innerText();
const html = await page.locator('#root').innerHTML();
console.log('ROOT_LEN', html.length);
console.log('BODY_TEXT_START', JSON.stringify(text.slice(0, 300)));
console.log('ERRORS', errors);
await browser.close();
