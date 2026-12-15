# PersonaFlix

A dark, editorial movie and series discovery experience built with Next.js 15, TypeScript, and a server-side HydraHD scraper adapter.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Vercel deployment

1. Import `https://github.com/tinotzy/PersonaFlix` into Vercel.
2. Select Next.js and Node.js 20.x or newer.
3. Add `PLAYER_ALLOWED_HOSTS` as comma-separated exact HTTPS hostnames you are authorized to embed.
4. Deploy.

## API

- `GET /api/home`
- `GET /api/browse?category=movies|series|popular&page=1`
- `GET /api/search?q=...`
- `GET /api/detail?id=%2Fmovie%2F...&season=1&episode=1`

The scraper lives in `src/lib/hydrahd.ts`. It reads catalog metadata, episode lists, and provider-supplied embed links. Only HTTPS player URLs whose hostname exactly matches `PLAYER_ALLOWED_HOSTS` are rendered.

The scraper runs in Node.js server routes. Serverless execution limits, remote rate limits, anti-bot responses, or upstream HTML changes may affect availability. This project does not bypass access controls or DRM. Public deployment and embedding must remain within applicable content and provider permissions.

## Features

- Home, Movies, TV Series, Popular, Search, Details
- Episode navigation and multi-server player switching
- My List and Continue Watching in browser localStorage
- Responsive charcoal / warm-white / vermilion visual design
