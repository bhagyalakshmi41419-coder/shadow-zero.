import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, js, css, mainApp, indexHtml] = await Promise.all([
  readFile(new URL("../lifeos.html", import.meta.url), "utf8"),
  readFile(new URL("../lifeos.js", import.meta.url), "utf8"),
  readFile(new URL("../lifeos.css", import.meta.url), "utf8"),
  readFile(new URL("../app.js", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8")
]);

test("LifeOS exposes all three workspaces and accessible tab controls", () => {
  for (const id of ["life", "workforce", "creator"]) assert.match(html, new RegExp('id="' + id + '"'));
  for (const tab of ["life", "workforce", "creator"]) assert.match(html, new RegExp('data-tab="' + tab + '"'));
  assert.match(html, /role="tablist"/);
  assert.match(html, /aria-selected="true"/);
  assert.match(html, /role="tabpanel"/);
});

test("LifeOS forms and output regions have matching JavaScript hooks", () => {
  for (const id of ["taskForm", "projectForm", "workForm", "creatorForm", "notes", "planResult", "creatorResult", "planStatus", "creatorStatus"]) {
    assert.match(html, new RegExp('id="' + id + '"'), "missing HTML hook: " + id);
    assert.match(js, new RegExp("#" + id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "missing JavaScript hook: " + id);
  }
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /role="status"/);
});

test("LifeOS discloses local-only storage and human review boundaries", () => {
  assert.match(html, /Saved on this device/);
  assert.match(html, /stored only in this browser/);
  assert.match(html, /does not run autonomous background agents/);
  assert.match(html, /Review generated output before using it/);
  assert.match(js, /localStorage/);
  assert.match(js, /Browser storage is unavailable or full/);
  assert.match(js, /const readText=/);
  assert.match(html, /id="storageStatus"/);
});

test("AI requests use the same NexGPT API origin as the main chat", () => {
  const lifeApi = js.match(/const API="([^"]+)"/)?.[1];
  const mainApi = mainApp.match(/const API_URL="([^"]+)"/)?.[1];
  assert.ok(lifeApi, "LifeOS API origin is defined");
  assert.equal(lifeApi, mainApi, "LifeOS and main chat must use the same API origin");
  assert.ok(js.includes('fetch(API+"/chat"'), "LifeOS must call the /chat endpoint");
  assert.match(js, /messages:\[\{role:"user",content:prompt\}\]/);
});

test("AI-generated Markdown is sanitized before HTML insertion", () => {
  assert.match(js, /window\.DOMPurify\.sanitize\(window\.marked\.parse\(txt\)\)/);
  assert.match(js, /else target\.textContent=txt/);
});

test("mobile layout has responsive single-column rules", () => {
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /\.columns\{grid-template-columns:1fr\}/);
  assert.match(css, /\.role-grid\{grid-template-columns:1fr 1fr\}/);
});

test("main NexGPT navigation links to LifeOS and its sub-workspaces", () => {
  assert.match(indexHtml, /href="\/lifeos\.html"/);
  assert.match(indexHtml, /href="\/lifeos\.html#workforce"/);
  assert.match(indexHtml, /href="\/lifeos\.html#creator"/);
});
