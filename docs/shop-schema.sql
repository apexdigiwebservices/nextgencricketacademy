-- NextGen Cricket Academy — Shop schema
-- Run this in the Supabase SQL editor.

-- ─── Products ────────────────────────────────────────────────────────────────

create table if not exists shop_products (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 200),
  description  text not null default '',
  price_inr    integer not null check (price_inr >= 0),
  category     text not null default '',
  image_url    text not null default '',
  in_stock     boolean not null default true,
  active       boolean not null default true,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

alter table shop_products enable row level security;

-- Public can browse active products
create policy "public read active products"
  on shop_products for select
  using (active = true);

-- Admins have full access
create policy "admin full access products"
  on shop_products for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- ─── Orders ──────────────────────────────────────────────────────────────────

create sequence if not exists shop_order_seq start with 1001;

create table if not exists shop_orders (
  id              uuid primary key default gen_random_uuid(),
  order_no        text not null unique default ('NG-' || nextval('shop_order_seq')::text),
  customer_name   text not null check (char_length(customer_name) between 1 and 200),
  phone           text not null check (char_length(phone) between 8 and 20),
  note            text not null default '' check (char_length(note) <= 500),
  items           jsonb not null default '[]'::jsonb,
  total_inr       integer not null check (total_inr >= 0),
  status          text not null default 'new'
                    check (status in ('new','confirmed','ready','completed','cancelled')),
  consent         boolean not null check (consent = true),
  payment_method  text,
  payment_status  text not null default 'unpaid'
                    check (payment_status in ('unpaid','paid','refunded')),
  seen            boolean not null default false,
  created_at      timestamptz not null default now()
);

alter table shop_orders enable row level security;

-- No public SELECT — orders are private
-- Admins can read and update
create policy "admin select orders"
  on shop_orders for select
  using (public.has_role(auth.uid(), 'admin'));

create policy "admin update orders"
  on shop_orders for update
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Inserts only via service-role (server function), never directly from client
-- (No insert policy — service role bypasses RLS)

-- Prevent non-admins from changing status/payment fields via update
create or replace function protect_order_status_fields()
returns trigger language plpgsql security definer as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    if new.status <> old.status
       or new.payment_status <> old.payment_status
       or new.payment_method is distinct from old.payment_method then
      raise exception 'Only admins may change order status or payment fields';
    end if;
  end if;
  return new;
end;
$$;

create trigger enforce_order_status_protection
  before update on shop_orders
  for each row execute function protect_order_status_fields();

-- ─── Storage bucket ──────────────────────────────────────────────────────────

-- Run this in the Supabase dashboard Storage section, or via the API.
-- Creates a public-read bucket named "shop" for product images.
--
-- insert into storage.buckets (id, name, public)
-- values ('shop', 'shop', true)
-- on conflict (id) do nothing;
--
-- Storage policies (run if bucket already exists):

-- Public read on the shop bucket
create policy "public read shop images"
  on storage.objects for select
  using (bucket_id = 'shop');

-- Admin write on the shop bucket
create policy "admin write shop images"
  on storage.objects for insert
  with check (bucket_id = 'shop' and public.has_role(auth.uid(), 'admin'));

create policy "admin update shop images"
  on storage.objects for update
  using (bucket_id = 'shop' and public.has_role(auth.uid(), 'admin'));

create policy "admin delete shop images"
  on storage.objects for delete
  using (bucket_id = 'shop' and public.has_role(auth.uid(), 'admin'));
