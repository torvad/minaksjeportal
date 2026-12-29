# minaksjeportal

Nordisk aksjedashboard for Oslo, Stockholm, København, Helsinki og Reykjavik: kurser, screener,
favoritter, kursgrafer og scenarioanalyser (for eksempel «kraft blir dyrere»).

Én Next.js-app på Vercel. Nettsiden og API-et ligger i samme prosjekt. API-et henter data fra
Yahoo Finance og Brønnøysundregistrene, og Vercels CDN mellomlagrer svarene.

## Getting started

```bash
cd frontend
npm install
npm run dev        # http://localhost:3001
npm test           # Vitest
npm run build      # produksjonsbygg
```

Bak et nettverk som granser kryptert trafikk: start med `NODE_OPTIONS=--use-system-ca`.

## Struktur

- `frontend/src/app/` – Next-sider og API-ruter (`/api/yahoo/[route]`, `/api/brreg/[orgnr]`)
- `frontend/src/lib/` – Yahoo Finance-økt og datahenting, Brønnøysund-oppslag
- `frontend/src/components/` – dashbord, screener, scenario, favoritter
