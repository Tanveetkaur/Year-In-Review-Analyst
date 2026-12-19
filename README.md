# Year-in-Review Analyst

Evidence-linked, privacy-aware year-in-review analysis built with Next.js and Gemini. Upload journals, calendars, CSVs, and docs; get cited Patterns, Turning Points, and Blind Spots, ask and challenge conclusions, build a Year-Ahead Plan, and share a story that deterministically excludes private files.

## Run locally

Requires Node.js 20.9+ (22 recommended).

```bash
npm install
cp .env.example .env.local   # then set GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

On Windows PowerShell use `npm.cmd` if script execution is blocked.

Other scripts: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

## API key handling

The key is read **only on the server** (`lib/ai/secrets.ts`) and is never sent to the browser, logged, or baked into the Docker image. `.env.local` is git-ignored.

Resolution order:

1. `GEMINI_API_KEY` environment variable (local `.env.local`, or a secret injected by Cloud Run).
2. Google Cloud **Secret Manager** at runtime, if `GEMINI_SECRET_NAME` is set to
   `projects/<PROJECT_ID>/secrets/gemini-api-key/versions/latest` (uses Application Default Credentials).

## Deploy to Cloud Run with Secret Manager

Replace `PROJECT_ID` and `REGION`. Run `gcloud help <command>` first if a flag differs in your version.

```bash
# 1. Store the key in Secret Manager (paste the key when prompted via stdin)
gcloud secrets create gemini-api-key --replication-policy=automatic --project=PROJECT_ID
printf '%s' "YOUR_KEY" | gcloud secrets versions add gemini-api-key --data-file=- --project=PROJECT_ID

# 2. Let the Cloud Run runtime service account read only this secret
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor" --project=PROJECT_ID

# 3. Deploy from this repo, mounting the secret as GEMINI_API_KEY
gcloud run deploy year-in-review-analyst --source . --region=REGION --project=PROJECT_ID \
  --set-secrets=GEMINI_API_KEY=gemini-api-key:latest --allow-unauthenticated
```

To use runtime lookup instead of injection, deploy with
`--set-env-vars=GEMINI_SECRET_NAME=projects/PROJECT_ID/secrets/gemini-api-key/versions/latest`.

Restrict public access with `--no-allow-unauthenticated` if the app should not be open to everyone, since each request spends your Gemini quota.
