-- Run this whole file in Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- ───────── Profiles (role lives here) ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────── Catalogue ─────────
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  discount_percent integer not null default 0 check (discount_percent = 0 or discount_percent between 5 and 90),
  category text,
  images text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- For databases created before discounts existed
alter table public.products add column if not exists discount_percent integer not null default 0
  check (discount_percent = 0 or discount_percent between 5 and 90);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  stock integer not null default 0 check (stock >= 0),
  unique (product_id, size)
);

-- ───────── Orders ─────────
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  user_id uuid not null references auth.users(id),
  customer_name text not null,
  customer_email text not null,
  phone text not null,
  address_line text not null,
  landmark text,
  pincode text not null,
  city text not null default 'Hyderabad',
  payment_method text not null default 'cod' check (payment_method in ('cod')),
  status text not null default 'placed'
    check (status in ('placed','packed','picked_up','out_for_delivery','delivered','cancelled')),
  total numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null,
  price numeric(10,2) not null,
  quantity integer not null check (quantity > 0),
  image text
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  changed_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders(user_id, created_at desc);
create index if not exists orders_status_idx on public.orders(status, created_at desc);

-- ───────── Atomic order placement (checks + decrements stock) ─────────
create or replace function public.place_order(
  p_user uuid, p_name text, p_email text, p_phone text,
  p_address text, p_landmark text, p_pincode text, p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_order uuid;
  v_item jsonb;
  v_var record;
  v_qty int;
  v_total numeric(10,2) := 0;
begin
  insert into orders (user_id, customer_name, customer_email, phone, address_line, landmark, pincode)
  values (p_user, p_name, p_email, p_phone, p_address, p_landmark, p_pincode)
  returning id into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    select v.id, v.size, v.stock, p.name,
           round(p.price * (100 - p.discount_percent) / 100.0)::numeric(10,2) as price, -- sale price
           p.images[1] as image, p.is_active
      into v_var
      from product_variants v join products p on p.id = v.product_id
      where v.id = (v_item->>'variantId')::uuid
      for update of v;

    if not found or not v_var.is_active then
      raise exception 'ITEM_UNAVAILABLE';
    end if;
    if v_var.stock < v_qty then
      raise exception 'OUT_OF_STOCK:%:%', v_var.name, v_var.size;
    end if;

    update product_variants set stock = stock - v_qty where id = v_var.id;
    insert into order_items (order_id, variant_id, product_name, size, price, quantity, image)
    values (v_order, v_var.id, v_var.name, v_var.size, v_var.price, v_qty, v_var.image);
    v_total := v_total + v_var.price * v_qty;
  end loop;

  update orders set total = v_total where id = v_order;
  insert into order_status_history (order_id, status, changed_by) values (v_order, 'placed', p_user);
  return v_order;
end $$;

create or replace function public.restore_stock(p_order uuid) returns void
language sql security definer set search_path = public as $$
  update product_variants v set stock = v.stock + i.quantity
  from order_items i where i.order_id = p_order and i.variant_id = v.id;
$$;

revoke all on function public.place_order from public, anon, authenticated;
revoke all on function public.restore_stock from public, anon, authenticated;

-- ───────── Row Level Security ─────────
-- The NestJS backend uses the service-role key (bypasses RLS). These policies
-- only matter if the browser ever talks to Supabase tables directly.
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

create policy "own profile" on public.profiles for select using (auth.uid() = id);
create policy "public products" on public.products for select using (is_active);
create policy "public variants" on public.product_variants for select using (true);
create policy "own orders" on public.orders for select using (auth.uid() = user_id);
create policy "own order items" on public.order_items for select
  using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "own order history" on public.order_status_history for select
  using (exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));

-- ───────── Storage bucket for product photos (public read) ─────────
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- ───────── Make yourself admin (after you have signed up & verified) ─────────
-- update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'owner@example.com');
