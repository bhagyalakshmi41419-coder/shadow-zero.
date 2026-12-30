import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (name) => readFile(join(root, name), "utf8");

for (const name of ["index.html", "press.html", "privacy.html"]) {
  test(name + ": essential metadata and structure are present", async () => {
    const html = await read(name);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1];
    assert.ok(title, "page must have a title");
    assert.ok(title.length <= 60, "title is " + title.length + " characters; maximum is 60");
    assert.ok(description, "page must have a meta description");
    assert.ok(description.length <= 155, "description is " + description.length + " characters; maximum is 155");
    assert.match(html, /<html\b[^>]*\blang=["']en["']/i, "page language must be declared");
    assert.match(html, /<meta\s+name=["']viewport["']/i, "mobile viewport must be declared");
    assert.equal((html.match(/<h1\b/gi) || []).length, 1, "page must have exactly one primary heading");
    for (const image of html.match(/<img\b[^>]*>/gi) || []) {
      assert.match(image, /\balt\s*=/i, "every image must have an alt attribute");
    }
  });
}

test("sitemap points only to existing Nexoras pages", async () => {
  const xml = await read("sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.ok(urls.length > 0, "sitemap must contain URLs");
  for (const value of urls) {
    const url = new URL(value);
    assert.equal(url.origin, "https://nexoras-afi.pages.dev", "sitemap URL must use the canonical site origin");
    const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    assert.ok(!relative.includes(".."), "sitemap path must not traverse directories");
    await access(join(root, relative));
  }
  assert.ok(urls.includes("https://nexoras-afi.pages.dev/press.html"), "press page must be discoverable");
  assert.ok(urls.includes("https://nexoras-afi.pages.dev/privacy.html"), "privacy page must be discoverable");
});

test("every sitemap page has a concise title, description and mobile metadata", async () => {
  const xml = await read("sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  for (const value of urls) {
    const url = new URL(value);
    const relative = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const html = await read(relative);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();
    const description = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i)?.[1];
    assert.ok(title, relative + " must have a title");
    assert.ok(title.length <= 60, relative + " title exceeds 60 characters");
    assert.ok(description, relative + " must have a meta description");
    assert.ok(description.length <= 155, relative + " description exceeds 155 characters");
    assert.match(html, /<html\b[^>]*\blang=["']en["']/i, relative + " must declare its language");
    assert.match(html, /<meta\s+name=["']viewport["']/i, relative + " must declare a mobile viewport");
  }
});


test("sitemap pages have no broken local links or in-page anchors", async () => {
  const xml = await read("sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const pages = new Map();
  for (const value of urls) {
    const url = new URL(value);
    const current = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    pages.set(current, await read(current));
  }
  for (const [current, source] of pages) {
    const html = source
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi, "");
    for (const match of html.matchAll(/<a\b[^>]*\bhref=["']([^"']*)["'][^>]*>/gi)) {
      const href = match[1].trim();
      if (!href || /^(https?:|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
      const parts = href.split("#");
      const pathPart = parts[0].split("?")[0];
      let target = pathPart.replace(/^\/+/, "").replace(/^\.\//, "") || current;
      if (target.endsWith("/")) target += "index.html";
      assert.ok(!target.split("/").includes(".."), current + " has an unsafe local link: " + href);
      await access(join(root, target));
      if (parts[1]) {
        const targetHtml = pages.get(target) || await read(target);
        const fragment = parts[1];
        assert.ok(
          targetHtml.includes('id="' + fragment + '"') ||
          targetHtml.includes("id='" + fragment + "'") ||
          targetHtml.includes('name="' + fragment + '"') ||
          targetHtml.includes("name='" + fragment + "'"),
          current + " links to a missing anchor: " + href
        );
      }
    }
  }
});

test("robots.txt advertises the canonical sitemap", async () => {
  const robots = await read("robots.txt");
  assert.match(robots, /Sitemap:\s*https:\/\/nexoras-afi\.pages\.dev\/sitemap\.xml/i);
});


test("sitemap pages provide accessible names for form controls", async () => {
  const xml = await read("sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  for (const value of urls) {
    const url = new URL(value);
    const page = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const html = (await read(page))
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    const labelFor = new Set([...html.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["']/gi)].map((match) => match[1]));
    for (const match of html.matchAll(/<(input|textarea|select)\b[^>]*>/gi)) {
      const tag = match[0];
      const type = tag.match(/\btype=["']([^"']+)["']/i)?.[1]?.toLowerCase();
      if (type === "hidden" || /\bhidden(?:\s|>|=)/i.test(tag)) continue;
      const id = tag.match(/\bid=["']([^"']+)["']/i)?.[1];
      const before = html.slice(0, match.index);
      const lastLabel = before.lastIndexOf("<label");
      const lastLabelEnd = before.lastIndexOf("</label>");
      const wrappedByLabel = lastLabel > lastLabelEnd && html.indexOf("</label>", match.index) !== -1;
      const named = /\baria-label\s*=|\baria-labelledby\s*=|\btitle\s*=/i.test(tag) ||
        (id && labelFor.has(id)) || wrappedByLabel;
      assert.ok(named, page + " contains an unnamed form control: " + tag.slice(0, 100));
    }
  }
});

test("public project pages do not expose the founder's full personal name", async () => {
  for (const name of ["index.html", "press.html"]) {
    const html = await read(name);
    assert.doesNotMatch(html, /Himakarthik\s+Saladagu/i);
  }
});
