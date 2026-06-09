-- ============================================================================
-- SCRIPT GABUNGAN — jalankan SEKALI ini saja dari atas sampai bawah.
-- Berisi: (A) pembersih sisa migration gagal, (B) skema awal, (C) RLS policies.
-- Aman dijalankan di database yang sudah "kotor" (sisa percobaan sebelumnya)
-- maupun yang benar-benar kosong.
-- ============================================================================

-- ========== BAGIAN A: BERSIHKAN SISA PERCOBAAN SEBELUMNYA ==================

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists set_locations_updated_at on public.locations;
drop trigger if exists set_profiles_updated_at on public.profiles;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_admin" on public.profiles;
drop policy if exists "profiles_insert_admin" on public.profiles;
drop policy if exists "profiles_update_admin" on public.profiles;
drop policy if exists "profiles_delete_admin" on public.profiles;
drop policy if exists "profiles_select_kepala_toko_same_location" on public.profiles;
drop policy if exists "profiles_insert_kepala_toko_crew_same_location" on public.profiles;
drop policy if exists "profiles_update_kepala_toko_crew_same_location" on public.profiles;
drop policy if exists "locations_select_active_for_authenticated" on public.locations;
drop policy if exists "locations_select_admin" on public.locations;
drop policy if exists "locations_insert_admin" on public.locations;
drop policy if exists "locations_update_admin" on public.locations;
drop policy if exists "locations_delete_admin" on public.locations;

drop function if exists public.handle_new_user();
drop function if exists public.set_updated_at();
drop function if exists public.current_user_role();
drop function if exists public.current_user_home_base();

drop table if exists public.profiles cascade;
drop table if exists public.locations cascade;

drop type if exists public.user_role;
drop type if exists public.location_type;

-- ========== BAGIAN B: BUAT SKEMA DARI AWAL (isi 0001_initial_schema.sql) ====

create type public.user_role as enum ('crew', 'kepala_toko', 'admin');
create type public.location_type as enum ('cabang', 'produksi');

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type public.location_type not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters integer not null default 100,
  check_in_time time not null,
  check_out_time time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.locations is
  'Data master titik lokasi (cabang & rumah produksi) untuk validasi geofencing absensi.';
comment on column public.locations.radius_meters is
  'Radius geofence (meter) — koordinat perangkat crew harus berada dalam radius ini agar absen valid.';
comment on column public.locations.check_in_time is
  'Jam masuk standar lokasi — dasar perhitungan status tepat waktu/telat (berlaku sama untuk semua crew di lokasi ini).';

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  role public.user_role not null default 'crew',
  home_base_location_id uuid references public.locations (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Profil & peran pengguna aplikasi, terhubung 1:1 dengan auth.users milik Supabase Auth.';
comment on column public.profiles.home_base_location_id is
  'Lokasi utama (home base) pengguna — dasar penentuan status "pengecualian lokasi" saat absen di lokasi lain.';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role, home_base_location_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.raw_user_meta_data ->> 'phone',
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'crew'),
    nullif(new.raw_user_meta_data ->> 'home_base_location_id', '')::uuid
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_locations_updated_at
  before update on public.locations
  for each row execute function public.set_updated_at();

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ========== BAGIAN C: AKTIFKAN RLS & POLICIES (isi 0002_rls_policies.sql) ===

create or replace function public.current_user_role()
returns public.user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_home_base()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select home_base_location_id from public.profiles where id = auth.uid();
$$;

comment on function public.current_user_role is
  'Mengembalikan role pengguna yang sedang login. SECURITY DEFINER agar policy RLS pada tabel profiles tidak rekursif.';

alter table public.profiles enable row level security;
alter table public.locations enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles_select_admin"
  on public.profiles for select
  using (public.current_user_role() = 'admin');

create policy "profiles_insert_admin"
  on public.profiles for insert
  with check (public.current_user_role() = 'admin');

create policy "profiles_update_admin"
  on public.profiles for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "profiles_delete_admin"
  on public.profiles for delete
  using (public.current_user_role() = 'admin');

create policy "profiles_select_kepala_toko_same_location"
  on public.profiles for select
  using (
    public.current_user_role() = 'kepala_toko'
    and home_base_location_id = public.current_user_home_base()
  );

create policy "profiles_insert_kepala_toko_crew_same_location"
  on public.profiles for insert
  with check (
    public.current_user_role() = 'kepala_toko'
    and role = 'crew'
    and home_base_location_id = public.current_user_home_base()
  );

create policy "profiles_update_kepala_toko_crew_same_location"
  on public.profiles for update
  using (
    public.current_user_role() = 'kepala_toko'
    and role = 'crew'
    and home_base_location_id = public.current_user_home_base()
  )
  with check (
    public.current_user_role() = 'kepala_toko'
    and role = 'crew'
    and home_base_location_id = public.current_user_home_base()
  );

create policy "locations_select_active_for_authenticated"
  on public.locations for select
  to authenticated
  using (is_active = true);

create policy "locations_select_admin"
  on public.locations for select
  using (public.current_user_role() = 'admin');

create policy "locations_insert_admin"
  on public.locations for insert
  with check (public.current_user_role() = 'admin');

create policy "locations_update_admin"
  on public.locations for update
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "locations_delete_admin"
  on public.locations for delete
  using (public.current_user_role() = 'admin');

-- ========== SELESAI ==========================================================
-- Jika berhasil tanpa error, akan muncul "Success. No rows returned".
-- Tabel `locations` dan `profiles` akan langsung muncul di Table Editor,
-- lengkap dengan RLS aktif.
