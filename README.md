# Resync

Resync compares a contractor estimate with an insurance estimate, then lets you review line items, draft a supplement, and download a report. The Next.js app contains the UI and its server routes. The Python prototype under `backend/` is reference code and does not run as part of this app.

## Run locally

Set `GEMINI_API_KEY` in `.env.local` at the repository root, then run:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000/upload`. Choose two PDFs totaling 4 MB or less, or load the synthetic estimates. Next.js sends both PDFs to Gemini together using a server-side key and `store: false`. Resync calculates differences from the returned line-item amounts. Review AI matches, printed totals, and any cited codes against the originals.

Set `RESYNC_AI_MODEL` to override the primary model or `RESYNC_AI_FALLBACK_MODELS` to change the comma-separated fallback list. Quotas and model access depend on the [Google AI Studio project](https://aistudio.google.com/rate-limit).

## Deploy on Vercel

Use the main project's repository root and the **Next.js** preset. Set `GEMINI_API_KEY` as a server-side environment variable, then redeploy. The Next.js app needs neither `RESYNC_API_URL` nor a separate project. Check `/api/health` on the main domain for key configuration, then run a sample comparison and look for `Gemini response validated` in Vercel's runtime logs to confirm a successful model call.

The browser keeps the latest comparison for the current tab and generates report and supplement downloads locally. Run `npm run build` to check the production build.
