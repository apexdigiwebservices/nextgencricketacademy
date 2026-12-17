-- Fee settings table for NextGen Cricket Academy
-- Run this once against your Supabase project.
-- After running, reload the site — getFeeSettings will read the live values.

-- ── 1. Table ──────────────────────────────────────────────────────────────────

create table if not exists academy_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

-- ── 2. Validation constraint ───────────────────────────────────────────────────
-- monthly_fee_inr must be an integer 100–100000
-- fee_cycle_days  must be an integer 7–90

alter table academy_settings
  add constraint academy_settings_valid_values check (
    (key = 'monthly_fee_inr' and (value #>> '{}')::integer between 100 and 100000)
    or
    (key = 'fee_cycle_days'  and (value #>> '{}')::integer between 7   and 90)
    or
    key not in ('monthly_fee_inr', 'fee_cycle_days')
  );

-- ── 3. Seed ───────────────────────────────────────────────────────────────────

insert into academy_settings (key, value)
values
  ('monthly_fee_inr', '2000'::jsonb),
  ('fee_cycle_days',  '30'::jsonb)
on conflict (key) do nothing;

-- ── 4. Row Level Security ─────────────────────────────────────────────────────

alter table academy_settings enable row level security;

-- Public (anon + authenticated): read the two fee keys only
create policy "public_read_fee_keys" on academy_settings
  for select
  to anon, authenticated
  using (key in ('monthly_fee_inr', 'fee_cycle_days'));

-- Admin: full write access to those two keys
-- Uses the same has_role() RPC that the rest of the app uses.
create policy "admin_write_fee_keys" on academy_settings
  for all
  to authenticated
  using  (key in ('monthly_fee_inr', 'fee_cycle_days')
          and public.has_role(auth.uid(), 'admin'))
  with check (key in ('monthly_fee_inr', 'fee_cycle_days')
              and public.has_role(auth.uid(), 'admin'));

-- ── 5. Auto-update updated_at ─────────────────────────────────────────────────

create or replace function academy_settings_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger academy_settings_updated_at
  before update on academy_settings
  for each row execute function academy_settings_set_updated_at();
