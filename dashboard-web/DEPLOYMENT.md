# Vercel Deployment Workflow

## Prerequisites

- Vercel CLI installed (`npm i -g vercel`) or use `npx vercel`.
- Logged into your Vercel account from CLI (`vercel login`).
- Fresh dashboard artifacts exported from research scripts.

## 1) Refresh Dashboard Data

From the workspace root:

```bash
uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/run_pipeline.py
uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/run_backtest.py
uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/export_dashboard_data.py
```

From `dashboard-web/`:

```bash
npm run sync:data
```

## 2) Preview Deployment

```bash
cd dashboard-web
vercel link --yes
vercel deploy --yes
```

This returns a preview URL for review and sharing.

## 3) Production Deployment

```bash
cd dashboard-web
vercel --prod --yes
```

Use this URL for final external sharing.

## 4) Updating Data in Production

Each time research outputs are refreshed, re-run:

```bash
npm run sync:data
vercel --prod --yes
```

## Notes

- The app expects JSON artifacts in `public/data/latest/`.
- The build script automatically runs `sync:data` before `next build`.
- If local Node version is older than required for Next.js, deploy through Vercel build infrastructure (Node 20+) and avoid local `next build`.
