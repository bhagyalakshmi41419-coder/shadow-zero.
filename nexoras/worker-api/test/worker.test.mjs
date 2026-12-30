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

test("allows only the canonical production and approved preview origins", async () => {
  for (const origin of [
    "https://nexoras-afi.pages.dev",
    "https://press-launch-prep.nexoras-afi.pages.dev"
  ]) {
    const response = await worker.fetch(makeRequest("/chat", undefined, { origin }), environment());
    assert.equal(response.status, 200, origin);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  }
});

test("rejects other Pages preview subdomains", async () => {
  for (const origin of [
    "https://random-preview.nexoras-afi.pages.dev",
    "https://another-branch.nexoras-afi.pages.dev"
  ]) {
    const response = await worker.fetch(makeRequest("/chat", undefined, { origin }), environment());
    assert.equal(response.status, 403, origin);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
  }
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

function encodeBase64Url(value) {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : new Uint8Array(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
async function signedToken(privateKey, claims, kid = "test-key") {
  const header = encodeBase64Url(JSON.stringify({ alg: "RS256", typ: "JWT", kid }));
  const payload = encodeBase64Url(JSON.stringify(claims));
  const data = header + "." + payload;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, new TextEncoder().encode(data));
  return data + "." + encodeBase64Url(signature);
}
async function authFixture() {
  const pair = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "test-key";
  jwk.use = "sig";
  jwk.alg = "RS256";
  const env = environment({ AUTH_REQUIRED: "true", AUTH_ISSUER: "https://identity.example/", AUTH_AUDIENCE: "nexoras-api", AUTH_JWKS_URL: "https://identity.example/.well-known/jwks.json" });
  return { pair, jwk, env };
}

test("requires a bearer token when authentication is enabled", async () => {
  const { env } = await authFixture();
  const response = await worker.fetch(makeRequest(), env);
  assert.equal(response.status, 401);
});

test("accepts a valid OIDC RS256 token before running chat", async () => {
  const { pair, jwk, env } = await authFixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ keys: [jwk] });
  try {
    const token = await signedToken(pair.privateKey, { iss: "https://identity.example/", aud: "nexoras-api", sub: "user-123", exp: Math.floor(Date.now()/1000)+300 });
    const request = makeRequest("/chat", undefined, { headers: { Authorization: "Bearer " + token } });
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

async function authEs256Fixture() {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  jwk.kid = "test-es256-key";
  jwk.use = "sig";
  jwk.alg = "ES256";
  const env = environment({ AUTH_REQUIRED: "true", AUTH_ISSUER: "https://identity.example/", AUTH_AUDIENCE: "nexoras-api", AUTH_JWKS_URL: "https://identity.example/.well-known/jwks.json" });
  return { pair, jwk, env };
}
async function signedEs256Token(privateKey, claims, kid = "test-es256-key") {
  const header = encodeBase64Url(JSON.stringify({ alg: "ES256", typ: "JWT", kid }));
  const payload = encodeBase64Url(JSON.stringify(claims));
  const data = header + "." + payload;
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(data));
  return data + "." + encodeBase64Url(signature);
}

test("accepts a valid Supabase-compatible ES256 token before running chat", async () => {
  const { pair, jwk, env } = await authEs256Fixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ keys: [jwk] });
  try {
    const token = await signedEs256Token(pair.privateKey, { iss: "https://identity.example/", aud: "nexoras-api", sub: "user-es256", exp: Math.floor(Date.now()/1000)+300 });
    const request = makeRequest("/chat", undefined, { headers: { Authorization: "Bearer " + token } });
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects a token with the wrong audience", async () => {
  const { pair, env } = await authFixture();
  const token = await signedToken(pair.privateKey, { iss: "https://identity.example/", aud: "wrong-api", sub: "user-123", exp: Math.floor(Date.now()/1000)+300 });
  const response = await worker.fetch(makeRequest("/chat", undefined, { headers: { Authorization: "Bearer " + token } }), env);
  assert.equal(response.status, 401);
});

test("enforces daily quotas independently for verified users", async () => {
  const { pair, jwk, env } = await authFixture();
  env.USER_DAILY_LIMIT = "1";
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ keys: [jwk] });
  try {
    const claims = { iss: "https://identity.example/", aud: "nexoras-api", exp: Math.floor(Date.now()/1000)+300 };
    const tokenA = await signedToken(pair.privateKey, { ...claims, sub: "user-a" });
    const tokenB = await signedToken(pair.privateKey, { ...claims, sub: "user-b" });
    const call = token => worker.fetch(makeRequest("/chat", undefined, { headers: { Authorization: "Bearer " + token } }), env);
    assert.equal((await call(tokenA)).status, 200);
    const limited = await call(tokenA);
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get("Retry-After")) > 0);
    assert.equal((await call(tokenB)).status, 200);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fails closed if authenticated quota storage fails", async () => {
  const { pair, jwk, env } = await authFixture();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ keys: [jwk] });
  const originalDb = env.RATE_LIMITS;
  env.RATE_LIMITS = { prepare(sql) {
    if (sql.includes("api_user_daily_quotas")) throw new Error("missing migration");
    return originalDb.prepare(sql);
  }};
  try {
    const token = await signedToken(pair.privateKey, { iss: "https://identity.example/", aud: "nexoras-api", sub: "user-a", exp: Math.floor(Date.now()/1000)+300 });
    assert.equal((await worker.fetch(makeRequest("/chat", undefined, { headers: { Authorization: "Bearer " + token } }), env)).status, 503);
  } finally {
    globalThis.fetch = originalFetch;
  }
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

test("uses the existing Cloudflare Rate Limiting binding when D1 is not configured", async () => {
  let count = 0;
  const keys = new Set();
  const env = environment({
    RATE_LIMITS: undefined,
    API_LIMITER: {
      async limit({ key }) {
        keys.add(key);
        count += 1;
        return { success: count <= 20 };
      }
    }
  });
  let last;
  for (let i = 0; i < 21; i++) {
    last = await worker.fetch(makeRequest(), env);
  }
  assert.equal(last.status, 429);
  assert.equal(keys.size, 1);
  assert.ok([...keys][0].startsWith("/chat:"));
});

test("prefixes staging rate-limit keys so staging does not share production counters", async () => {
  const keys = [];
  const env = environment({
    RATE_LIMIT_PREFIX: "nexoras-staging",
    RATE_LIMITS: undefined,
    API_LIMITER: {
      async limit({ key }) {
        keys.push(key);
        return { success: true };
      }
    }
  });
  const response = await worker.fetch(makeRequest(), env);
  assert.equal(response.status, 200);
  assert.equal(keys.length, 1);
  assert.ok(keys[0].startsWith("nexoras-staging:/chat:"));
});

test("fails closed when no rate-limit binding is configured", async () => {
  const response = await worker.fetch(makeRequest(), environment({ RATE_LIMITS: undefined }));
  assert.equal(response.status, 503);
});

test("scheduled cleanup removes expired rate-limit and quota records", async () => {
  const statements = [];
  const env = {
    RATE_LIMITS: {
      prepare(sql) {
        statements.push(sql);
        return { bind(cutoff) { return { async run() { return { success: true, cutoff }; } }; } };
      }
    }
  };
  await worker.scheduled({}, env);
  assert.ok(statements.some(sql => sql.includes("DELETE FROM api_rate_limits")));
  assert.ok(statements.some(sql => sql.includes("DELETE FROM api_user_daily_quotas")));
});
