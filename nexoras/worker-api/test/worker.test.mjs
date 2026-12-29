import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../index.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { default: worker } = await import(moduleUrl);

function fakeD1() {
  const counters = new Map();
  return {
    prepare() {
      return {
        bind(bucket, windowStart) {
          return {
            async first() {
              const current = counters.get(bucket);
              const count = current?.windowStart === windowStart ? current.count + 1 : 1;
              counters.set(bucket, { windowStart, count });
              return { request_count: count };
            },
            async run() {
              counters.cleanupCutoff = bucket;
              return { success: true };
            }
          };
        }
      };
    }
  };
}

function makeRequest(path = "/chat", body = { messages: [{ role: "user", content: "Hello" }] }, options = {}) {
  return new Request("https://staging.invalid" + path, {
    method: options.method || "POST",
    headers: {
      Origin: options.origin || "https://nexoras-afi.pages.dev",
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    body: options.method === "GET" || options.method === "OPTIONS" ? undefined : options.raw ?? JSON.stringify(body)
  });
}

function environment(overrides = {}) {
  return {
    AI: { run: async () => ({ response: "Test response" }) },
    RATE_LIMITS: fakeD1(),
    ...overrides
  };
}

test("health endpoint reports the API without requiring D1", async () => {
  const response = await worker.fetch(new Request("https://staging.invalid/"), {});
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
});

test("rejects unapproved browser origins", async () => {
  const response = await worker.fetch(makeRequest("/chat", undefined, { origin: "https://untrusted.example" }), environment());
  assert.equal(response.status, 403);
});

test("rejects malformed JSON before model execution", async () => {
  const response = await worker.fetch(makeRequest("/chat", null, { raw: "{" }), environment());
  assert.equal(response.status, 400);
});

test("rejects a request whose actual body exceeds 100 KB", async () => {
  const response = await worker.fetch(makeRequest("/chat", null, { raw: JSON.stringify({ messages: [{ role: "user", content: "x".repeat(100100) }] }), headers: { "Content-Length": "1" } }), environment());
  assert.equal(response.status, 413);
});

test("cancels an oversized streamed body as soon as the byte limit is crossed", async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(100001));
    },
    cancel() {
      cancelled = true;
    }
  });
  const request = new Request("https://staging.invalid/chat", {
    method: "POST",
    headers: {
      Origin: "https://nexoras-afi.pages.dev",
      "Content-Type": "application/json"
    },
    body: stream,
    duplex: "half"
  });
  const response = await worker.fetch(request, environment());
  assert.equal(response.status, 413);
  assert.equal(cancelled, true);
});

test("returns a model response for a valid chat request", async () => {
  const response = await worker.fetch(makeRequest(), environment());
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.answer, "Test response");
  assert.equal(body.model, "Gemma 4 26B A4B");
});

test("blocks the thirteenth chat request in one minute for one IP", async () => {
  const env = environment();
  let last;
  for (let i = 0; i < 13; i++) {
    last = await worker.fetch(makeRequest(), env);
  }
  assert.equal(last.status, 429);
  assert.equal(last.headers.get("Retry-After") !== null, true);
});


test("blocks the sixth research request in one minute for one IP", async () => {
  const env = environment();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ query: { pages: [] }, message: { items: [] } });
  try {
    let last;
    for (let i = 0; i < 6; i++) {
      last = await worker.fetch(makeRequest("/research"), env);
    }
    assert.equal(last.status, 429);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fails closed when D1 rate-limit storage is unavailable", async () => {
  const response = await worker.fetch(makeRequest(), environment({ RATE_LIMITS: undefined }));
  assert.equal(response.status, 503);
});

test("scheduled cleanup removes expired rate-limit records", async () => {
  let statement;
  const env = {
    RATE_LIMITS: {
      prepare(sql) {
        statement = sql;
        return { bind(cutoff) { return { async run() { return { success: true, cutoff }; } }; } };
      }
    }
  };
  await worker.scheduled({}, env);
  assert.match(statement, /DELETE FROM api_rate_limits WHERE window_start < \\?/);
});
