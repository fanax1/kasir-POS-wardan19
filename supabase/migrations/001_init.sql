-- Wardan POS (Warkop Andalan 19) Initial Database Schema, Atomic Transaction RPC, and RLS Policies

create extension if not exists "pgcrypto";

-- Profiles linked to Supabase Auth users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  email text not null default '',
  role text not null default 'kasir' check (role in ('owner', 'kasir')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Menu categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  urutan integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Menu items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  nama text not null,
  harga integer not null check (harga >= 0),
  is_available boolean not null default true,
  is_active boolean not null default true,
  foto_url text,
  created_at timestamptz not null default now()
);

-- Daily sequence counters in WIB (Asia/Jakarta) to prevent duplicate transaction numbers
create table if not exists public.daily_counters (
  date_key text primary key,
  last_seq integer not null default 0
);

-- Transactions header
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  nomor text not null unique,
  kasir_id uuid not null references public.profiles(id) on delete restrict,
  kasir_nama text not null,
  subtotal integer not null check (subtotal >= 0),
  diskon integer not null default 0 check (diskon >= 0),
  total integer not null check (total >= 0),
  metode_bayar text not null check (metode_bayar in ('tunai', 'qris', 'transfer')),
  uang_diterima integer not null check (uang_diterima >= 0),
  kembalian integer not null check (kembalian >= 0),
  status text not null default 'paid' check (status in ('paid', 'void')),
  void_reason text,
  voided_by uuid references public.profiles(id) on delete set null,
  voided_at timestamptz,
  created_at timestamptz not null default now()
);

-- Transaction line items with menu name and price snapshots
create table if not exists public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  nama_snapshot text not null,
  harga_snapshot integer not null check (harga_snapshot >= 0),
  qty integer not null check (qty > 0),
  catatan text not null default '',
  subtotal integer not null check (subtotal >= 0)
);

create index if not exists idx_menu_items_category on public.menu_items(category_id);
create index if not exists idx_transactions_created_at on public.transactions(created_at desc);
create index if not exists idx_transactions_kasir_id on public.transactions(kasir_id);
create index if not exists idx_transaction_items_tx on public.transaction_items(transaction_id);

-- Helper functions for RLS (SECURITY DEFINER avoids recursive RLS reads)
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner' and is_active = true
  );
$$;

