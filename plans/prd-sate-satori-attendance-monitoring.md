## Problem Statement

Sate Satori memiliki 4 cabang outlet dan 1 lokasi rumah produksi. Saat ini proses absensi crew dilakukan secara manual/terpisah per lokasi, dan setiap crew biasanya hanya tercatat absen di satu tempat (cabang home base-nya). Masalahnya, dalam praktik operasional, crew sering ditugaskan ke lokasi lain — termasuk ke rumah produksi — namun sistem absensi yang ada tidak mengakomodasi hal ini, sehingga:

- Manajemen tidak punya cara yang konsisten untuk memvalidasi & memantau kehadiran crew lintas-lokasi (4 cabang + produksi).
- Tidak ada catatan terpusat yang menunjukkan siapa hadir di mana, kapan, dan apakah penugasan lintas-lokasi tersebut wajar.
- SOP-OPS-01 (Opening & Closing Outlet) mengatur banyak proses operasional harian (absensi, checklist kebersihan/stok/peralatan, laporan penjualan, serta sistem pelanggaran & denda termasuk keterlambatan) yang seluruhnya masih berjalan manual — sulit dipantau secara real-time oleh manajemen pusat yang membawahi 4 cabang sekaligus.

Akibatnya, pemantauan kehadiran dan kepatuhan terhadap SOP menjadi reaktif (baru ketahuan saat masalah sudah terjadi), dan perhitungan pelanggaran/denda untuk penggajian dilakukan manual sehingga rawan selisih dan memakan waktu.

## Solution

Membangun aplikasi monitoring operasional Sate Satori yang terdiri dari:

1. **Mobile app untuk crew** — digunakan untuk absen masuk/pulang dengan validasi lokasi (GPS geofencing + foto selfie) terhadap salah satu dari 5 titik lokasi terdaftar (4 cabang + 1 rumah produksi), termasuk alur pelaporan keterlambatan yang terintegrasi langsung ke proses absen.

2. **Web dashboard untuk manajemen** (Kepala Toko & Admin Pusat) — digunakan untuk mengelola data master (lokasi, crew, jadwal kerja), memantau kehadiran & pengecualian lokasi secara real-time, mengisi checklist SOP opening/closing, mencatat pelanggaran, merekap laporan penjualan harian, serta menghasilkan rekap denda per periode penggajian yang siap di-export.

Sistem ini secara langsung mengatasi masalah inti — memungkinkan crew absen secara sah di lokasi manapun yang relevan dengan penugasan hariannya (termasuk rumah produksi), sambil tetap memberi manajemen visibilitas & kontrol atas pola perpindahan lokasi tersebut melalui mekanisme review pasca-absen (post-hoc review).

Pembangunan dilakukan bertahap (phased): dimulai dari modul absensi & validasi lokasi (masalah paling mendesak), lalu menyusul modul pelanggaran/denda, dan terakhir modul checklist SOP & laporan penjualan — sesuai prioritas yang telah disepakati.

## User Stories

### Crew

