# Plan: Sate Satori — Aplikasi Monitoring Absensi & Operasional Multi-Cabang

> Source PRD: `prd-sate-satori-attendance-monitoring.md`

## Architectural decisions

Durable decisions that apply across all phases:

- **Stack**: Next.js (App Router) sebagai satu aplikasi web/PWA yang melayani seluruh role (crew, Kepala Toko, Admin Pusat) — di-deploy ke Vercel. Backend & data layer menggunakan Supabase (Postgres, Auth, Storage, Realtime).
- **Routes**:
  - `/login` — autentikasi (semua role)
  - `/absen` — layar check-in/out untuk crew (halaman utama saat login sebagai crew)
  - `/riwayat` — riwayat absensi pribadi crew
  - `/dashboard` — ringkasan monitoring untuk manajemen (Kepala Toko: terbatas pada cabangnya; Admin Pusat: seluruh cabang)
  - `/dashboard/lokasi` — kelola data master lokasi (Admin Pusat)
  - `/dashboard/crew` — kelola akun crew & Kepala Toko
  - `/dashboard/review/lokasi` — antrian review pengecualian lokasi
  - `/dashboard/review/keterlambatan` — antrian review laporan keterlambatan
  - `/dashboard/pelanggaran` — pencatatan pelanggaran manual & rekap denda (Fase 2)
  - `/dashboard/checklist` — checklist SOP opening/closing (Fase 3)
  - `/dashboard/penjualan` — laporan penjualan harian (Fase 3)
  - `/dashboard/laporan` — laporan & export lintas-cabang
- **Schema (Supabase/Postgres) — model kunci**:
  - `profiles` (1:1 dengan `auth.users`): role (`crew` / `kepala_toko` / `admin`), `home_base_location_id`, data identitas (nama, no. HP)
  - `locations`: nama, tipe (`cabang` / `produksi`), koordinat GPS (lat/lng), radius geofence, jam masuk standar, jam tutup standar, status aktif
  - `attendance_records`: `user_id`, `location_id`, tipe (`masuk` / `pulang`), `recorded_at` (timestamp server), koordinat GPS perangkat, URL foto selfie, flag `is_exception` + `exception_reason` + status review pengecualian, flag `is_late` + jumlah menit telat
  - `late_reports`: relasi ke `attendance_records`, alasan, URL foto bukti, status review (`pending`/`approved`/`rejected`), pereview & catatan
  - `fine_rules` (Fase 2): kategori pelanggaran, kondisi/ambang batas, nominal atau persentase denda — dapat dikonfigurasi Admin Pusat
  - `violations` (Fase 2): `user_id`, kategori, tanggal, nominal, pencatat, catatan, URL bukti opsional
  - `payroll_recaps` (Fase 2, dapat berupa view teragregasi): rekap denda per crew per periode penggajian
  - `checklist_submissions` (Fase 3): `location_id`, tipe (`opening`/`closing`), tanggal, item-item (jsonb berisi status centang + URL foto bukti), pengisi, status
  - `sales_reports` (Fase 3): `location_id`, tanggal, total pendapatan, catatan kejadian, pengisi
- **Autentikasi & otorisasi**: Supabase Auth (login dengan kredensial yang dibuatkan Admin/Kepala Toko — tanpa self-registration). Cakupan akses (role & cabang) ditegakkan melalui Row Level Security (RLS) di level database: Crew hanya melihat data miliknya sendiri, Kepala Toko dibatasi pada `location_id` yang menjadi tanggung jawabnya, Admin Pusat tanpa pembatasan cabang.
- **Integrasi pihak ketiga & batasannya**: Supabase (Auth, Postgres DB, Storage untuk foto selfie/bukti, Realtime untuk live dashboard), Vercel (hosting & deployment), Browser Geolocation API & `getUserMedia` (kamera) via secure context (HTTPS). Tidak ada integrasi POS/marketplace/WhatsApp/email (lihat Out of Scope di PRD).
- **Waktu & integritas data**: seluruh timestamp absensi & aksi penting diambil dari waktu server (Supabase), bukan dari perangkat pengguna, untuk mencegah manipulasi.

