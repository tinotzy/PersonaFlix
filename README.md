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
3. Add `PLAYER_ALLOWED_HOSTS` only if the scraper returns embed servers you are permitted to embed. Enter exact hostnames, comma-separated, without `https://`, a path, port, or wildcard. Example format: `embed.example.org,player.example.net`.
4. Deploy. No `vercel.json` override is needed for a standard Next.js deployment.

With the variable unset, player URLs are rejected and no iframe is rendered. A source server is accepted only when its URL uses HTTPS and its exact hostname appears in the allowlist. Do not add domains to bypass login, DRM, or other access controls. The host allowlist does not grant rights to third-party content.

## Server endpoints

- `GET /api/home`
- `GET /api/browse?category=movies|series|popular&page=1`
- `GET /api/search?q=...`
- `GET /api/detail?id=%2Fmovie%2F...&season=1&episode=1`

Requests to HydraHD are server-side, have a 15-second per-request timeout and response-size limits, and brief in-process result caching/deduplication. API inputs are validated; error responses do not expose upstream exception details. The scraper intentionally omits malformed title records rather than inventing fallback content.

## Feature notes and limitations

- Home, movie/series/popular browse, search, detail, season/episode navigation, and server selection use the existing HydraHD scraper implementation.
- My List and Continue Watching are stored in the current browser's localStorage; they are not synced across devices or accounts.
- The embed host allowlist is intentionally opt-in. When no allowed source is configured, the player shows an honest empty state.
- HydraHD is an external HTML source. Source outages, anti-bot/rate limiting, upstream markup changes, and content/embed permissions can affect availability. This repository's build checks cannot prove live scraper selectors or the playback availability of every third-party server; verify these against an authorized source deployment.
- PersonaFlix does not bypass DRM, authentication, or access controls.