1. Sebagai crew, saya ingin login ke aplikasi (web/PWA di HP saya) menggunakan kredensial yang diberikan Admin/Kepala Toko, sehingga saya bisa mengakses fitur absensi.
2. Sebagai crew, saya ingin melakukan absen masuk dengan membuka kamera untuk selfie dan mengizinkan akses GPS, sehingga kehadiran saya tervalidasi secara lokasi dan visual.
3. Sebagai crew, saya ingin sistem otomatis mendeteksi lokasi terdekat dari 5 titik terdaftar (4 cabang + produksi) berdasarkan GPS saya, sehingga saya tidak perlu memilih manual jika saya berada di home base saya.
4. Sebagai crew, jika saya berada di lokasi yang BUKAN home base saya (misal ditugaskan ke rumah produksi), saya ingin bisa memilih lokasi tersebut secara manual dan mengisi keterangan singkat alasan saya berada di sana, sehingga absensi saya tetap tercatat sah dan transparan.
5. Sebagai crew, jika saya absen melewati jam masuk standar lokasi, saya ingin sistem otomatis menampilkan form "lapor keterlambatan" yang mewajibkan saya mengisi alasan dan melampirkan foto bukti, sehingga laporan keterlambatan saya langsung tercatat sesuai kebijakan SOP (maks. 30 menit setelah jam masuk).
6. Sebagai crew, saya ingin melakukan absen pulang dengan cara yang sama (lokasi + selfie), sehingga jam pulang saya juga tercatat.
7. Sebagai crew, saya ingin melihat riwayat absensi saya sendiri (tanggal, jam masuk/pulang, lokasi, status tepat waktu/telat, status laporan keterlambatan), sehingga saya bisa memantau rekam jejak kehadiran saya.
8. Sebagai crew, saya ingin menerima notifikasi pengingat jika mendekati/melewati jam masuk dan saya belum absen, sehingga saya tidak lupa melakukan absensi.
9. Sebagai crew, saya ingin mendapat pesan error yang jelas jika GPS saya berada di luar radius semua lokasi terdaftar (misalnya "Anda tidak berada di sekitar lokasi manapun yang terdaftar — hubungi Kepala Toko"), sehingga saya tahu kenapa absen saya gagal dan apa yang harus dilakukan.
10. Sebagai crew, saya ingin melihat status pengajuan laporan keterlambatan saya (menunggu review / diterima / ditolak beserta catatan dari Kepala Toko), sehingga saya tahu hasil tinjauannya.

### Kepala Toko

11. Sebagai Kepala Toko, saya ingin login ke web dashboard dengan akses terbatas pada cabang yang saya kelola, sehingga saya bisa fokus memantau & mengelola crew di cabang saya.
12. Sebagai Kepala Toko, saya ingin mendaftarkan crew baru di cabang saya (nama, no. HP, role, home base) dan sistem mengirimkan kredensial login ke mereka, sehingga onboarding crew baru lebih cepat dan terdokumentasi.
13. Sebagai Kepala Toko, saya ingin melihat status kehadiran seluruh crew di cabang saya secara real-time (siapa sudah absen, siapa belum, siapa telat), sehingga saya bisa segera menindaklanjuti jika ada yang belum hadir mendekati jam operasional.
14. Sebagai Kepala Toko, saya ingin meninjau (review) catatan absensi crew yang dilakukan di lokasi selain home base mereka — termasuk alasan yang diisi crew dan foto buktinya — lalu menandainya sebagai "wajar" atau "tidak wajar" beserta catatan, sehingga pola perpindahan lokasi tetap terkontrol meski tidak butuh persetujuan di muka.
15. Sebagai Kepala Toko, saya ingin meninjau laporan keterlambatan yang masuk dari crew (alasan + foto bukti) dan memberi keputusan (diterima/ditolak) beserta catatan, sehingga keputusan terkait pelanggaran keterlambatan bisa diambil dengan informasi yang lengkap.
16. Sebagai Kepala Toko, saya ingin mencatat pelanggaran non-absensi (tidak pakai seragam, merokok, stok kosong, tidak menyalakan neon box, dll — sesuai tabel pelanggaran SOP) melalui form input manual, sehingga semua pelanggaran terdokumentasi di satu tempat untuk keperluan evaluasi & penggajian.
17. Sebagai Kepala Toko, saya ingin mengisi checklist SOP opening (pada saat membuka outlet) dan checklist closing (pada saat menutup outlet) beserta lampiran foto bukti untuk item kritis, sehingga kepatuhan terhadap SOP harian terdokumentasi secara digital.
18. Sebagai Kepala Toko, saya ingin menginput rekap penjualan harian (total pendapatan & catatan kejadian penting) sesuai SOP B.7, sehingga laporan harian ke manajemen tercatat rapi dalam sistem.
19. Sebagai Kepala Toko, saya ingin menerima notifikasi jika checklist opening/closing mendekati batas waktu dan belum diisi, sehingga saya tidak lupa menyelesaikannya tepat waktu.
20. Sebagai Kepala Toko, saya ingin melihat laporan rekap kehadiran, pelanggaran, dan denda untuk crew di cabang saya dalam rentang waktu tertentu, sehingga saya punya bahan evaluasi rutin untuk tim saya.

### Admin / Manajemen Pusat

