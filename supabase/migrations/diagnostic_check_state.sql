-- Cek kondisi database saat ini — tidak mengubah apa pun, hanya membaca.
select
  (select string_agg(typname, ', ') from pg_type
     where typname in ('user_role','location_type') and typnamespace = 'public'::regnamespace
  ) as enum_types_exist,
  (select string_agg(tablename, ', ') from pg_tables
     where schemaname = 'public' and tablename in ('locations','profiles')
  ) as tables_exist,
  (select string_agg(proname, ', ') from pg_proc
     join pg_namespace n on n.oid = pronamespace
     where n.nspname = 'public'
       and proname in ('handle_new_user','set_updated_at','current_user_role','current_user_home_base')
  ) as functions_exist;
