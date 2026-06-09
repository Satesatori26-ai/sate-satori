-- =============================================================
-- 0003_attendance.sql — Modul Absensi (Phase 2)
-- Tabel attendance_records + storage bucket selfies
-- =============================================================

-- 1. Enum tipe absensi
create type public.attendance_type as enum ('masuk', 'pulang');

-- 2. Tabel utama absensi
create table public.attendance_records (
  id                      uuid             primary key default gen_random_uuid(),
  user_id                 uuid             not null references public.profiles(id) on delete cascade,
  location_id             uuid             not null references public.locations(id),
  type                    public.attendance_type not null,
  recorded_at             timestamptz      not null default now(),
  device_latitude         double precision not null,
  device_longitude        double precision not null,
  selfie_path             text             not null,
  is_exception            boolean          not null default false,
  exception_reason        text,
  exception_review_status text             check (exception_review_status in ('pending','approved','rejected')),
  exception_reviewed_by   uuid             references public.profiles(id),
  exception_reviewed_at   timestamptz,
  exception_review_note   text,
  is_late                 boolean          not null default false,
  late_minutes            integer,
  created_at              timestamptz      not null default now(),
  updated_at              timestamptz      not null default now()
);

-- 3. Auto-update updated_at
create trigger set_attendance_records_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

-- 4. Index untuk performa query umum
create index ix_attendance_user_time     on public.attendance_records (user_id,    recorded_at desc);
create index ix_attendance_location_time on public.attendance_records (location_id, recorded_at desc);

-- 5. Row Level Security
alter table public.attendance_records enable row level security;

-- Crew: baca & insert record sendiri
create policy "crew_select_own_attendance"
  on public.attendance_records for select
  using (user_id = auth.uid());

create policy "crew_insert_own_attendance"
  on public.attendance_records for insert
  with check (user_id = auth.uid());

-- Kepala Toko: baca & update record crew di cabangnya
create policy "kt_select_branch_attendance"
  on public.attendance_records for select
  using (
    public.current_user_role() = 'kepala_toko'
    and exists (
      select 1 from public.profiles p
      where p.id = user_id
        and p.home_base_location_id = public.current_user_home_base()
    )
  );

create policy "kt_update_branch_attendance"
  on public.attendance_records for update
  using (
    public.current_user_role() = 'kepala_toko'
    and exists (
      select 1 from public.profiles p
      where p.id = user_id
        and p.home_base_location_id = public.current_user_home_base()
    )
  );

-- Admin: akses penuh ke semua record
create policy "admin_all_attendance"
  on public.attendance_records for all
  using (public.current_user_role() = 'admin');

-- 6. Storage bucket untuk foto selfie
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'selfies',
  'selfies',
  false,
  5242880,  -- 5 MB per file
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do nothing;

-- Storage RLS: crew hanya bisa upload ke sub-folder dengan uid-nya sendiri
create policy "selfie_crew_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'selfies'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Semua pengguna terautentikasi bisa baca (Kepala Toko/Admin butuh lihat foto)
create policy "selfie_authenticated_select"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'selfies');