21. Sebagai Admin Pusat, saya ingin login dengan akses penuh ke seluruh cabang dan rumah produksi, sehingga saya bisa memantau dan mengelola operasional secara menyeluruh.
22. Sebagai Admin Pusat, saya ingin menambah, mengedit, atau menonaktifkan titik lokasi (cabang/produksi) — termasuk koordinat GPS dan radius geofence-nya — melalui dashboard, sehingga saya bisa menyesuaikan master data lokasi tanpa bergantung pada update aplikasi (misalnya saat membuka cabang baru atau memindahkan rumah produksi).
23. Sebagai Admin Pusat, saya ingin mengatur jadwal kerja standar (jam masuk & jam buka/tutup) untuk setiap lokasi, sehingga sistem bisa menghitung keterlambatan secara otomatis berdasarkan jadwal yang relevan untuk masing-masing lokasi.
24. Sebagai Admin Pusat, saya ingin mengelola akun seluruh user (crew, Kepala Toko) di semua cabang — termasuk membuat, mengedit, menonaktifkan, dan memindahkan home base seorang crew, sehingga struktur organisasi dapat selalu mutakhir di dalam sistem.
25. Sebagai Admin Pusat, saya ingin melihat dashboard ringkasan lintas-cabang (status kehadiran hari ini, jumlah pengecualian lokasi yang menunggu review, status checklist SOP per cabang, dll), sehingga saya punya gambaran operasional menyeluruh dalam satu layar.
26. Sebagai Admin Pusat, saya ingin menerima notifikasi untuk kejadian penting lintas-cabang (pengecualian lokasi yang belum direview > X jam, crew yang berulang kali telat, dll), sehingga saya bisa mengambil tindakan secara proaktif.
27. Sebagai Admin Pusat, saya ingin mengatur parameter aturan denda (nominal denda untuk tiap kategori pelanggaran sesuai tabel SOP, ambang batas waktu keterlambatan, dll), sehingga aturan dapat disesuaikan jika kebijakan perusahaan berubah tanpa perlu mengubah kode aplikasi.
28. Sebagai Admin Pusat, saya ingin melihat & meng-export rekap pelanggaran dan denda per crew per periode penggajian (bulanan) dalam format siap pakai (PDF/Excel), sehingga proses penggajian oleh bagian keuangan menjadi lebih cepat dan akurat.
29. Sebagai Admin Pusat, saya ingin melihat & meng-export laporan agregat lintas-cabang (kehadiran, kepatuhan checklist SOP, penjualan harian, pelanggaran) untuk rentang waktu tertentu, sehingga saya bisa melakukan evaluasi kinerja antar-cabang.

### Lintas peran (sistem)

30. Sebagai pengguna (crew/Kepala Toko/Admin), saya ingin sistem mencatat setiap aksi penting (absen, review pengecualian, pencatatan pelanggaran, perubahan data master) dengan jejak waktu & pelaku, sehingga ada audit trail yang bisa ditelusuri jika terjadi perselisihan data.
31. Sebagai pengguna, saya ingin sistem menampilkan pesan error yang jelas saat gagal terkoneksi ke internet (mengingat tidak ada mode offline), sehingga saya tahu harus menunggu sinyal kembali sebelum bisa absen.

## Implementation Decisions

### Arsitektur & Platform
- **Satu aplikasi web Next.js (PWA)** untuk seluruh role — crew mengakses alur absensi & riwayat pribadi melalui browser di HP (dapat "diinstal" sebagai PWA agar pengalamannya menyerupai aplikasi native, dengan akses kamera untuk selfie & GPS lewat Web API browser modern), sementara Kepala Toko & Admin Pusat mengakses dashboard manajemen melalui antarmuka yang sama dari layar yang lebih besar (komputer/tablet). Pendekatan satu codebase ini menyederhanakan pengembangan & deployment dibanding membangun aplikasi mobile native terpisah, dan menghindari proses publikasi ke Play Store/App Store.
- **Frontend**: Next.js (React) — di-deploy ke **Vercel**.
- **Backend & database**: **Supabase** — menyediakan database (Postgres), autentikasi pengguna, penyimpanan file (untuk foto selfie & bukti checklist/pelanggaran), serta API real-time. Pemilihan ini menghindari kebutuhan mengelola infrastruktur server sendiri di tahap awal dan terintegrasi baik dengan ekosistem Next.js.
- **Akses lokasi & kamera**: memanfaatkan Geolocation API dan getUserMedia (kamera) bawaan browser — perlu memastikan app berjalan di atas HTTPS (otomatis disediakan Vercel) karena kedua API ini mensyaratkan secure context.
- Tidak ada dukungan mode offline; semua aksi (terutama absensi) membutuhkan koneksi internet aktif untuk validasi GPS real-time, upload foto, dan pencatatan timestamp dari server (mencegah manipulasi waktu lokal perangkat). Timestamp diambil dari server Supabase, bukan jam perangkat crew.

