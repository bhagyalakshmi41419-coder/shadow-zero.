import { chromium } from "playwright";

const base = process.env.NEXORAS_PREVIEW_URL || "https://press-launch-prep.nexoras-afi.pages.dev";
const routes = [
  "/", "/press.html", "/privacy.html", "/nexlabs.html", "/nexsearch.html",
  "/nexcloud.html", "/nexdev.html", "/nexos.html", "/ai-academy.html",
  "/ai-awareness-kit.html", "/ai-future.html", "/ai-outreach.html", "/ai-skills-lab.html",
  "/ecosystem.html"
];
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 }
];

const deploymentMarkers = [
  ["/", "@media(max-width:1500px){.links{display:none"],
  ["/nexcloud.html", "grid-template-columns:minmax(0,1fr);width:100%;max-width:100%;min-width:0;overflow-x:hidden"],
  ["/ai-academy.html", ".lang{width:72px;min-width:0;max-width:72px"]
];
let previewReady = false;
for (let attempt = 0; attempt < 36 && !previewReady; attempt++) {
  try {
    const checks = await Promise.all(deploymentMarkers.map(async ([route, marker]) => {
      const response = await fetch(new URL(route, base), { cache: "no-store" });
      if (!response.ok) return false;
      return (await response.text()).includes(marker);
    }));
    previewReady = checks.every(Boolean);
  } catch {}
  if (!previewReady) await new Promise(resolve => setTimeout(resolve, 5000));
}
if (!previewReady) throw new Error("The Pages preview did not update to the current mobile-layout fixes within 3 minutes.");

const browser = await chromium.launch({ headless: true });
const failures = [];
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    const page = await context.newPage();
    for (const route of routes) {
      const url = new URL(route, base).toString();
      try {
        const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
        if (!response || response.status() >= 400) throw new Error("HTTP " + (response?.status() ?? "no response"));
        const result = await page.evaluate(() => {
          const root = document.documentElement;
          const body = document.body;
          return {
            title: document.title,
            h1: document.querySelectorAll("h1").length,
            width: window.innerWidth,
            scrollWidth: Math.max(root.scrollWidth, body?.scrollWidth || 0),
            overflowElements: [...document.querySelectorAll("body *")].map(element => {
              const rect = element.getBoundingClientRect();
              return { tag: element.tagName.toLowerCase(), id: element.id || "", className: typeof element.className === "string" ? element.className.slice(0, 80) : "", left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
            }).filter(element => element.right > window.innerWidth + 2 || element.left < -2).sort((a, b) => b.right - a.right).slice(0, 8),
            imageFailures: [...document.images].filter(image => !image.complete || image.naturalWidth === 0).map(image => image.currentSrc || image.src)
          };
        });
        if (!result.title) throw new Error("Missing page title");
        if (result.scrollWidth > result.width + 2) throw new Error("Horizontal overflow: " + result.scrollWidth + "px on " + result.width + "px viewport; offenders: " + JSON.stringify(result.overflowElements));
        if (result.imageFailures.length) throw new Error("Broken images: " + result.imageFailures.join(", "));
        console.log("PASS " + viewport.name + " " + route + " | " + result.title);
        if (route === "/" || route === "/press.html" || route === "/privacy.html" || route === "/nexcloud.html" || route === "/ai-academy.html") {
          await page.evaluate(async () => {
            const step = Math.max(400, Math.floor(window.innerHeight * 0.75));
            for (let y = 0; y < document.body.scrollHeight; y += step) {
              window.scrollTo(0, y);
              await new Promise(resolve => setTimeout(resolve, 60));
            }
            window.scrollTo(0, 0);
          });
          await page.waitForTimeout(500);
          await page.screenshot({ path: "test-results/" + viewport.name + route.replaceAll("/", "_") + ".png", fullPage: true });
        }
      } catch (error) {
        failures.push(viewport.name + " " + route + ": " + error.message);
        console.error("FAIL " + viewport.name + " " + route + " | " + error.message);
      }
    }
    await context.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error("\nBrowser QA failures:\n" + failures.join("\n"));
  process.exitCode = 1;
}
