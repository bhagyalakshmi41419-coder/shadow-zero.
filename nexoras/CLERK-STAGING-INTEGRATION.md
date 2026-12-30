# Clerk identity integration — Nexoras staging

Status: integration plan prepared; no Clerk instance or credentials have been configured.

## Safety boundary

- Use a **development** Clerk instance for staging only.
- Keep the production Nexoras API unchanged.
- Do not commit Clerk secret keys, session tokens, or private signing keys.
- The Clerk publishable key is designed to be public, but only add the correct staging key to the frontend when the instance is ready.
- Have a parent/guardian or authorized adult create and administer any third-party developer account, subject to that provider's age and account terms.

## Existing API support

The staging Worker already contains an RS256 JWT verifier. It checks:

- JWT algorithm and key ID
- Signature against the configured JWKS
- Exact issuer and audience
- Subject and expiry, plus not-before when present

When `AUTH_REQUIRED=true`, requests to `/chat` and `/research` require a valid bearer token. Verified subjects are used for the existing per-user daily quota. Do not disable authentication to make the integration appear to work.

## 1. Create a Clerk development instance

In the Clerk dashboard, create a development application for Nexoras staging. Do not use production credentials or a production instance for this test.

Add the staging frontend origin to the allowed origins / redirect configuration:

- `https://nexoras-afi.pages.dev`

Use the exact frontend API / issuer URL shown for the Clerk development instance. Clerk's JWKS endpoint is the frontend API URL with `/.well-known/jwks.json` appended.

## 2. Create a JWT template

Create a custom JWT template named:

```text
nexoras-api
```

Use this minimal claims object:

```json
{
  "aud": "nexoras-api-staging"
}
```

Clerk adds the standard issuer (`iss`), subject (`sub`), and time claims automatically. Keep the template minimal; do not include email, phone, profile metadata, or other personal data because the API only needs a stable subject identifier.

## 3. Configure the staging Worker

In the Cloudflare dashboard, set these non-secret staging Worker variables for `nexoras-ai-api-staging`:

| Variable | Value |
|---|---|
| `AUTH_REQUIRED` | `true` |
| `AUTH_ISSUER` | Exact `iss` value from a Clerk-issued staging token |
| `AUTH_AUDIENCE` | `nexoras-api-staging` |
| `AUTH_JWKS_URL` | Clerk frontend API URL + `/.well-known/jwks.json` |
| `USER_DAILY_LIMIT` | Keep the current configured value; default is 100 |

Do not guess the issuer hostname. Copy it exactly from the Clerk development instance / a decoded staging token. Do not place a Clerk secret key in Worker variables for this verifier.

## 4. Frontend integration to implement

The NexGPT frontend is a plain HTML/JavaScript application. Once the Clerk publishable key and instance domain are available, add Clerk's browser SDK and a sign-in / sign-out control to the existing interface.

Before each API call, request a token from the signed-in Clerk session using the template:

```js
const token = await Clerk.session.getToken({ template: "nexoras-api" });
```

Send it only in the HTTPS API request:

```js
headers: {
  "Content-Type": "application/json",
  "Authorization": `Bearer ${token}`
}
```

Do not store bearer tokens in localStorage, IndexedDB, URLs, analytics, or logs. If there is no signed-in session or token retrieval fails, do not call the protected API; show the sign-in prompt instead.

## 5. Required staging verification

Before enabling any public staging API route, verify all of the following:

1. A valid Clerk staging token is accepted.
2. Missing bearer token returns 401.
3. Malformed token returns 401.
4. Wrong issuer and wrong audience each return 401.
5. Expired token returns 401.
6. Invalid signature / unknown key ID returns 401.
7. Authenticated requests still receive the configured per-user quota behavior.
8. Sign-out removes the frontend's authenticated state and subsequent API calls are blocked.
9. CORS allows the intended Nexoras staging origin only.

Keep the staging Worker subdomain and previews disabled until the tests pass. Production remains unchanged throughout this work.

## References

- Clerk JWT templates: https://clerk.com/docs/guides/sessions/jwt-templates
- Clerk signing keys and JWKS: https://clerk.com/docs/guides/sessions/signing-keys
- Clerk OIDC / JWKS endpoint format: https://clerk.com/docs/guides/configure/auth-strategies/oauth/single-sign-on
