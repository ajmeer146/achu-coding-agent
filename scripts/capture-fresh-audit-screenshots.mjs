import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const baseDir = "C:/Users/Achu146/AppData/Local/Temp/opencode/screenshots-fresh";
const localDir = path.join(baseDir, "local");
const cloudDir = path.join(baseDir, "cloud");

if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
if (!fs.existsSync(cloudDir)) fs.mkdirSync(cloudDir, { recursive: true });

const viewports = [
  { label: "320x800", width: 320, height: 800 },
  { label: "375x812", width: 375, height: 812 },
  { label: "390x844", width: 390, height: 844 },
  { label: "430x932", width: 430, height: 932 },
  { label: "768x1024", width: 768, height: 1024 },
  { label: "1280x800", width: 1280, height: 800 },
  { label: "1440x900", width: 1440, height: 900 },
  { label: "1920x1080", width: 1920, height: 1080 },
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

async function captureSite(siteName, url, outDir) {
  console.log(`\n=== Capturing Fresh Screenshots for ${siteName} (${url}) ===`);
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(url, { waitUntil: "networkidle" });
    
    // Viewport above-the-fold shot
    const vpShot = path.join(outDir, `${siteName.toLowerCase()}_${vp.label}.png`);
    await page.screenshot({ path: vpShot, fullPage: false });
    
    // Full page shot at key breakpoints (mobile 375, tablet 768, desktop 1280)
    if (["375x812", "768x1024", "1280x800"].includes(vp.label)) {
      const fullShot = path.join(outDir, `${siteName.toLowerCase()}_${vp.label}_fullpage.png`);
      await page.screenshot({ path: fullShot, fullPage: true });
      console.log(`  Captured ${vp.label} (viewport & fullpage)`);
    } else {
      console.log(`  Captured ${vp.label} (viewport)`);
    }
  }
}

await captureSite("Local", "http://localhost:3017", localDir);
await captureSite("Cloud", "http://localhost:3018", cloudDir);

await browser.close();
console.log("\nAll fresh screenshots captured successfully.");
