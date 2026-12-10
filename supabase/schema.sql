-- Skema Database paiizenn untuk Supabase

create extension if not exists "pgcrypto";

-- 1. Tabel Settings
create table if not exists settings (
  key text primary key,
  value text not null default ''
);

-- 2. Tabel Packages
create table if not exists packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Video',
  description text not null default '',
  price integer check (price >= 0),
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  sort int not null default 0,
  features text[] not null default '{}',
  is_popular boolean not null default false
);

-- 3. Tabel Orders
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer text not null,
  package_id uuid,
  package_name text not null,
  unit_price integer,
  qty int not null check (qty between 1 and 100),
  total integer,
  needs_confirmation boolean not null,
  ref_link text,
  notes text,
  payment_proof text,
  customer_phone text,
  addons jsonb,
  final_file_link text,
  payment_status text not null default 'belum_bayar' check (payment_status in ('belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak')),
  payment_verified_at timestamptz,
  payment_verified_by uuid references auth.users(id) on delete set null,
  payment_note text,
  status text not null default 'baru' check (status in ('baru', 'diproses', 'selesai', 'dibatalkan'))
);

create index if not exists orders_payment_status_idx on orders(payment_status);

-- 4. Tabel Admins (menghubungkan ke auth.users)
create table if not exists admins (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor'))
);

-- 5. Helper Functions
create or replace function is_admin() 
returns boolean 
language sql 
security invoker 
set search_path = public, auth as $
  select exists(select 1 from admins where user_id = auth.uid())
$$;

create or replace function is_owner() 
returns boolean 
language sql 
security definer 
set search_path = public 
stable as $$
  select exists(select 1 from admins where user_id = auth.uid() and role = 'owner')
$$;

-- 6. Enable Row Level Security (RLS)
alter table settings enable row level security;
alter table packages enable row level security;
alter table orders enable row level security;
alter table admins enable row level security;

-- 7. Policies (idempotent with DROP IF EXISTS)
drop policy if exists s_read on settings;
create policy s_read on settings for select using (true);

drop policy if exists s_write on settings;
drop policy if exists s_insert on settings;
drop policy if exists s_update on settings;
drop policy if exists s_delete on settings;

create policy s_insert on settings for insert with check (is_admin());
create policy s_update on settings for update using (is_admin()) with check (is_admin());
create policy s_delete on settings for delete using (is_admin());

drop policy if exists p_read on packages;
create policy p_read on packages for select using (status = 'active' or is_admin());

drop policy if exists p_write on packages;
create policy p_write on packages for insert with check (is_admin());

drop policy if exists p_upd on packages;
create policy p_upd on packages for update using (is_admin()) with check (is_admin());

drop policy if exists p_del on packages;
create policy p_del on packages for delete using (is_owner());

drop policy if exists o_read on orders;
create policy o_read on orders for select using (is_admin());

drop policy if exists o_upd on orders;
create policy o_upd on orders for update using (is_admin()) with check (is_admin());

drop policy if exists o_del on orders;
create policy o_del on orders for delete using (is_owner());

drop policy if exists a_self on admins;
create policy a_self on admins for select using (user_id = (select auth.uid()));

-- Pesanan publik dimasukkan lewat /api/orders (service role, harga dihitung di server).

-- 8. Default Data (ON CONFLICT DO NOTHING)
insert into settings (key, value) values
  ('brand', 'paiizenn'),
  ('tagline', 'Jasa Edit Kreatif'),
  ('hero_title', 'Edit video dan visual yang terasa dari masa depan'),
  ('hero_desc', 'Kirim bahan mentahmu, kami rapikan jadi karya siap unggah.'),
  ('cta', 'Pesan sekarang'),
  ('whatsapp', '6288242311963'),
  ('wa_template', 'Halo admin paiizenn, saya {nama} ingin memesan {paket} x{jumlah}. Total: {total}. Link/referensi: {link}. Catatan: {catatan}'),
  ('footer', '© paiizenn. Semua hak dilindungi.'),
  ('accent', '#22d3ee'),
  ('announcement', ''),
  ('bank_bca', 'BCA 1234-5678-90 a.n PAIIZENN Creative'),
  ('bank_dana', 'DANA / QRIS 0882-4231-1963 a.n PAIIZENN'),
  ('qris_note', 'Kirimkan struk / screenshot m-Banking agar pesanan langsung kami verifikasi.')
on conflict (key) do nothing;

insert into packages (name, category, description, price, sort, is_popular) values
  ('1 video', 'Video', 'Edit untuk 1 video', 5000, 1, true),
  ('Kolaborasi 2 orang', 'Video', 'Edit video kolaborasi 2 orang', 8000, 2, true),
  ('Kolaborasi 3 orang', 'Video', 'Edit video kolaborasi 3 orang', 11000, 3, true),
  ('Kolaborasi 4 orang', 'Video', 'Edit video kolaborasi 4 orang', 13000, 4, true),
  ('Kolaborasi 5 orang', 'Video', 'Edit video kolaborasi 5 orang', 15000, 5, true),
  ('HD Foto', 'Foto', 'Peningkatan kualitas foto', null, 6, false),
  ('Desain/Edit Logo', 'Desain', 'Desain atau edit logo', null, 7, true)
on conflict do nothing;

-- 9. Setup Admin Pertama:
-- Buat user di Supabase Dashboard (Authentication -> Users -> Add user), lalu jalankan:
-- insert into admins (user_id, role) values ('<UUID-USER-DARI-SUPABASE>', 'owner');
