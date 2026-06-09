-- Fase 1: Row Level Security — menegakkan 3 level akses (crew, kepala_toko, admin)
-- di level database, bukan hanya di UI. Lihat PRD bagian "Roles & Akses".

-- 1) Helper functions (security definer agar tidak terjadi rekursi RLS) --------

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

-- 2) Aktifkan RLS ---------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.locations enable row level security;

-- 3) Kebijakan untuk tabel profiles ----------------------------------------------

-- Setiap pengguna boleh melihat profilnya sendiri
create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

-- Admin Pusat: akses penuh (lihat & kelola semua profil lintas-cabang)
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

-- Kepala Toko: hanya boleh melihat & mendaftarkan crew di cabang (home base) miliknya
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

-- 4) Kebijakan untuk tabel locations ----------------------------------------------

-- Semua pengguna yang sudah login boleh melihat lokasi aktif
-- (crew butuh ini untuk memilih lokasi saat absen; kepala toko & admin untuk konteks umum)
create policy "locations_select_active_for_authenticated"
  on public.locations for select
  to authenticated
  using (is_active = true);

-- Admin Pusat: akses penuh untuk kelola data master lokasi (termasuk yang nonaktif)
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
