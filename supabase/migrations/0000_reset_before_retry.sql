-- Script pembersih — HANYA dijalankan jika migration 0001 sempat gagal di tengah jalan
-- (mis. error "type already exists" tapi tabel belum terbentuk).
-- Aman dijalankan berkali-kali: setiap perintah memakai "IF EXISTS" / "CASCADE"
-- sehingga tidak akan error walau objeknya belum/tidak ada.

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists set_locations_updated_at on public.locations;
drop trigger if exists set_profiles_updated_at on public.profiles;

drop function if exists public.handle_new_user();
drop function if exists public.set_updated_at();
drop function if exists public.current_user_role();
drop function if exists public.current_user_home_base();

drop table if exists public.profiles cascade;
drop table if exists public.locations cascade;

drop type if exists public.user_role;
drop type if exists public.location_type;
