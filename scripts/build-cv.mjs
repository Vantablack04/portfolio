// Génère public/cv-fortune-ngoma.pdf à partir de cv/cv.html (Chromium via Playwright).
// Prérequis ponctuel : npm i -D playwright && npx playwright install chromium
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = pathToFileURL(path.join(root, "cv", "cv.html")).href;
const out = path.join(root, "public", "cv-fortune-ngoma.pdf");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(src, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const overflow = await page.evaluate(() => {
  const p = document.querySelector(".page");
  return p ? p.scrollHeight - p.clientHeight : 0;
});
if (overflow > 0) console.warn(`⚠ Le contenu dépasse la page A4 de ${overflow}px`);
await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log("CV généré :", path.relative(root, out));
