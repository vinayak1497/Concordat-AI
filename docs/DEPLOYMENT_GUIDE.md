# Deployment

```mermaid
flowchart LR
  Main[GitHub main] --> V[Vercel / frontend]
  Main --> R[Render Free / backend Dockerfile]
  V --> R
  R --> S[Supabase PostgreSQL, Auth, Storage and Queues]
```

The existing Vercel project builds from `frontend`. The existing Render web service builds from `backend`. Both follow main. Supabase migrations are applied explicitly. From the repository root use `supabase link --project-ref songeztbcaqgifqluyzp`, inspect `supabase db push --linked --dry-run`, then run `supabase db push --linked`. Use `/ready` for API and database readiness.

Only publishable configuration belongs in Vercel. The helper `python scripts/public_env.py --vercel --api https://concordat-ai-api.onrender.com` sets those values. The Render backend needs the database connection, server-side Supabase credentials and explicit CORS origins. Restrict the Supabase Auth callback to the frontend origin. Add cloud integrations on the backend using the environment names in the example file.

Render Free can sleep. Uploaded jobs remain in PostgreSQL, and an approved analyst processes the next job on demand. The free deployment has no independent continuously running worker.
