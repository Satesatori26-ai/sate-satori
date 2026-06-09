-- Fase 1: skema dasar — peran pengguna, data master lokasi, dan profil pengguna
-- Lihat plans/plan-attendance-monitoring.md > "Architectural decisions" untuk konteks rancangan.

-- 1) Enum peran & tipe lokasi --------------------------------------------------

create type public.user_role as enum ('crew', 'kepala_toko', 'admin');
create type public.location_type as enum ('cabang', 'produksi');

-- 2) Tabel data master lokasi (5 titik: 4 cabang + 1 produksi, dapat ditambah Admin) -

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type public.location_type not null,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters integer not null default 100,
  -- Jam kerja standar lokasi (sesuai SOP: jam masuk = 30 menit sebelum jam buka)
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

-- 3) Tabel profil pengguna (1:1 dengan auth.users) -----------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  role public.user_role not null default 'crew',
  -- Lokasi utama (home base) crew/kepala toko. Admin Pusat tidak terikat satu lokasi (nullable).
  home_base_location_id uuid references public.locations (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Profil & peran pengguna aplikasi, terhubung 1:1 dengan auth.users milik Supabase Auth.';
comment on column public.profiles.home_base_location_id is
  'Lokasi utama (home base) pengguna — dasar penentuan status "pengecualian lokasi" saat absen di lokasi lain.';

-- 4) Trigger: otomatis buat baris profil saat akun auth.users baru dibuat ------
--    (Admin/Kepala Toko membuat akun crew lewat dashboard; metadata berisi nama & peran)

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

-- 5) updated_at otomatis --------------------------------------------------------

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