### Modul Absensi & Validasi Lokasi (Fase 1 — MVP)
- **Master data lokasi**: 5 titik tetap saat ini (4 cabang + 1 rumah produksi), masing-masing memiliki nama, koordinat GPS (lat/long), dan radius geofence — dapat ditambah/diedit/dinonaktifkan oleh Admin Pusat melalui dashboard tanpa perlu update aplikasi.
- **Home base crew**: setiap crew memiliki satu lokasi utama (assigned home base) yang ditetapkan saat registrasi dan dapat diubah oleh Admin Pusat/Kepala Toko.
- **Validasi kehadiran**: kombinasi GPS geofencing (koordinat perangkat harus berada dalam radius lokasi yang dipilih) DAN foto selfie wajib pada setiap aksi absen masuk maupun pulang.
- **Tidak ada face recognition otomatis** — foto selfie disimpan sebagai bukti visual untuk pengecekan manual oleh Kepala Toko/Admin jika dicurigai ada kejanggalan.
- **Absen di lokasi non-home-base**: crew dapat memilih salah satu dari 5 lokasi terdaftar (selain home base-nya) saat melakukan absen, dengan kewajiban mengisi keterangan/alasan singkat. Record ini ditandai sebagai "pengecualian lokasi" dan masuk antrian review.
- **Review pengecualian lokasi**: bersifat post-hoc (bukan pre-approval) — Kepala Toko/Admin Pusat meninjau record pengecualian beserta alasan & buktinya, kemudian menandainya "wajar"/"tidak wajar" dengan catatan opsional. Status review ini tidak menghalangi absensi crew (tidak memblokir proses), hanya menjadi bagian dari laporan & evaluasi.
- **Jadwal kerja**: ditentukan per lokasi (bukan per individu crew) — setiap lokasi memiliki jam masuk standar (sesuai SOP: 30 menit sebelum jam buka) dan jam tutup standar yang dikelola oleh Admin Pusat. Status tepat-waktu/telat dihitung berdasarkan jadwal lokasi tempat crew tercatat absen.
- **Lapor keterlambatan terintegrasi**: jika timestamp absen melewati jam masuk standar lokasi, sistem otomatis memunculkan form wajib (alasan + lampiran foto bukti) sebagai bagian dari alur absen yang sama — bukan fitur terpisah. Submission ini terhubung langsung ke record absensi tersebut dan masuk antrian review Kepala Toko/SPV (status: menunggu/diterima/ditolak + catatan).
- **Riwayat absensi**: crew dapat melihat riwayat pribadi; Kepala Toko & Admin dapat melihat riwayat seluruh crew sesuai cakupan akses mereka.

