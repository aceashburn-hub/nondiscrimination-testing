-- ParityIQ schema. Plans and census live in Postgres; test results are cached
-- per run so pages load fast and the Q&A can read them.

create table if not exists irs_limits (
  plan_year int primary key,
  deferral_402g numeric not null,
  additions_415c numeric not null,
  comp_401a17 numeric not null,
  hce_comp numeric not null,
  key_officer_comp numeric not null,
  health_fsa numeric not null
);

insert into irs_limits values (2026, 24500, 72000, 360000, 160000, 235000, 3400)
on conflict (plan_year) do nothing;

create table if not exists plans (
  id text primary key,
  name text not null,
  kind text not null check (kind in ('retirement', 'health')),
  plan_year int not null references irs_limits(plan_year),
  employer text,
  type text not null,
  design text not null,
  flags jsonb not null default '{}'::jsonb,        -- safeHarbor, matchExempt, crossTested, selfInsured
  provisions jsonb not null default '[]'::jsonb,
  design_review jsonb not null default '[]'::jsonb,
  source text not null default 'user' check (source in ('sample', 'user')),
  session_id text,                                  -- visitor-added plans are scoped to a browser session
  created_at timestamptz not null default now()
);

create table if not exists census (
  plan_id text not null references plans(id) on delete cascade,
  employee_id text not null,
  row jsonb not null,
  primary key (plan_id, employee_id)
);

create table if not exists test_runs (
  id bigint generated always as identity primary key,
  plan_id text not null references plans(id) on delete cascade,
  verdict text not null,
  results jsonb not null,
  engine_version text not null,
  created_at timestamptz not null default now()
);
create index if not exists test_runs_plan on test_runs(plan_id, created_at desc);

create table if not exists ai_cache (
  key text primary key,                             -- hash of the question, scope and results
  answer text not null,
  created_at timestamptz not null default now()
);

-- Public demo: anyone may read sample plans; writes go through the server with the service key.
alter table plans enable row level security;
alter table census enable row level security;
alter table test_runs enable row level security;
alter table irs_limits enable row level security;
alter table ai_cache enable row level security;

create policy "read sample plans" on plans for select using (source = 'sample');
create policy "read sample census" on census for select using (exists (select 1 from plans p where p.id = plan_id and p.source = 'sample'));
create policy "read sample runs" on test_runs for select using (exists (select 1 from plans p where p.id = plan_id and p.source = 'sample'));
create policy "read limits" on irs_limits for select using (true);
