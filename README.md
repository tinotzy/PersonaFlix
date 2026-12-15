# PersonaFlix

PersonaFlix is an editorial, cinematic movie and series discovery site built on the existing HydraHD HTML scraper adapter. It uses Next.js 15, React 19, TypeScript, and Node.js 20.19+ (Vercel Node 20.x). The scraper remains in `src/lib/hydrahd.ts`; no alternate catalog provider or synthetic catalog data is used.

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm run lint
npm run build
npm audit
```

## Vercel

1. Import the existing `tinotzy/PersonaFlix` repository into Vercel and use the Next.js preset.
2. Set the project Node.js version to **20.x** (20.19 or later).
3. Leave `PLAYER_ALLOWED_HOSTS` blank until you have inspected actual scraper results. Then add only verified, permitted embed hostnames, comma-separated, without a scheme, path, port, or wildcard.
4. Deploy. No `vercel.json` override is needed for a standard Next.js deployment.

With the variable unset, player URLs are rejected and no iframe is rendered. A source server is accepted only when its URL uses HTTPS and its exact hostname appears in the allowlist. Do not add domains to bypass login, DRM, or other access controls. The host allowlist does not grant rights to third-party content.

## Server endpoints

- `GET /api/home`
- `GET /api/browse?category=movies|series|popular&page=1`
- `GET /api/search?q=...`
- `GET /api/detail?id=%2Fmovie%2F...&season=1&episode=1`

Requests to HydraHD are server-side, have a 15-second per-request timeout and response-size limits, and brief in-process result caching/deduplication. API inputs are validated; error responses expose only a sanitized failure category and, when present, the upstream HTTP status. The scraper intentionally omits malformed title records rather than inventing fallback content.

## Owner-only HydraHD diagnostics

The Node.js route `/api/internal/hydra-diagnostics` checks the home, movie, series, and popular pages from the deployed runtime. Add the optional `HYDRA_DIAGNOSTIC_TOKEN` to Vercel as a secret with at least 32 random characters. Generate it locally (never put it in a URL or commit it):

```bash
openssl rand -hex 32
```

After setting the same value in the deployment environment and redeploying, call it using an Authorization header:

```bash
curl -H "Authorization: Bearer $HYDRA_DIAGNOSTIC_TOKEN" "$DEPLOYMENT_ORIGIN/api/internal/hydra-diagnostics"
```

To diagnose a specific title and its player AJAX response, pass a URL-encoded HydraHD title path as `id`. The response classifies DNS errors, connection timeouts/refusals, HTTP status (including 403, 404, 429, and 5xx), missing selectors, and empty/rejected embed results. Successful HTTPS embed results include only hostnames parsed directly from the returned URLs and an HTTPS boolean—not raw embed URLs, page HTML, request headers, or credentials. The diagnostic route returns 404 unless the owner token is configured and valid; responses are not cached.

Running this endpoint from Vercel is the required live upstream check. A successful local build or sandbox request does not prove Vercel can reach HydraHD. The diagnostic endpoint performs four catalog probes per call, so invoke it only when needed.

## Feature notes and limitations

- Home, movie/series/popular browse, search, detail, season/episode navigation, and server selection use the existing HydraHD scraper implementation.
- My List and Continue Watching are stored in the current browser's localStorage; they are not synced across devices or accounts.
- The embed host allowlist is intentionally opt-in. When no allowed source is configured, the player shows an honest empty state.
- HydraHD is an external HTML source. Source outages, anti-bot/rate limiting, upstream markup changes, and content/embed permissions can affect availability. This repository's build checks cannot prove live scraper selectors or the playback availability of every third-party server; verify these against an authorized source deployment.
- PersonaFlix does not bypass DRM, authentication, or access controls.
