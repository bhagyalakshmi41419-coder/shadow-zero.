import test from "node:test";
import assert from "node:assert/strict";

const base = process.env.NEXORAS_STAGING_WORKER_URL || "https://nexoras-ai-api-staging.bhagyalakshmi41419.workers.dev";
const origin = "https://nexoras-afi.pages.dev";

test("staging Worker health endpoint responds", async () => {
  const response = await fetch(base + "/");
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.service, "Nexoras AI API");
});

test("staging CORS preflight permits the canonical site", async () => {
  const response = await fetch(base + "/chat", {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type,authorization"
    }
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), origin);
});

test("staging CORS rejects an unapproved browser origin", async () => {
  const response = await fetch(base + "/chat", {
    method: "OPTIONS",
    headers: {
      Origin: "https://not-approved.invalid",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("access-control-allow-origin"), null);
});

test("staging requires authentication before processing chat", async () => {
  const response = await fetch(base + "/chat", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "general", messages: [{ role: "user", content: "staging auth smoke test" }] })
  });
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.match(body.error, /authentication required/i);
});

test("Supabase publishes a JWKS endpoint and the current verifier's supported key types are visible", async () => {
  const response = await fetch("https://jdipxpatohbcwvcytzea.supabase.co/auth/v1/.well-known/jwks.json", {
    headers: { Accept: "application/json" }
  });
  assert.equal(response.status, 200, "Supabase JWKS endpoint must be reachable");
  const jwks = await response.json();
  assert.ok(Array.isArray(jwks.keys), "JWKS response must contain keys");
  const algorithms = jwks.keys.map(key => key.alg || (key.kty === "RSA" ? "RS256-compatible RSA key" : key.kty + (key.crv ? "/" + key.crv : "")));
  console.log("Supabase JWKS key types (no key material logged):", algorithms);
  assert.ok(jwks.keys.length > 0, "JWKS must expose at least one public signing key");
  assert.ok(
    jwks.keys.some(key => key.kty === "RSA" && key.use !== "enc" && (!key.alg || key.alg === "RS256")),
    "The current staging verifier accepts RS256 only, but Supabase JWKS exposes no compatible RSA signing key"
  );
});