---

## Phase 1: Fondasi — Auth, Profil & Data Master Lokasi

**User stories**: 1, 11, 12, 21, 22, 24

### What to build

Alur ujung-ke-ujung paling dasar yang menjadi fondasi seluruh sistem: Admin Pusat dapat login ke dashboard, mendaftarkan titik lokasi (nama, tipe, koordinat GPS, radius geofence, jam kerja standar), dan mendaftarkan akun crew (nama, no. HP, role, home base) beserta Kepala Toko. Crew yang didaftarkan dapat login (menggunakan kredensial yang dikirimkan) dan melihat profil pribadinya beserta lokasi home base yang ditugaskan kepadanya. Kepala Toko dapat login dan melihat daftar crew di cabangnya.

Slice ini mendemonstrasikan keseluruhan rantai: skema database + RLS dasar (role & cakupan cabang) + autentikasi Supabase + UI dashboard Admin/Kepala Toko + UI profil crew — meskipun belum ada fitur absensi sungguhan.

### Acceptance criteria

- [ ] Admin Pusat dapat login dan mengakses dashboard dengan akses penuh ke semua data
- [ ] Admin Pusat dapat menambah, mengedit, menonaktifkan titik lokasi (termasuk koordinat, radius, dan jam kerja standar) dan perubahan tersimpan di database
- [ ] Admin Pusat (atau Kepala Toko untuk cabangnya) dapat mendaftarkan akun crew baru (termasuk menetapkan home base) dan kredensial login dapat dikirimkan ke crew tersebut
- [ ] Crew dapat login menggunakan kredensial yang diberikan dan melihat halaman profil berisi data dirinya & lokasi home base yang ditugaskan
- [ ] Kepala Toko dapat login dan melihat daftar crew yang berada di cabang yang dikelolanya saja (tidak melihat data cabang lain) — RLS membuktikan pembatasan ini di level database, bukan hanya di UI
- [ ] Admin Pusat dapat melihat & mengelola seluruh user lintas-cabang tanpa batasan

---

## Phase 2: Absen di Home Base (GPS + Selfie)

**User stories**: 2, 3, 6, 7, 13

### What to build

Alur absensi inti untuk kondisi paling umum: crew berada di lokasi home base-nya. Crew membuka layar `/absen`, mengizinkan akses GPS & kamera, sistem mendeteksi bahwa posisi crew berada dalam radius home base-nya, crew mengambil selfie, lalu submit. Record absen masuk/pulang tersimpan dengan timestamp server, koordinat, dan URL foto. Crew dapat melihat riwayat absensinya sendiri di `/riwayat`. Kepala Toko dapat melihat status kehadiran crew di cabangnya secara real-time di dashboard (siapa sudah/belum absen).

Slice ini membuktikan keseluruhan jalur teknis tersulit (akses kamera & GPS browser, validasi geofence, upload file ke Storage, pencatatan timestamp server) dalam skenario paling sederhana, sebelum menambah kompleksitas pemilihan lokasi alternatif di fase berikutnya.

### Acceptance criteria

- [ ] Crew dapat melakukan absen masuk dan absen pulang dari layar `/absen`, dengan permintaan izin GPS & kamera yang jelas
- [ ] Sistem memvalidasi bahwa koordinat GPS perangkat berada dalam radius geofence home base crew sebelum mengizinkan submit; jika di luar radius semua lokasi terdaftar, sistem menampilkan pesan error yang jelas dan tidak menyimpan record
- [ ] Setiap absen mewajibkan pengambilan foto selfie yang tersimpan ke Storage dan tertaut ke record absensi
- [ ] Record absensi tersimpan dengan timestamp dari server (bukan jam perangkat), koordinat GPS, lokasi, tipe (masuk/pulang), dan URL foto
- [ ] Crew dapat melihat riwayat absensi pribadinya (tanggal, jam, lokasi, status) di halaman `/riwayat`
- [ ] Kepala Toko dapat melihat status kehadiran real-time crew di cabangnya (sudah/belum absen) di dashboard

