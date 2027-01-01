import { chromium } from "playwright";
import { evaluateWebsiteQuality } from "../src/quality/website-design-guide.js";

async function evaluateSite(siteName, url) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const consoleErrors = [];
  const pageErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "networkidle" });

  const dom = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4")).map(h => (h.textContent || "").trim());
    const buttons = Array.from(document.querySelectorAll("button, a.cta-button, a.pricing-cta, a.btn, input[type='submit']")).map(b => (b.textContent || "").trim());
    const inputs = Array.from(document.querySelectorAll("input, textarea, select")).map(i => ({
      name: i.getAttribute("name") || "",
      type: i.getAttribute("type") || i.tagName.toLowerCase(),
      placeholder: i.getAttribute("placeholder") || ""
    }));
    const semantic = document.querySelectorAll("header, nav, main, section, footer, article, aside").length;
    let totalRules = 0;
    for (const sheet of Array.from(document.styleSheets)) {
      try { totalRules += sheet.cssRules.length; } catch {}
    }
    const cs = window.getComputedStyle(document.body);
    return {
      title: document.title,
      text: document.body.innerText,
      headings,
      buttons,
      inputs,
      semantic,
      stylesheetCount: document.styleSheets.length,
      totalRules,
      fontFamily: cs.fontFamily
    };
  });

  await browser.close();

  const audit = evaluateWebsiteQuality({
    task: "Create a premium, responsive SaaS product landing page for NovaFlow",
    pageTitle: dom.title,
    visibleText: dom.text,
    buttons: dom.buttons,
    inputs: dom.inputs,
    headings: dom.headings,
    semanticCount: dom.semantic,
    stylesheetCount: dom.stylesheetCount,
    totalCssRules: dom.totalRules,
    fontFamily: dom.fontFamily,
    criticalLayoutDefects: [],
    warningLayoutDefects: [],
    consoleErrors,
    pageErrors,
    verificationPassed: true,
    buildPassed: undefined
  });

  return { siteName, dom, audit };
}

const local = await evaluateSite("Local Site", "http://localhost:3017");
const cloud = await evaluateSite("Cloud Site", "http://localhost:3018");

console.log("\n=======================================================");
console.log(" 12-CATEGORY EVIDENCE-BASED QUALITY SCORES");
console.log("=======================================================");

for (const res of [local, cloud]) {
  console.log(`\n--- ${res.siteName} (Overall: ${res.audit.overallScore}/100, Passed: ${res.audit.overallPassed}) ---`);
  for (const cat of res.audit.categories) {
    console.log(`Cat ${cat.categoryNumber}. ${cat.name}: ${cat.score}/100`);
    if (cat.evidence.length > 0) console.log(`   Evidence: ${cat.evidence.join("; ")}`);
    if (cat.defects.length > 0) console.log(`   Defects:  ${cat.defects.join("; ")}`);
  }
}