-- Trigger to auto-create profile when a user registers via Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nama'), ''), split_part(coalesce(new.email, 'Pengguna'), '@', 1)),
    coalesce(new.email, ''),
    case when (new.raw_user_meta_data ->> 'role') = 'owner' then 'owner' else 'kasir' end,
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic POS transaction creation RPC (recalculates prices and totals server-side)
create or replace function public.create_pos_transaction(
  p_items jsonb,
  p_diskon integer default 0,
  p_metode_bayar text default 'tunai',
  p_uang_diterima integer default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_kasir_nama text;
  v_kasir_active boolean;
  v_item jsonb;
  v_menu record;
  v_qty integer;
  v_catatan text;
  v_line_subtotal integer;
  v_subtotal integer := 0;
  v_diskon integer := greatest(coalesce(p_diskon, 0), 0);
  v_total integer;
  v_uang integer;
  v_kembalian integer;
  v_wib_date text;
  v_seq integer;
  v_nomor text;
  v_tx_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sesi tidak valid. Silakan masuk ulang.';
  end if;

  select nama, is_active into v_kasir_nama, v_kasir_active
  from public.profiles
  where id = v_user_id;

  if v_kasir_nama is null or not v_kasir_active then
    raise exception 'Akun kasir tidak aktif.';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang tidak boleh kosong.';
  end if;

  if p_metode_bayar not in ('tunai', 'qris', 'transfer') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  -- First pass: validate items and compute server-side subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'qty')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Jumlah item harus lebih dari nol.';
    end if;

    select id, nama, harga, is_available, is_active
    into v_menu
    from public.menu_items
    where id = (v_item ->> 'menu_item_id')::uuid;

    if v_menu.id is null or not v_menu.is_active then
      raise exception 'Menu tidak ditemukan atau sudah dihapus.';
    end if;

    if not v_menu.is_available then
      raise exception 'Menu "%" sedang habis.', v_menu.nama;
    end if;

    v_subtotal := v_subtotal + (v_menu.harga * v_qty);
  end loop;

  if v_diskon > v_subtotal then
    raise exception 'Diskon tidak boleh melebihi subtotal.';
  end if;

  v_total := v_subtotal - v_diskon;

  if p_metode_bayar = 'tunai' then
    v_uang := coalesce(p_uang_diterima, 0);
    if v_uang < v_total then
      raise exception 'Uang diterima kurang dari total tagihan.';
    end if;
    v_kembalian := v_uang - v_total;
  else
    v_uang := v_total;
    v_kembalian := 0;
  end if;

  v_wib_date := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD');

  insert into public.daily_counters (date_key, last_seq)
  values (v_wib_date, 1)
  on conflict (date_key)
  do update set last_seq = public.daily_counters.last_seq + 1
  returning last_seq into v_seq;

  v_nomor := 'WRD-' || v_wib_date || '-' || lpad(v_seq::text, 4, '0');

  insert into public.transactions (
    nomor, kasir_id, kasir_nama, subtotal, diskon, total,
    metode_bayar, uang_diterima, kembalian, status
  )
  values (
    v_nomor, v_user_id, v_kasir_nama, v_subtotal, v_diskon, v_total,
    p_metode_bayar, v_uang, v_kembalian, 'paid'
  )
  returning id into v_tx_id;

  -- Second pass: insert snapshots
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'qty')::integer;
    v_catatan := coalesce(trim(v_item ->> 'catatan'), '');

    select id, nama, harga into v_menu
    from public.menu_items
    where id = (v_item ->> 'menu_item_id')::uuid;

    v_line_subtotal := v_menu.harga * v_qty;

    insert into public.transaction_items (
      transaction_id, menu_item_id, nama_snapshot, harga_snapshot,
      qty, catatan, subtotal
    )
    values (
      v_tx_id, v_menu.id, v_menu.nama, v_menu.harga,
      v_qty, v_catatan, v_line_subtotal
    );
  end loop;

  return v_tx_id;
end;
$$;

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.daily_counters enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;

-- Profiles RLS
create policy "profiles_select_self_or_owner"
  on public.profiles for select
  using (id = auth.uid() or public.is_owner());

create policy "profiles_insert_owner"
  on public.profiles for insert
  with check (public.is_owner());

create policy "profiles_update_owner"
  on public.profiles for update
  using (public.is_owner())
  with check (public.is_owner());

-- Categories RLS
create policy "categories_select_active_users"
  on public.categories for select
  using (public.is_active_user());

create policy "categories_write_owner"
  on public.categories for all
  using (public.is_owner())
  with check (public.is_owner());

-- Menu items RLS
create policy "menu_items_select_active_users"
  on public.menu_items for select
  using (public.is_active_user());

create policy "menu_items_write_owner"
  on public.menu_items for all
  using (public.is_owner())
  with check (public.is_owner());

-- Transactions RLS
create policy "transactions_select_own_or_owner"
  on public.transactions for select
  using (
    public.is_owner()
    or (kasir_id = auth.uid() and public.is_active_user())
  );

create policy "transactions_insert_own"
  on public.transactions for insert
  with check (kasir_id = auth.uid() and public.is_active_user());

create policy "transactions_update_owner"
  on public.transactions for update
  using (public.is_owner())
  with check (public.is_owner());

-- Transaction items RLS
create policy "transaction_items_select_own_or_owner"
  on public.transaction_items for select
  using (
    public.is_owner()
    or exists (
      select 1 from public.transactions t
      where t.id = transaction_id and t.kasir_id = auth.uid()
    )
  );

create policy "transaction_items_insert_own"
  on public.transaction_items for insert
  with check (
    exists (
      select 1 from public.transactions t
      where t.id = transaction_id and t.kasir_id = auth.uid()
    )
  );
