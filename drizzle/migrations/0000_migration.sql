create type public.app_role as enum ('admin', 'moderator', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text not null,
  phone text,
  email text,
  joined_on date not null default current_date,
  last_paid_on date,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.students to authenticated;
grant all on public.students to service_role;
alter table public.students enable row level security;
create policy "Student reads own" on public.students for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));
create policy "Student creates own" on public.students for insert to authenticated with check (auth.uid() = user_id);
create policy "Admin updates" on public.students for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.trial_bookings (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  age int not null,
  preferred_date date not null,
  message text,
  status text not null default 'upcoming',
  created_at timestamptz not null default now()
);
grant select, update on public.trial_bookings to authenticated;
grant all on public.trial_bookings to service_role;
alter table public.trial_bookings enable row level security;
create policy "Admin reads trials" on public.trial_bookings for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admin updates trials" on public.trial_bookings for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));