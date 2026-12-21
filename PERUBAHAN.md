# Perubahan berbanding `index_planner.html` asal

Fail asal masih disimpan di `_dev/index_asal.html` sebagai rujukan.

## Kekal sama
Semua fungsi asal masih ada dan berfungsi:
- **Bacaan data:** takwim, CME dan cuti umum dibaca terus dari Google Sheet yang sama melalui gviz JSONP. Format `Date(...)` dan `dd/mm/yyyy` disokong.
- **Padanan header:** lajur dikenal pasti ikut nama header. Timeout ditetapkan 15 saat.
- **Data dan muat semula:** data terakhir disimpan dalam cache browser. Auto-refresh setiap 3 minit.
- **Paparan:** kalendar bulanan dan senarai, penapis kategori, dan modal butiran.
- **Kawalan:** swipe, kekunci anak panah, dan butang Google Calendar.

## Struktur
- Satu fail HTML dipecah kepada `index.html`, `css/` (3 fail) dan `js/` (14 fail). Semuanya masih `<script src>` biasa, tanpa build step.
- Semua tetapan dikumpul dalam `js/config.js`.

## Reka bentuk
- Wajah baharu yang lebih rata dan profesional:
  - Font IBM Plex Sans, warna navy `#123a5e`.
  - Garisan 1px dan sudut kecil.
  - Warna kategori lembut, dipakai pada bar atau titik sahaja.
  - Tiada gradient, emoji atau kesan kabur.
- **Navigasi 4 tab:** Hari Ini, Kalendar, Unit dan Tetapan. Di phone, tab berada di bawah skrin. Di desktop, tab berada dalam header. Butang back di phone berfungsi.
- **Cuti umum:** dipaparkan sebagai baris bergaris merah. Cuti "belum disahkan" bergaris putus-putus.

## Ciri baharu
- **Kalendar:**
  - Jalur bulan Jan hingga Dis dengan bilangan aktiviti setiap bulan.
  - Panel tepi di desktop: Akan datang, Perlu perhatian, dan ringkasan kategori.
  - Penapis kategori dan paparan pilihan diingati.
- **Pilih nama staf** daripada tab `Staf`. Staf diminta pilih kali pertama buka, dan boleh tukar dalam Tetapan.
- **Cuti staf** dari sheet berasingan:
  - Julat tarikh dipecah kepada hari bekerja sahaja, dan cuti separuh hari disokong.
  - Kursus atau tugas luar dibezakan daripada cuti.
  - Cuti Sakit dan Cuti Kecemasan dipaparkan sebagai "Cuti".
  - Lajur Catatan tak dibaca langsung.
- **Amaran Ketua Unit:** kalau ≥30% staf bercuti pada hari ada CME atau mesyuarat, amaran dipaparkan di Kalendar, Unit dan modal butiran.
- **Tugasan khas:**
  - Admin isi tugasan dan muat naik jemputan (PDF/JPG/PNG) melalui panel admin yang dilindungi PIN. Backend guna Google Apps Script.
  - Staf nampak tugasan sendiri, boleh buka lampiran, dan boleh tambah ke Google Calendar.
- **Hari Ini:**
  - Navigasi semalam dan esok, notis cuti sendiri dan cuti umum.
  - Tugasan saya, aktiviti unit, jadual *Minggu ini*, dan tugasan akan datang.
- **Unit:**
  - Navigasi tarikh.
  - Statistik: aktif, anggaran hadir, bercuti, berkursus.
  - Aktiviti, tugasan khas, jadual *Minggu ini di unit* dengan bilangan bercuti setiap hari, dan senarai yang bercuti.
- **PWA:** boleh pasang di skrin utama. Service worker cache fail planner sahaja (network-first), dan data Google tak pernah di-cache.
- **Cetak A4 landskap** untuk kalendar bulan.
- **Mesej yang jelas** bila sambungan gagal, tab tiada, atau header tak sepadan, bukan kalendar kosong.
- **Mod demo** `?demo=1`, dengan pilihan tarikh dan senario ujian.

## Pembaikan pepijat
- **Lajur Catatan CME:** carian lajur "catatan" dalam tab CME tersilap tangkap lajur "Catatan Takwim". Sekarang padanan nama tepat diutamakan.
- **Tab tiada:** bila nama tab tiada, gviz pulangkan tab pertama, jadi data Takwim tersilap dibaca sebagai CME atau cuti umum. Sekarang header setiap tab disemak dulu.
- **Tarikh tak wujud:** tarikh seperti 31/02 tak lagi bertukar senyap menjadi 3 Mac.

## Belum dibuat (KIV)
- **Jadual kawasan klinikal** (Wad Paeds & O&G, WHU, CDC, CDRC). Kad kawasan dalam paparan Unit akan muncul sendiri bila `CONFIG.TUGASAN.SHEET_ID` diisi.
