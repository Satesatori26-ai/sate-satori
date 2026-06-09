-- Inventarisasi LENGKAP skema public yang sudah ada — read-only, tidak mengubah apa pun.

-- 1) Semua tabel di schema public beserta jumlah kolomnya
select table_name, count(*) as column_count
from information_schema.columns
where table_schema = 'public'
group by table_name
order by table_name;
