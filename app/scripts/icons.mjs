// Renders public/icons/icon.svg to the PNG sizes the manifest needs. Run: npm run icons
// (needs Playwright's Chromium: npx playwright install chromium)
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const dir = new URL("../public/icons/", import.meta.url);
const svg = readFileSync(new URL("icon.svg", dir), "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();
// maskable: the same art shrunk into the 80% safe zone, on the full-bleed background
const out = [
  ["icon-192.png", 192, 1], ["icon-512.png", 512, 1], ["maskable-512.png", 512, 0.78], ["apple-touch-icon.png", 180, 0.9],
];
for (const [name, size, scale] of out) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<body style="margin:0;background:#0b0614;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${size * scale}px;height:${size * scale}px">${svg.replace("<svg ", '<svg width="100%" height="100%" ')}</div></body>`);
  await page.screenshot({ path: new URL(name, dir).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
  console.log("wrote", name);
}
await browser.close();