### Modul Pelanggaran & Denda (Fase 2)
- **Perhitungan denda keterlambatan**: dihitung otomatis oleh sistem berdasarkan selisih waktu antara jam absen aktual dan jam masuk standar lokasi, mengikuti aturan dari tabel SOP (>15 menit = Rp10.000, >30 menit = Rp20.000) — nominal & ambang batas dapat dikonfigurasi oleh Admin Pusat agar fleksibel terhadap perubahan kebijakan.
- **Pencatatan pelanggaran non-absensi**: dilakukan secara manual oleh Kepala Toko/SPV melalui form "catat pelanggaran" yang mencakup kategori-kategori sesuai tabel pelanggaran SOP (seragam, neon box, stok kosong, merokok, tidak masuk tanpa kabar, tidak jalankan SOP, tidak lapor stok/kas, dll), beserta nominal denda/sanksi yang berlaku (sebagian berupa potongan persentase gaji, perlu direpresentasikan berbeda dari denda nominal tetap).
- **Rekap per periode penggajian**: sistem mengagregasi seluruh denda (otomatis + manual) per crew per periode (bulanan, dapat disesuaikan), dengan breakdown per kategori pelanggaran dan tanggal kejadian.
- **Export**: Admin Pusat dapat meng-export rekap dalam format siap pakai (PDF dan/atau Excel) untuk diserahkan ke bagian payroll/keuangan — sistem berfungsi sebagai sumber data terpercaya, bukan pemroses gaji itu sendiri (tidak ada integrasi langsung ke sistem payroll).

### Modul Checklist SOP & Laporan Penjualan (Fase 3)
- **Checklist opening/closing**: diisi oleh Kepala Toko, terdiri dari item-item sesuai bagian C SOP (absensi crew, pengecekan peralatan, kebersihan outlet, pengecekan bahan baku, status marketplace aktif/nonaktif, form stok harian, laporan penjualan, keamanan outlet terkunci). Setiap item dapat dicentang dan untuk item kritis (kebersihan, stok, keamanan) dapat dilampiri foto bukti opsional.
- **Visibilitas status checklist**: Admin Pusat dan SPV dapat melihat status checklist seluruh cabang secara real-time (status: belum dimulai / sedang diisi / selesai / terlambat berdasarkan batas waktu).
- **Laporan penjualan harian**: diinput manual oleh Kepala Toko (total pendapatan + catatan kejadian penting seperti komplain/insiden, sesuai SOP B.7). Tidak ada integrasi otomatis dengan sistem POS/kasir di fase ini — keputusan ini diambil untuk menghindari ketergantungan pada API pihak ketiga yang belum tentu tersedia/seragam di semua cabang.

### Roles & Akses
Tiga level akses:
1. **Crew**: hanya dapat mengakses tampilan absensi (via browser/PWA di HP) — absen, lapor keterlambatan, lihat riwayat pribadi.
2. **Kepala Toko**: akses web dashboard terbatas pada cabang yang dikelolanya — kelola crew cabangnya, review pengecualian lokasi & laporan keterlambatan, isi checklist SOP, input laporan penjualan, catat pelanggaran manual, lihat laporan cabangnya.
3. **Admin/Manajemen Pusat** (mencakup peran SPV/Manager Operasional sesuai kebutuhan struktur organisasi riil): akses penuh ke seluruh cabang & rumah produksi — kelola master data lokasi & jadwal, kelola seluruh user, atur parameter denda, lihat & export seluruh laporan lintas-cabang.

### Registrasi & Onboarding User
- Akun crew didaftarkan secara manual oleh Admin Pusat atau Kepala Toko melalui dashboard (input nama, no. HP, role, home base), kemudian sistem mengirimkan kredensial login ke crew yang bersangkutan.
- Tidak ada alur self-registration untuk crew.

### Notifikasi
- Push notification in-app (bukan WhatsApp/email) untuk kejadian-kejadian berikut:
  - Crew belum melakukan absen mendekati/melewati jam masuk standar lokasinya.
  - Checklist opening/closing mendekati batas waktu dan belum diisi.
  - Ada record pengecualian lokasi atau laporan keterlambatan baru yang menunggu review.

### Audit Trail & Keamanan Data
- Setiap aksi signifikan (absen, perubahan data master, review pengecualian, pencatatan pelanggaran, perubahan parameter denda) dicatat dengan jejak waktu (timestamp server) dan identitas pelaku, untuk mendukung ketertelusuran jika terjadi perselisihan (mis. terkait perhitungan denda).
- Timestamp absensi diambil dari waktu server (bukan waktu perangkat crew) untuk mencegah manipulasi.

## Out of Scope