---

## Phase 3: Absen Lintas-Lokasi + Review Pengecualian

**User stories**: 4, 9, 14

### What to build

Memperluas alur absensi untuk skenario inti yang menjadi alasan utama proyek ini dibangun: crew yang ditugaskan ke lokasi selain home base-nya (termasuk rumah produksi). Crew dapat memilih salah satu dari 5 lokasi terdaftar dan mengisi keterangan/alasan singkat jika lokasi tersebut bukan home base-nya. Record ini ditandai sebagai "pengecualian lokasi". Kepala Toko/Admin Pusat memiliki antrian review (`/dashboard/review/lokasi`) untuk meninjau pengecualian beserta alasan & foto buktinya, lalu menandainya "wajar"/"tidak wajar" dengan catatan opsional — bersifat post-hoc, tidak memblokir absensi crew.

### Acceptance criteria

- [ ] Saat absen, crew dapat memilih lokasi selain home base-nya dari daftar 5 lokasi terdaftar
- [ ] Jika crew memilih lokasi non-home-base, sistem mewajibkan pengisian keterangan/alasan sebelum submit dapat dilakukan
- [ ] Record absen di lokasi non-home-base otomatis ditandai sebagai "pengecualian lokasi" dan tidak menghambat/menunda proses absen crew (tetap tersimpan langsung)
- [ ] Kepala Toko (untuk cabangnya) dan Admin Pusat (lintas-cabang) dapat melihat daftar pengecualian lokasi yang menunggu review, lengkap dengan alasan & foto crew
- [ ] Kepala Toko/Admin Pusat dapat menandai sebuah pengecualian sebagai "wajar" atau "tidak wajar" beserta catatan opsional, dan status ini tersimpan & terlihat di laporan terkait

---

## Phase 4: Lapor Keterlambatan Terintegrasi

**User stories**: 5, 10, 15

### What to build

Menambahkan deteksi keterlambatan otomatis ke alur absen yang sudah ada: saat timestamp absen melewati jam masuk standar lokasi (dari data master Fase 1), sistem otomatis menampilkan form wajib (alasan + lampiran foto bukti) sebagai bagian dari alur submit absen yang sama — bukan menu terpisah. Submission ini terhubung ke record absensi terkait dan masuk antrian review (`/dashboard/review/keterlambatan`) bagi Kepala Toko/SPV, yang dapat memberi keputusan diterima/ditolak beserta catatan. Crew dapat melihat status laporannya.

### Acceptance criteria

- [ ] Sistem secara otomatis mendeteksi keterlambatan dengan membandingkan timestamp absen terhadap jam masuk standar lokasi tempat crew tercatat absen
- [ ] Saat terdeteksi telat, form lapor keterlambatan (alasan wajib + foto bukti wajib) muncul otomatis sebagai bagian dari alur submit absen — crew tidak dapat menyelesaikan proses absen tanpa mengisinya
- [ ] Laporan keterlambatan tersimpan terhubung langsung ke record absensi yang sama (bukan entitas terpisah yang berdiri sendiri)
- [ ] Kepala Toko/SPV dapat melihat antrian laporan keterlambatan yang menunggu review beserta alasan & foto bukti, dan dapat memutuskan diterima/ditolak beserta catatan
- [ ] Crew dapat melihat status laporan keterlambatannya sendiri (menunggu/diterima/ditolak beserta catatan reviewer) di riwayat absensinya

---

## Phase 5: Notifikasi & Dashboard Monitoring Real-time

**User stories**: 8, 19, 25, 26, 31

### What to build

