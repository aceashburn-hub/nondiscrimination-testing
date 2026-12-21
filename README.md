# ParityIQ

Nondiscrimination testing for 401(k) and health plans. ParityIQ runs IRS and fairness tests on a plan's census, shows which plans fail and by how much, prices the corrective options, and answers questions in plain English.

This is a portfolio demo on 10 synthetic sample plans (5 retirement, 5 health). It is not legal or tax advice.

## What it does

| Page | What you see |
|---|---|
| `/` | Landing page with a live preview driven by the real engine |
| `/app` | Overview: KPIs, margin to limit per plan, verdicts, searchable plan table |
| `/app/plans/[id]` | Plan report: every test, HCE vs NHCE rates, four-fifths screens, design review, what-if builder, advisor |
| `/app/compare` | Every plan against every test in one matrix |
| `/app/tests` | Test library: legal basis, formula and pass rule for each test, plus the 2026 IRS limits |
| `/app/ask` | Questions on all plans or one plan, answered by Claude from computed results |
| `/app/add` | Upload a census CSV, run all tests in the browser, optionally save |
| `/app/documents` | Downloadable plan summaries, census files and the answer key |

## Architecture

```
engine/        Pure TypeScript test engine (no I/O). Runs on the server, in the browser and in tests.
  tests/       One TestDefinition per test: retirement.ts, health.ts, fairness.ts
  registry.ts  The list of tests that run
  limits.ts    IRS limits by plan year
lib/
  data.ts      Plans from Supabase when configured, else bundled sample JSON in data/plans
  advisor.ts   Deterministic, census-priced fixes for each failing test (PLAYBOOK)
  ai.ts        Claude advisor memo and Q&A. Sees computed results only, never the census
  whatif.ts    Census levers for what-if scenarios
content/       Test descriptions shown in the library (JSON)
supabase/      Database schema (migrations)
```

The engine is checked against the sample answer key: `npm test` runs 87 expected results across the 10 plans.

## Making changes

- **Add a test:** write a `TestDefinition` in `engine/tests/`, add it to `engine/registry.ts`, add its description to `content/tests.json`, and optionally a fix to `PLAYBOOK` in `lib/advisor.ts`.
- **New plan year:** add a row to `LIMITS` in `engine/limits.ts`.
- **Colors and type:** edit the variables at the top of `app/globals.css`.
- **Demo documents:** put files in `public/documents/` and list them in `content/documents.json`.
- **Navigation:** edit `NAV` in `components/AppShell.tsx`.
- **AI model or effort:** `MEMO` (advisor, Claude Opus 5.5) and `ASK` (questions, Claude Haiku 5.5 at low effort) in `lib/ai.ts`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine vs answer key
```

Every environment variable is optional (see `.env.example`):

| Variable | Without it |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Uses bundled sample data; Add plan runs tests but cannot save |
| `ANTHROPIC_API_KEY` | Advisor shows an engine-written memo; Ask is switched off |

## Database

1. Create a Supabase project, then run `supabase/migrations/001_init.sql` in its SQL editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then `npm run seed:supabase` to load the sample plans.

## Deploy

Import the repository in Vercel, add the environment variables above, and deploy. No build settings are needed.