- **Face recognition / pencocokan wajah otomatis** untuk validasi absensi — foto selfie hanya berfungsi sebagai bukti visual yang dicek manual bila diperlukan.
- **Mode offline** — aplikasi mengasumsikan koneksi internet aktif setiap kali crew melakukan absensi; tidak ada penyimpanan lokal & sinkronisasi belakangan.
- **Integrasi otomatis dengan sistem POS/kasir atau marketplace** (GoFood, GrabFood, ShopeeFood) — laporan penjualan & status marketplace tetap dikelola/dilaporkan secara manual oleh Kepala Toko di dalam sistem ini.
- **Integrasi WhatsApp Business API / email** untuk notifikasi — seluruh notifikasi pada fase-fase awal cukup berbentuk push notification in-app.
- **Modul payroll / penggajian** — sistem hanya menghasilkan rekap denda & pelanggaran sebagai sumber data; proses penghitungan & pencairan gaji tetap dilakukan di luar sistem oleh bagian keuangan.
- **Self-registration crew** — seluruh akun dibuat manual oleh Admin Pusat/Kepala Toko.
- **Manajemen jadwal/shift per individu** — jadwal kerja ditentukan secara seragam per lokasi, bukan per crew.
- **Pre-approval lokasi sebelum absen** — sistem menggunakan mekanisme review pasca-absen (post-hoc), bukan persetujuan di muka yang dapat menghambat penugasan mendadak.

## Further Notes

- **Fase pengembangan yang disepakati**:
  1. **Fase 1 (MVP)**: Modul absensi + validasi lokasi (GPS geofencing + selfie) + lapor keterlambatan terintegrasi. Tujuannya menyelesaikan masalah inti (crew dengan tempat absen berbeda, kebutuhan absen di lokasi produksi) secepat mungkin agar dapat segera diuji di lapangan.
  2. **Fase 2**: Modul pelanggaran & denda (perhitungan otomatis untuk keterlambatan, input manual untuk kategori lain) beserta rekap siap-export untuk payroll.
  3. **Fase 3**: Modul checklist SOP opening/closing dan laporan penjualan harian.
- **Dokumen referensi proses bisnis**: SOP-OPS-01 "Opening & Closing Outlet" milik Sate Satori (berlaku sejak Juni 2026) — mencakup SOP opening, SOP closing, checklist harian, ketentuan umum, tabel pelanggaran & denda, serta kebijakan keterlambatan. Seluruh aturan bisnis dalam PRD ini (jam masuk = 30 menit sebelum buka, nominal denda, kategori pelanggaran, kewajiban lapor telat maks. 30 menit) bersumber dari dokumen tersebut.
- **Stack teknis yang dipilih**: Next.js (frontend, di-deploy ke Vercel) + Supabase (database, autentikasi, file storage untuk foto). Aplikasi dibangun sebagai satu PWA yang melayani seluruh role (crew, Kepala Toko, Admin Pusat) — bukan aplikasi mobile native terpisah — sehingga cukup satu codebase & satu alur deployment.
- **Pertanyaan terbuka untuk tahap perencanaan teknis berikutnya**:
  - Berapa radius geofence yang ideal untuk tiap lokasi (perlu survei kondisi fisik tiap titik — apakah berdekatan dengan lokasi lain yang berpotensi tumpang tindih radius)?
  - Bagaimana representasi "potongan gaji 10%" (pelanggaran kategori "tidak masuk tanpa kabar") dalam sistem rekap denda yang sebagian besar bersifat nominal tetap?
  - Apakah peran SPV/Manager Operasional perlu dipisahkan dari Admin Pusat di fase mendatang, tergantung perkembangan struktur organisasi?
  - Siapa yang akan bertanggung jawab menyediakan & memperbarui koordinat GPS yang akurat untuk tiap lokasi (termasuk saat penambahan cabang baru)?
  - Perlu dipastikan kompatibilitas akses kamera (getUserMedia) & GPS (Geolocation API) di browser HP yang umum dipakai crew (terutama Android/Chrome) — termasuk pengalaman "install sebagai PWA" agar mendekati pengalaman aplikasi native.
  - Perlu konfirmasi dukungan push notification untuk PWA di browser/perangkat yang dipakai crew (dukungan Web Push pada iOS Safari relatif baru & punya batasan dibanding Android) — bisa memengaruhi keandalan fitur notifikasi pengingat absen.
