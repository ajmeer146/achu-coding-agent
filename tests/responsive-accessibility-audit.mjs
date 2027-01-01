import { chromium } from "playwright";

async function auditResponsiveAndA11y(siteName, url) {
  console.log(`\n======================================================`);
  console.log(` RESPONSIVE & ACCESSIBILITY AUDIT: ${siteName} (${url})`);
  console.log(`======================================================`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  const viewports = [
    { label: "320x800", width: 320, height: 800 },
    { label: "375x812", width: 375, height: 812 },
    { label: "390x844", width: 390, height: 844 },
    { label: "430x932", width: 430, height: 932 },
    { label: "768x1024", width: 768, height: 1024 },
    { label: "1280x800", width: 1280, height: 800 },
    { label: "1440x900", width: 1440, height: 900 },
    { label: "1920x1080", width: 1920, height: 1080 }
  ];

  const vpResults = [];
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(url, { waitUntil: "networkidle" });

    const data = await page.evaluate((w) => {
      const root = document.documentElement;
      const scrollW = root.scrollWidth;
      const innerW = window.innerWidth;
      const overflow = Math.max(0, scrollW - innerW);

      // Check for elements whose bounding rect right edge extends beyond innerWidth + 2
      const offenders = [];
      for (const el of document.querySelectorAll("h1, h2, h3, button, a, input, .card, .pricing-card, .feature-card")) {
        const r = el.getBoundingClientRect();
        if (r.right > innerW + 2 && r.width > 10) {
          offenders.push({
            tag: el.tagName,
            class: el.className,
            text: (el.textContent || "").slice(0, 30).trim(),
            right: Math.round(r.right),
            excess: Math.round(r.right - innerW)
          });
        }
      }

      return { scrollW, innerW, overflow, offenders: offenders.slice(0, 3) };
    }, vp.width);

    const passed = data.overflow <= 1 && data.offenders.length === 0;
    vpResults.push({ ...vp, ...data, passed });
    console.log(`Viewport ${vp.label}: ${passed ? "PASS" : "FAIL"} (scrollWidth: ${data.scrollW}px, window: ${data.innerW}px, overflow: ${data.overflow}px)`);
    if (data.offenders.length > 0) {
      console.log(`   Offenders: ${JSON.stringify(data.offenders)}`);
    }
  }

  // Accessibility & Keyboard verification at 1280px
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url, { waitUntil: "networkidle" });

  const a11yMetrics = await page.evaluate(() => {
    // 1. Semantic landmarks
    const landmarks = {
      header: document.querySelectorAll("header, [role='banner']").length,
      nav: document.querySelectorAll("nav, [role='navigation']").length,
      main: document.querySelectorAll("main, [role='main']").length,
      section: document.querySelectorAll("section").length,
      footer: document.querySelectorAll("footer, [role='contentinfo']").length
    };

    // 2. Heading hierarchy
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).map(h => ({
      tag: h.tagName,
      text: (h.textContent || "").slice(0, 30).trim()
    }));
    const h1Count = headings.filter(h => h.tag === "H1").length;
    const h2Count = headings.filter(h => h.tag === "H2").length;

    // 3. Form input labeling
    const inputs = Array.from(document.querySelectorAll("input, textarea, select")).map(inp => {
      const id = inp.id;
      const hasAssociatedLabel = id ? Boolean(document.querySelector(`label[for="${id}"]`)) : false;
      const ariaLabel = inp.getAttribute("aria-label");
      const placeholder = inp.getAttribute("placeholder");
      return {
        type: inp.getAttribute("type") || inp.tagName.toLowerCase(),
        name: inp.getAttribute("name"),
        hasLabel: hasAssociatedLabel || Boolean(ariaLabel) || Boolean(placeholder)
      };
    });

    // 4. Focusable controls & focus outline styling
    const focusable = Array.from(document.querySelectorAll("a[href], button, input, textarea, select")).length;

    return {
      landmarks,
      headingsCount: headings.length,
      h1Count,
      h2Count,
      inputs,
      inputsProperlyLabeled: inputs.every(i => i.hasLabel),
      focusableControls: focusable
    };
  });

  // Test Tab keyboard navigation
  await page.keyboard.press("Tab");
  const focusedTag = await page.evaluate(() => document.activeElement ? document.activeElement.tagName : "NONE");

  console.log(`\nAccessibility Findings for ${siteName}:`);
  console.log(`  Semantic Landmarks: header=${a11yMetrics.landmarks.header}, nav=${a11yMetrics.landmarks.nav}, main/sections=${a11yMetrics.landmarks.main + a11yMetrics.landmarks.section}, footer=${a11yMetrics.landmarks.footer}`);
  console.log(`  Headings Structure: ${a11yMetrics.headingsCount} total (H1: ${a11yMetrics.h1Count}, H2: ${a11yMetrics.h2Count})`);
  console.log(`  Input Accessible Labeling: ${a11yMetrics.inputsProperlyLabeled ? "PASS (All labeled)" : "FAIL"}`);
  console.log(`  Keyboard Tab Target: activeElement is <${focusedTag}>`);
  console.log(`  Focusable Interactive Controls: ${a11yMetrics.focusableControls}`);

  await browser.close();
  return { vpResults, a11yMetrics };
}

await auditResponsiveAndA11y("Local Site", "http://localhost:3017");
await auditResponsiveAndA11y("Cloud Site", "http://localhost:3018");