Melengkapi nilai inti "monitoring" dari aplikasi ini: dashboard ringkasan lintas-cabang untuk Admin Pusat (status kehadiran hari ini, jumlah pengecualian & laporan telat yang menunggu review) yang diperbarui secara real-time (memanfaatkan Supabase Realtime), serta sistem push notification in-app untuk kejadian-kejadian penting — crew yang belum absen mendekati/melewati jam masuk, dan adanya pengecualian lokasi/laporan telat baru yang menunggu review. Juga memastikan pesan error koneksi yang jelas ditampilkan di seluruh alur saat aplikasi gagal terhubung ke server (karena tidak ada mode offline).

### Acceptance criteria

- [ ] Admin Pusat memiliki dashboard ringkasan yang menampilkan status operasional lintas-cabang secara real-time (status kehadiran hari ini, jumlah item menunggu review) tanpa perlu me-refresh halaman secara manual
- [ ] Crew menerima push notification in-app saat mendekati/melewati jam masuk dan belum melakukan absen
- [ ] Kepala Toko/Admin Pusat menerima push notification in-app saat ada pengecualian lokasi atau laporan keterlambatan baru yang masuk antrian review
- [ ] Seluruh layar yang membutuhkan koneksi (terutama alur absen) menampilkan pesan error yang jelas dan dapat dipahami pengguna saat koneksi internet terputus atau gagal
- [ ] Setiap aksi signifikan (absen, review, perubahan data master) tercatat dengan timestamp & identitas pelaku sehingga dapat ditelusuri (audit trail dasar tersedia, dapat dilihat minimal oleh Admin Pusat)

---

## Phase 6: Perhitungan Denda Keterlambatan Otomatis

**User stories**: 27 (sebagian — konfigurasi aturan denda terkait keterlambatan)

### What to build

Membangun mesin perhitungan denda otomatis berbasis data absensi yang sudah terkumpul dari fase-fase sebelumnya. Admin Pusat dapat mengatur parameter aturan denda keterlambatan (ambang batas menit & nominal, sesuai tabel SOP namun dapat dikonfigurasi). Sistem secara otomatis menghitung & mencatat denda untuk setiap record absen yang terlambat berdasarkan aturan yang berlaku saat kejadian terjadi. Hasil perhitungan terlihat di riwayat crew dan di tampilan ringkas Kepala Toko/Admin.

### Acceptance criteria

- [ ] Admin Pusat dapat mengatur & mengubah aturan denda keterlambatan (ambang batas waktu dan nominal terkait) melalui dashboard
- [ ] Sistem secara otomatis menghitung nominal denda untuk setiap record absen yang terdeteksi telat, berdasarkan aturan yang berlaku, tanpa input manual
- [ ] Perhitungan denda menyimpan referensi ke aturan yang dipakai saat kejadian terjadi (sehingga perubahan aturan di masa depan tidak mengubah catatan historis)
- [ ] Crew dapat melihat rincian denda keterlambatan yang dikenakan kepadanya di riwayat pribadinya
- [ ] Kepala Toko/Admin Pusat dapat melihat ringkasan denda keterlambatan otomatis per crew dalam rentang waktu tertentu

---

## Phase 7: Pencatatan Pelanggaran Manual & Rekap Payroll

**User stories**: 16, 20, 28

### What to build

Melengkapi sisi "hybrid" dari sistem denda: Kepala Toko/SPV dapat mencatat pelanggaran non-absensi (seragam, neon box, stok kosong, merokok, tidak masuk tanpa kabar, dll — sesuai kategori tabel SOP) melalui form manual, termasuk representasi untuk kategori yang berupa potongan persentase gaji. Sistem menggabungkan seluruh denda (otomatis dari Fase 6 + manual) menjadi rekap per crew per periode penggajian, yang dapat dilihat Kepala Toko (cabangnya) dan di-export oleh Admin Pusat (PDF/Excel, lintas-cabang) untuk diserahkan ke bagian payroll.

### Acceptance criteria

