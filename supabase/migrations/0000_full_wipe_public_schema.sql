-- ============================================================================
-- PEMBERSIH TOTAL schema "public" — menghapus SEMUA tabel, fungsi, dan tipe
-- custom (enum) yang ada di sana, apa pun namanya. Dipakai karena schema
-- "public" saat ini berisi skema 18-tabel yang TIDAK terkait proyek Sate
-- Satori (dikonfirmasi oleh pemilik project), sehingga kita mulai bersih.
--
-- AMAN: hanya menyentuh schema "public" milik aplikasi kita — tidak menyentuh
-- schema "auth", "storage", "realtime", dll milik Supabase sendiri.
-- ============================================================================

-- 1) Hapus semua tabel di schema public (CASCADE otomatis ikut menghapus
--    policy, trigger, foreign key, dan dependensi lain yang menempel)
do $$
declare r record;
begin
  for r in (select tablename from pg_tables where schemaname = 'public')
  loop
    execute format('drop table if exists public.%I cascade', r.tablename);
  end loop;
end $$;

-- 2) Hapus semua fungsi custom di schema public
do $$
declare r record;
begin
  for r in (
    select p.proname, pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  )
  loop
    execute format('drop function if exists public.%I(%s) cascade', r.proname, r.args);
  end loop;
end $$;

-- 3) Hapus semua tipe custom (enum / composite) di schema public
do $$
declare r record;
begin
  for r in (
    select t.typname
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typtype in ('e','c')         -- e = enum, c = composite
      and t.typname not like '\_%'        -- lewati tipe array bawaan (_nama)
  )
  loop
    execute format('drop type if exists public.%I cascade', r.typname);
  end loop;
end $$;

-- ========== VERIFIKASI: harus menampilkan 0 baris untuk ketiganya ==========
select 'tables' as kind, tablename as name from pg_tables where schemaname = 'public'
union all
select 'functions', p.proname from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
union all
select 'types', t.typname from pg_type t
  join pg_namespace n on n.oid = t.typnamespace
  where n.nspname = 'public' and t.typtype in ('e','c') and t.typname not like '\_%';
