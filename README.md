# Resync

The Next.js app in `app/` is the UI. The FastAPI app in `backend/` reads estimates, compares items, and generates reports and supplement drafts. The sample PDFs in `backend/samples/` exercise the real backend.

## Run locally

Start the backend from the repository root:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m resync --reload
```

On macOS or Linux, use `python3 -m venv .venv` and `.venv/bin/python` instead.

In a second terminal at the repository root:

```powershell
npm ci
npm run dev
```

Open `http://localhost:3000`. On **Upload estimates**, load the synthetic samples or choose your own supported PDFs. Standard reading expects text-based line items with description, quantity, unit, unit price, and total on a single extracted line. The [sample expectations](backend/samples/EXPECTED_RESULTS.md) show the known comparison and draft totals.

AI reading and AI considerations are optional. Standard reading is the default and requires no API key.

To enable Gemini, create a key in [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY` in the environment where FastAPI runs. For local development, copy [backend/.env.example](backend/.env.example) to `backend/.env`, add the key, and restart the backend. The default model order is Hydrogen, Gemini 3.8 Flash, then Neon. Set `RESYNC_AI_MODEL` to change the primary model. Set `RESYNC_AI_FALLBACK_MODELS` to a comma-separated list to override the other two attempts, or to an empty value to disable them. [Gemini 4 Neon requires a paid tier](https://aistudio.google.com/docs/models/gemini-4-neon#pricing).

If FastAPI runs on a separate host, put the Gemini key on that host. The Next.js project on Vercel needs `RESYNC_API_URL`. If FastAPI itself is hosted in a Vercel project, add `GEMINI_API_KEY` as a **Secret** in that backend project’s environment settings and redeploy. Keep the key server-side.

AI reading sends PDF chunks to Gemini inline. AI review sends selected comparison data and the location entered by the user. The requests use `store: false` to opt out of stored interactions. Check Google's [data terms](https://aistudio.google.com/docs/terms) before using real claim documents.

The [estimate and code review pipeline](docs/ESTIMATE_REVIEW_PIPELINE.md) explains how the model uses Resync's inspection tool, how conflicting jargon is handled, and what still needs official verification.

## Deploy the MVP

The frontend can run on Vercel. Run FastAPI as a separate service and set `RESYNC_API_URL` to its HTTPS origin in the frontend environment before building or deploying. Without that setting the frontend uses `http://127.0.0.1:8000` for local development. The browser calls same-origin `/api` routes through the Next.js rewrite.

Build the backend container from the repository root with `docker build -f backend/Dockerfile -t resync-api .`. Run one backend worker/replica for this MVP because comparisons are held in process memory for up to one hour and are lost on restart. Configure upload limits and timeouts on the hosting service for your expected file sizes. The backend limits each PDF to 15 MB. Use team-only access for testing with claim documents. There is no account or claim history in the MVP.

Run the backend suite with `.venv\Scripts\python.exe -m pytest` from `backend/` and the frontend production check with `npm run build` from the repository root.
