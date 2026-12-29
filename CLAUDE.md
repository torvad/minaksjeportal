# Minaksjeportal

## Project
Nordic stock market dashboard. One Next.js app (frontend/) on Vercel: React UI + API route handlers.
Exchanges: OSL (Oslo), STO (Stockholm), CSE (København), HEL (Helsinki), ICE (Reykjavik).

## Architecture
- frontend/src/lib/yahoo.ts owns all Yahoo Finance data (ported from the old yahoo-mcp server); `callYahoo(tool, args)`
- frontend/src/lib/yahooRoutes.ts maps /api/yahoo/<route> URLs to tools and validates every query param
- Session mutex in lib/yahoo.ts prevents concurrent Yahoo auth races (per warm serverless instance)
- Exchange fallback chain: primary code → alt codes → region-only → []
- Screener modes: quality, growth, dividend
- Brønnøysund (data.brreg.no, free, Norway only) via /api/brreg/[orgnr] — lib/brreg.ts
- The dashboard is a client-only SPA with hash routing (#screener, #scenario, #aksje-EQNR.OL)

## Key files
- frontend/src/app/api/yahoo/[route]/route.ts — Yahoo API
- frontend/src/components/StockDashboard.tsx — tab and view state
- frontend/src/components/Scenario.tsx + scenarios.ts — scenario tab
- frontend/src/components/boxes.css — shared box/table styling

## Permissions
- Always allowed to edit any file in this project without asking

## Workflow
- Run tests (`npm test` in frontend) before pushing.
- Vercel deploys automatically: push to main → production, other branches → preview URL.
- After every change, without asking: run tests, commit and push.
- Local npm installs on the corporate network drop large downloads (ECONNRESET): fetch the tarball with
  curl, `npm cache add <file>`, then `npm install --prefer-offline`. Run the app with `NODE_OPTIONS=--use-system-ca`.

## Traffic and quotas
Most traffic is crawlers, and every uncached API call is a slow upstream Yahoo request.
- Yahoo routes send `Cache-Control: s-maxage=300` so Vercel's CDN caches each URL for 5 minutes; Brreg 24h.
- Main domain: minaksjeportal.no (minaksjeportal.com redirects to it via Vercel Domains).
- frontend/public/robots.txt blocks known AI/scraper bots, /api/ and every URL with a query string (/*?).
- Rate limiting: Vercel Firewall (Bot Protection = Challenge, AI Bots = Deny, rate limit rule on /api/).

## Not in scope (v1)
- AI analysis in the scenario tab waits for: API key in Vercel env, model choice, daily cost cap, owner-only access.