- [ ] Kepala Toko/SPV dapat mencatat pelanggaran non-absensi melalui form yang mencakup kategori sesuai tabel pelanggaran SOP, tanggal kejadian, dan catatan/bukti opsional
- [ ] Sistem dapat merepresentasikan baik denda nominal tetap maupun potongan berbasis persentase gaji dalam satu model data yang konsisten
- [ ] Sistem menghasilkan rekap gabungan (denda otomatis + pelanggaran manual) per crew untuk periode penggajian tertentu (mis. bulanan), dengan rincian per kategori & tanggal
- [ ] Kepala Toko dapat melihat rekap denda untuk crew di cabangnya; Admin Pusat dapat melihat & memfilter rekap lintas-cabang
- [ ] Admin Pusat dapat meng-export rekap denda per periode dalam format siap pakai (PDF dan/atau Excel)

---

## Phase 8: Checklist SOP Opening/Closing

**User stories**: 17, 19

### What to build

Mendigitalkan proses checklist harian dari bagian C SOP. Kepala Toko mengisi checklist opening (sebelum buka) dan closing (sebelum tutup) di `/dashboard/checklist`, mencentang setiap item (absensi crew, pengecekan peralatan, kebersihan, bahan baku, status marketplace, form stok, laporan penjualan, keamanan outlet) dan melampirkan foto bukti opsional untuk item kritis. Admin Pusat & SPV dapat melihat status checklist seluruh cabang secara real-time (belum/sedang/selesai/terlambat), dan menerima notifikasi saat checklist mendekati batas waktu namun belum diselesaikan.

### Acceptance criteria

- [ ] Kepala Toko dapat mengisi & menyimpan checklist opening dan checklist closing secara terpisah, dengan item-item sesuai daftar pada SOP bagian C
- [ ] Untuk item yang ditandai kritis, Kepala Toko dapat melampirkan foto bukti sebagai bagian dari pengisian checklist
- [ ] Admin Pusat & SPV dapat melihat status pengisian checklist seluruh cabang secara real-time, dengan status yang membedakan: belum dimulai / sedang diisi / selesai / terlambat
- [ ] Sistem mengirimkan push notification kepada Kepala Toko saat mendekati batas waktu pengisian checklist dan checklist belum diselesaikan
- [ ] Riwayat pengisian checklist tersimpan dan dapat ditelusuri kembali (siapa mengisi, kapan, status apa) untuk keperluan evaluasi

---

## Phase 9: Laporan Penjualan & Pelaporan Lintas-Cabang

**User stories**: 18, 29

### What to build

Melengkapi alur operasional harian dengan input rekap penjualan, dan menutup keseluruhan sistem dengan kemampuan pelaporan agregat lintas-cabang. Kepala Toko menginput rekap penjualan harian (total pendapatan & catatan kejadian penting) di `/dashboard/penjualan`. Admin Pusat dapat mengakses `/dashboard/laporan` untuk melihat & meng-export laporan agregat lintas-cabang yang menggabungkan data dari seluruh modul (kehadiran, kepatuhan checklist, penjualan, pelanggaran) untuk rentang waktu tertentu — menjadi pelengkap akhir dari visi "monitoring" menyeluruh yang menjadi tujuan proyek ini.

### Acceptance criteria

- [ ] Kepala Toko dapat menginput & menyimpan rekap penjualan harian (total pendapatan, catatan kejadian penting) untuk cabangnya
- [ ] Riwayat laporan penjualan harian per cabang dapat dilihat kembali oleh Kepala Toko (cabangnya) dan Admin Pusat (lintas-cabang)
- [ ] Admin Pusat dapat melihat laporan agregat lintas-cabang yang menggabungkan data kehadiran, kepatuhan checklist, penjualan, dan pelanggaran untuk rentang waktu yang dipilih
- [ ] Admin Pusat dapat meng-export laporan agregat lintas-cabang dalam format siap pakai (PDF dan/atau Excel)
- [ ] Laporan dapat difilter setidaknya berdasarkan rentang tanggal dan cabang
