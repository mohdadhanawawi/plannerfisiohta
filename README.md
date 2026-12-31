# Planner Unit Fisioterapi HTA

Planner web untuk Unit Fisioterapi, Hospital Tunku Azizah. Planner ni papar takwim unit, CME, cuti umum WP Kuala Lumpur, cuti staf dan tugasan khas.

Semua data dibaca terus daripada Google Sheet. Bila sheet dikemas kini, planner turut berubah dalam masa lebih kurang 3 minit, tanpa perlu deploy semula.

- **Kod:** HTML, CSS dan JavaScript biasa sahaja. Tiada build step dan tiada install.
- **Staf:** buka di phone guna browser biasa. Tak perlu log masuk Google.
- **Pasang sebagai app:** boleh pasang di skrin utama phone (PWA).

---

## 1. Deploy

### Netlify (paling mudah)
1. Log masuk ke https://app.netlify.com.
2. Pergi ke **Sites**, kemudian heret (drag and drop) **seluruh folder projek** ke kotak "Deploy manually".
3. Untuk kemas kini kod, heret folder yang sama ke **Deploys** dalam site tersebut.

### GitHub Pages
1. Pergi ke repo `plannerfisiohta`, kemudian **Settings → Pages**.
2. Untuk Source, pilih **Deploy from a branch**. Untuk Branch, pilih `main` / `(root)`.
3. Planner akan keluar di `https://mohdadhanawawi.github.io/plannerfisiohta/`.

> Folder `_dev/` (skrip ujian) dan `mock/` (data demo) tak mengganggu planner sebenar. Kalau nak, dua folder ni boleh dibuang dari folder yang di-deploy.

### Buka terus dari folder
Klik dua kali `index.html` dan planner akan jalan. Cuma PWA (pasang di skrin utama dan buka tanpa internet) hanya berfungsi bila planner di-deploy ke `https://`.

---

## 2. Tetapan (`js/config.js`)

Hanya fail ni yang perlu disentuh.

| Tetapan | Maksud |
|---|---|
| `TAKWIM.SHEET_ID` | ID Google Sheet takwim, iaitu bahagian antara `/d/` dan `/edit` dalam URL sheet |
| `TAKWIM.TAB`, `TAB_CME`, `TAB_CUTI_UMUM`, `TAB_STAF` | Nama tab. Mesti **sama tepat** dengan nama tab dalam sheet |
| `TAKWIM.CME_RANGE` | `A4:H`, sebab header tab CME berada di baris 4 |
| `CUTI_STAF.SHEET_ID` / `TAB` / `RANGE` | Rekod cuti staf: tab `CUTI` dalam sheet takwim, julat `A4:F`. Biar `SHEET_ID` kosong `""` untuk matikan modul cuti |
| `CUTI_STAF.SEMBUNYI_JENIS` | Jenis cuti yang dipaparkan sebagai "Cuti" sahaja |
| `TUGASAN_KHAS.API_URL` | URL web app Apps Script. Rujuk `apps-script/PASANG.md` |
| `ROSTER` | Jadual kawasan klinikal (sheet roster, tab JADUAL): Carta Penggunaan Masa, waktu rehat dan penyelia |
| `AMBANG_CUTI_PERATUS` | Peratus staf bercuti (default 30) yang mencetuskan amaran bila hari tu ada CME atau mesyuarat |
| `REFRESH_MIN` | Selang masa (minit) planner semak data baharu |

### Tahun baharu
1. Dalam Google Sheet, cipta tab baharu, contohnya `Takwim 2028`, `CME 2028` dan `Cuti Umum WP KL 2028`.
2. Tukar nama tab dalam `config.js` kepada nama baharu tu.
3. Deploy semula. Ini satu-satunya masa deploy semula diperlukan.

---

## 3. Perkongsian Google Sheet

Setiap sheet yang dibaca oleh planner mesti dikongsi dengan tetapan **Share → General access → Anyone with the link → Viewer**.

Planner baca sheet tanpa log masuk. Kalau sheet dikunci, planner akan papar "Tiada sambungan".

> **⚠ Privasi.** "Anyone with the link" bermakna sesiapa yang ada link boleh baca **seluruh sheet**, termasuk lajur yang planner tak paparkan.
> - **Jangan tulis sebab cuti** (contohnya sakit apa, urusan apa) dalam sheet cuti. Planner tak baca lajur Catatan, tapi data tu tetap terdedah dalam sheet.
> - Jangan masukkan nombor IC, nombor telefon peribadi atau maklumat pesakit dalam mana-mana sheet yang dikongsi.

---

## 4. Struktur setiap tab

Header mesti berada di **baris 1**, kecuali tab CME. Nama lajur tak sensitif huruf besar atau kecil, dan susunan lajur tak penting. Planner cari lajur ikut nama header.

Tarikh boleh dalam format tarikh Google Sheet atau teks `dd/mm/yyyy`.

### `Takwim 2027`
| Lajur | Wajib | Nota |
|---|---|---|
| Tarikh | ✓ | |
| Aktiviti | ✓ | |
| Kategori | | Kategori ditentukan ikut perkataan dalam lajur ni: *CME*, *Mesyuarat*, *Kursus/Latihan/Bengkel*, *Sambutan/Sosial/Majlis*, *Kluster*. Selain tu dikira Lain-lain |
| Masa | | Contoh `9 - 11 pagi`. Kalau masa belum ditetapkan, tulis `TBC` |
| Catatan | | Catatan seperti "Minggu ke-7" diabaikan secara automatik |

### `CME Unit 2027` (header di **baris 4**)
| Lajur | Wajib |
|---|---|
| Tarikh | ✓ |
| Tajuk CME | ✓ |
| Nama Penceramah | |

Maklumat CME dicantum dengan aktiviti CME dalam Takwim yang sama tarikh.

### `Cuti Umum WP KL 2027`
| Lajur | Wajib | Nota |
|---|---|---|
| Tarikh | ✓ | |
| Cuti | ✓ | Kalau tarikh belum muktamad, tambah `(belum disahkan)` di hujung nama cuti. Planner akan papar cuti tu dengan garis putus-putus |

### `Staf`
| Lajur | Wajib | Nota |
|---|---|---|
| Nama Ringkas | ✓ | Contohnya `Pn Siti Hajar`. Nama ni yang dipadankan dengan sheet cuti dan tugasan khas |
| Nama Penuh | | |
| Jawatan | | |
| Aktif | | Isi `Tidak` untuk staf yang dah bertukar atau bersara. Kalau kosong, staf dikira aktif |

Padanan nama abaikan gelaran (Pn, Puan, Cik, En, Encik, Dr, Hj, Hjh, Datin…), titik dan huruf besar atau kecil. Contohnya, "Pn. Siti Hajar" dan "siti hajar" dikira orang yang sama.

Nama yang tak dapat dipadankan tetap dipaparkan, dan amaran keluar dalam console browser (F12).

### `CUTI` (header di **baris 4**, diisi oleh Penyelia Kawasan atau penyokong cuti)
Planner baca lajur **A hingga F** sahaja (`CUTI_STAF.RANGE = "A4:F"`). Jadual formula di lajur H dan seterusnya tak dibaca.

| Lajur | Wajib | Nota |
|---|---|---|
| NAMA STAF | ✓ | Dropdown nama penuh dari tab Staf. Planner papar Nama Ringkas |
| KAWASAN | | INPATIENT, CDRC, WHU atau PPK. Dipaparkan dalam senarai yang bercuti |
| TARIKH MULA CUTI | ✓ | |
| TARIKH AKHIR CUTI | | Biar kosong untuk cuti sehari |
| JENIS CUTI | | Semua jenis dipaparkan dengan nama sebenar (CUTI REHAT dipaparkan sebagai "Cuti Rehat"). Untuk sembunyikan sesuatu jenis, rujuk `SEMBUNYI_JENIS` |
| STATUS HRMIS CUTI | | Tak dibaca oleh planner |

- **Hari dikira:** hanya hari bekerja. Sabtu, Ahad dan cuti umum tak dikira.
- **Kursus:** jenis yang mengandungi perkataan *kursus*, *tugas luar* atau *bengkel* dipaparkan sebagai "berkursus".
- **Jenis tersembunyi:** `CUTI_STAF.SEMBUNYI_JENIS` kosong buat masa ni, jadi semua jenis dipaparkan. Isi senarai tu, contohnya `["MC AWAM", "MC SWASTA"]`, kalau nak jenis tertentu dipaparkan sebagai "Cuti" sahaja.
- **Privasi:** jangan tambah lajur sebab cuti dalam tab ni. Sheet dikongsi "Anyone with the link" (rujuk §3).

### `ONCALL` (header di **baris 4**)
Planner baca lajur **A hingga E** sahaja (`ONCALL.RANGE = "A4:E"`). Jadual "Bilangan Oncall" di lajur H dan seterusnya tak dibaca.

| Lajur | Wajib | Nota |
|---|---|---|
| BULAN, HARI | | Formula. Tak dibaca, sebab hari dikira sendiri daripada tarikh |
| TARIKH | ✓ | Sabtu, Ahad dan cuti umum |
| NAMA PETUGAS ONCALL | ✓ | Dropdown nama penuh dari tab Staf. Kalau kosong, tarikh tu tak dipaparkan |
| CATATAN | | Nama staf pengganti. Kalau diisi, pengganti dipaparkan sebagai petugas, dengan nota "menggantikan …" |

**Paparan oncall:**
- **Kalendar:** nama petugas dipaparkan pada setiap tarikh. Ada penapis **Oncall**.
- **Hari Ini:** notis "Anda bertugas oncall hari ini", dan kad **Oncall saya** untuk tarikh oncall akan datang.
- **Unit:** kad **Jadual oncall** untuk 6 tarikh seterusnya.

### Tab `CME HTA 2027` (header di **baris 4**)
Senarai staf yang menghadiri CME peringkat hospital. **Satu baris untuk seorang peserta.** Baris yang ada Tarikh, Masa dan Tajuk yang sama dikumpulkan sebagai satu sesi. Planner baca lajur **A hingga E** (`CME_HTA.RANGE = "A4:E"`). Lajur **Catatan** tak dibaca.

| Lajur | Wajib | Nota |
|---|---|---|
| Tarikh | ✓ | Isi tarikh pada **setiap** baris peserta |
| Masa | | Contoh: 8:00 - 9:00 pagi |
| Tajuk CME | | Kalau kosong, sesi dipaparkan sebagai "CME HTA" |
| Nama Peserta | ✓ | Dropdown nama penuh. Planner papar Nama Ringkas |

Baris templat yang tiada nama peserta diabaikan.

**Paparan CME HTA:**
- **Kalendar:** "CME HTA · N staf" pada tarikh. Ada penapis **CME HTA**. Tekan tarikh untuk tengok tajuk, masa dan senarai peserta.
- **Hari Ini:** notis "Anda menghadiri CME HTA hari ini", dan sesi tu juga keluar dalam kad Aktiviti unit dan Minggu ini.
- **Unit:** sesi tu keluar dalam kad Aktiviti unit dan dalam jadual Minggu ini di unit.

### Sheet ROSTER: tab `JADUAL` (Carta Penggunaan Masa)
Sheet berasingan (`CONFIG.ROSTER.SHEET_ID`), header di baris 1. Satu baris = satu aktiviti seorang staf pada satu hari dan slot.

| Lajur | Contoh | Nota |
|---|---|---|
| Sesi, Tarikh_Mula, Tarikh_Tamat | 1/2027, 2027-01-01, 2027-06-30 | Tempoh dalam carta dan bila jadual aktif |
| Nama_Panggilan, Nama_Penuh | Siti Hajar | Dipadankan dengan tab Staf |
| Jawatan, Kawasan | CDRC / WAD / WHU | Dipapar dalam kepala carta |
| Hari, Hari_No | ISNIN, 1 | |
| Slot, Masa | AM, 08:00-13:00 | Masa dalam teks aktiviti, cth "(2.45-5.00 PM)", diutamakan |
| Aktiviti, Lokasi | PEDIATRIK NEUROLOGI, CDC 1 | Warna ikut jenis aktiviti |
| Kekerapan | Setiap minggu / Minggu 1 & 2 / 1 kali sebulan | Minggu ke-5 dikira minggu ke-4 |
| Catatan | Pesakit dalam & luar | Dipapar sebagai nota kaki bertanda * |

- Dua aktiviti dalam slot yang sama dipaparkan bertindih (dibahagi menegak), sama macam carta asal.
- Waktu rehat dan minum ditetapkan dalam `CONFIG.ROSTER.REHAT` (boleh berbeza ikut hari): Tea break 10.30–10.50 setiap hari, Rehat 1.00–2.00 Isnin hingga Khamis, Rehat Jumaat 12.15–2.45. Penyelia dalam carta ditetapkan dalam `CONFIG.ROSTER.PENYELIA` (ikut nama staf dahulu, kemudian ikut kawasan).
- Dipaparkan di tab **Jadual** (carta penuh, boleh cetak seorang atau semua staf, A4 landskap), kad **Jadual rutin** dalam Hari Ini, dan kad **Jadual rutin ikut kawasan** dalam Unit.

### Sheet TIMEOFF: tab `Rekod Time Off` (header di **baris 4**)
Ni sheet berasingan, dan mesti dikongsi dengan tetapan *Anyone with the link → Viewer*. Planner baca lajur **A hingga H** sahaja (`TIMEOFF.RANGE = "A4:H"`). Lajur **Status** (baki KLM) dan **Catatan** tak dibaca langsung.

| Lajur | Wajib | Nota |
|---|---|---|
| Nama Staf | ✓ | Dropdown nama penuh. Planner papar Nama Ringkas |
| Tarikh Time Off | ✓ | |
| Masa Mula, Masa Akhir | | Format hh:mm (24 jam) |
| Jumlah Jam Diguna (perpuluhan) | | Kalau kosong, planner kira sendiri daripada masa mula dan masa akhir |

> Baris 5 dalam tab ni ialah baris contoh. Padam atau ganti baris tu, kalau tak ia akan dipaparkan sebagai rekod sebenar.

**Paparan time off:**
- **Kalendar:** nama staf dipaparkan pada tarikh (maksimum 2, selebihnya "+N time off"). Ada penapis **Time off**.
- **Hari Ini:** notis "Anda mengambil time off hari ini", lengkap dengan masa.
- **Unit:** kad **Time off** untuk hari dipilih, dan lajur Time off dalam jadual minggu.

### `Tetapan Planner` (dicipta sendiri oleh Apps Script)
Tab ni simpan kategori yang admin sembunyikan untuk **semua staf**. Admin tak perlu cipta atau isi tab ni secara manual. Ia dicipta bila admin tukar penapis kategori buat kali pertama (Tetapan → log masuk admin → Kategori dipaparkan).

| Kunci | Nilai |
|---|---|
| sembunyi_kategori | contoh `sosial,timeoff` (kosong = semua kategori dipaparkan) |

Kunci kategori: `cme`, `mesy`, `kursus`, `sosial`, `kluster`, `lain`, `khas` (Tugasan khas), `oncall`, `timeoff`, `cmehta`. Staf tak boleh ubah penapis. Kalau tab ni dipadam, semua kategori dipaparkan semula.

### `Rekod Latihan` (dicipta sendiri oleh Apps Script)
Rekod kursus, bengkel, conference, seminar dan CME luar. **Staf isi sendiri** dalam tab **Latihan** planner (tanpa PIN).

| ID | Nama Staf | Jenis | Tajuk | Penganjur | Tempat | Tarikh Mula | Tarikh Tamat | Masa Mula | Masa Tamat | Jam CPD | Sijil | Nama Fail | Kod | Dihantar Pada |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

- **Sijil** (PDF/JPG/PNG, maks 10 MB) disimpan dalam folder Drive lampiran, dikongsi "Anyone with the link – Viewer". Jangan muat naik dokumen TERHAD/SULIT.
- **Edit / padam**: hanya dari peranti yang menghantar (kod rekod disimpan dalam pelayar; lajur Kod dalam sheet ialah cincangan, bukan kod sebenar) atau oleh admin (PIN). Jika staf tukar telefon / kosongkan data pelayar, minta admin edit.
- Nama mesti wujud dalam tab Staf. Had 30 hantaran setiap 10 minit.
- **Tugasan gantian**: setiap rekod dikira sebagai "berkursus" pada hari bekerja dalam julat tarikh. Masa tamat ≤ 1.00 tgh = sesi pagi sahaja; masa mula ≥ 2.00 ptg = sesi petang sahaja; selain itu sepanjang hari. Slot jadual rutin yang terjejas keluar dalam Panel admin → Tugasan gantian.
- **CME**: isi hanya CME luar. CME HTA (tab CME HTA, sebagai peserta) dan CME Unit dimasukkan automatik dalam rekod latihan staf, tanpa tugasan gantian. CME Unit: staf dalam lajur Nama Penceramah = **penceramah**; staf aktif lain = **peserta**, kecuali yang bercuti, berkursus atau time off pada masa CME. Hanya sesi yang sudah berlangsung dikira.
- **Cetak**: tab Latihan → pilih staf dan tahun → **Cetak rekod** (A4 potret). Admin: **Cetak semua staf** (satu staf satu muka surat).

### `KESELAMATAN` (tugasan keselamatan)
Tab dalam sheet takwim. Header dua baris (baris 4–5), data bermula baris 6. Dibaca ikut kedudukan lajur:

| A | B | C | D | E | F | G | H | I |
|---|---|---|---|---|---|---|---|---|
| Bulan | Tarikh | Hari | Pagi CDRC | Pagi WHU | Catatan pagi | Petang CDRC | Petang WHU | Catatan petang |

- Nama dipadankan dengan tab Staf (nama penuh atau ringkas). Hari cuti umum diabaikan walaupun ada nama.
- Dipaparkan sebagai item **TUGASAN KESELAMATAN** dalam Jadual rutin (Hari Ini, Unit), dan masuk dalam tugasan gantian jika petugas bercuti.
- Kalendar: kotak tarikh tunjuk tugasan keselamatan staf sendiri; panel hari tunjuk keempat-empat petugas. Penapis **Keselamatan**.
- Despatch PPK dipaparkan sama: kotak tarikh tunjuk "Despatch" untuk staf sendiri, panel hari tunjuk petugas despatch minggu itu. Penapis **Despatch**.
- Jangan ubah susunan lajur A–I tanpa kemas kini kod.

### `Tugasan Khas`
Tab ni dicipta sendiri oleh Apps Script. **Jangan ubah header tab ni.** Tugasan khas diurus melalui **Tetapan → Panel admin** dalam planner.

### `Tugasan Gantian`
Tab ni dicipta sendiri oleh Apps Script bila admin simpan gantian pertama. **Jangan ubah header tab ni.**

| Lajur | Isi |
|---|---|
| Tarikh, Staf Bercuti | Hari dan staf yang bercuti / bertugas luar |
| Slot, Masa, Aktiviti, Roster ID | Slot jadual rutin (daripada sheet roster) yang diganti |
| Lokasi | Wad yang diagih kepada staf gantian ini (satu slot boleh ada beberapa baris) |
| Staf Gantian | Staf yang mengambil alih slot tersebut |
| Catatan, Dicipta Oleh, Dicipta Pada | Untuk rujukan sahaja |

---

## 5. Tugasan khas dan panel admin

Persediaan backend dibuat sekali sahaja. Ikut `apps-script/PASANG.md`.

**Apa yang admin buat**
- Isi tugasan: tajuk, tarikh, masa, tempat dan staf terlibat.
- Muat naik jemputan dalam format PDF, JPG atau PNG, maksimum 10 MB.
- Fail lampiran disimpan dalam folder Drive "Planner Fisioterapi HTA - Lampiran".

**PIN admin**
- PIN disimpan dalam Script Properties, bukan dalam kod planner.
- Selepas 5 PIN salah, panel admin dikunci selama 10 minit.

**Apa yang staf nampak:** tugasan sendiri di Hari Ini. Dalam Kalendar, semua tugasan khas dipaparkan: tugasan sendiri berwarna navy penuh, tugasan staf lain berbingkai putih. Ada penapis **Tugasan khas**. Setiap tugasan ada butang **Buka lampiran** dan **Tambah ke Google Calendar**.

> **Zon waktu sheet.** Kalau zon waktu Google Sheet bukan Kuala Lumpur, tarikh lama boleh teranjak sehari. Tetapkan di **File → Settings → Time zone → (GMT+08:00) Kuala Lumpur**. Kod Apps Script terkini simpan tarikh pada 12:00 tengah hari ikut zon sheet, jadi tarikh tetap betul walaupun zon berbeza.

> **⚠ Lampiran.** Sesiapa yang ada pautan boleh buka fail lampiran.
> - **Jangan muat naik** dokumen bertaraf TERHAD, SULIT atau lebih tinggi.
> - **Jangan muat naik** dokumen yang mengandungi maklumat pesakit.
> - Untuk dokumen terperingkat, tulis rujukan surat dalam Catatan sahaja.

---


### Edit tugasan
Dalam **Senarai tugasan**, tekan **Edit** pada tugasan yang nak diubah. Butang Edit juga ada dalam butiran tugasan. Borang akan diisi dengan data sedia ada.
- Semua medan boleh diubah, termasuk tarikh dan staf terlibat.
- **Lampiran:** pilih fail baharu untuk **ganti** lampiran lama, atau tanda **Buang lampiran** untuk padam terus. Fail lama dalam Drive akan dipadam.
- "Dicipta Oleh" dan "Dicipta Pada" tak berubah bila tugasan diedit.
- Tekan **Batal edit** untuk keluar tanpa simpan.

### Despatch PPK (tab `DESPATCH`, sheet roster)
Giliran mingguan despatch (pigeon hole) PPK. Satu baris untuk satu minggu:

| Bil | Tarikh_Mula | Tarikh_Tamat | ID_Staf | Nama_Penuh | Nama_Panggilan | Tugasan | Catatan |
|---|---|---|---|---|---|---|---|
| 1 | 2027-01-04 | 2027-01-08 | S15 | Pn. Nurul Ashikin Binti Razali | Ashikin | DESPATCH PPK (PIGEON HOLE) | |

- Tugasan dikira **sepanjang hari** (8.00 – 5.00) pada hari bekerja dalam minggu tersebut, **di samping** tugasan hakiki roster.
- Dipaparkan dalam Hari Ini (Jadual rutin), Unit (Jadual rutin ikut kawasan) dan nota di bawah Carta Penggunaan Masa (senarai minggu bertugas dalam sesi).
- Jika petugas despatch bercuti / time off, slot "Sepanjang hari · Despatch" keluar dalam Tugasan gantian.
- Tahun baharu: tambah baris baharu (atau ganti tarikh), tiada perubahan kod diperlukan.

### Tugasan gantian
Dalam Panel admin, tekan **Tugasan gantian** (sebelah Tugasan khas).
- Pilih tarikh. Planner senaraikan staf yang bercuti, bertugas luar atau **time off** pada hari itu, berserta setiap slot jadual rutin mereka (daripada sheet roster). Cuti separuh hari hanya papar slot sesi itu; time off hanya papar slot yang bertindih dengan jam time off (cth. time off 14:00 – 16:30 → slot petang).
- Pilih **staf gantian** bagi setiap slot, kemudian tekan **Simpan gantian**. Tekan **Buang** untuk keluarkan staf gantian.
- **Pecah ikut wad:** kalau Lokasi slot ada beberapa wad (cth. "AICU, OHR, 10D, 7A, 7B"), tekan **+ Tambah staf gantian** dan pilih wad (butang) untuk setiap staf. Staf pertama ambil semua wad yang belum diagih. Satu wad hanya boleh diagih kepada seorang. Wad yang belum diagih dipaparkan "Belum diagih".
- **Pagi & Petang digabung:** tugasan yang sama pada pagi dan petang (aktiviti dan wad sama, cth. wad pesakit dalam, Pengurusan) dipapar dan diagih sekali sahaja; planner simpan agihan yang sama untuk kedua-dua slot. Tugasan berbeza (cth. klinik pagi, Pediatrik Neurologi petang) diagih berasingan.
- **Catatan:** setiap tugasan ada ruang Catatan untuk admin (disimpan dalam lajur Catatan tab Tugasan Gantian). Catatan dipapar kepada staf gantian dalam Hari Ini dan tab Gantian, dan dicetak dalam rekod PDF.
- **Rekod PDF:** nama staf tidak hadir dan Bil dicetak sekali bagi setiap staf (tidak berulang).
- Senarai calon: staf kawasan yang sama di atas, kemudian kawasan lain. Aktiviti calon pada masa itu dipaparkan, dan calon yang sudah menggantikan staf lain pada separuh hari yang sama ditanda. Staf yang bercuti pada slot itu tidak disenaraikan.
- Panel kanan senaraikan 20 hari bekerja akan datang yang ada staf bercuti, berserta bilangan slot yang belum ada gantian.

**Tiada penggantian**
- Dalam senarai staf gantian, pilih **Tiada penggantian** berserta sebab: Tiada pesakit, Tiada temujanji, Klinik tutup atau Tiada pengganti. Slot dikira selesai (tidak lagi "Belum ada gantian").
- Disimpan dalam tab Tugasan Gantian sebagai Staf Gantian = `TIADA PENGGANTIAN (sebab)`.
- Rekod PDF: baris kelabu "TIADA PENGGANTIAN · Sebab: …". Slot yang belum diputuskan ditanda kuning "BELUM DITETAPKAN".

**Paparan untuk semua staf**
- Tab **Gantian** (selepas Jadual): jadual tugasan gantian bagi setiap hari bekerja, baca sahaja. Setiap staf tidak hadir disenaraikan dengan slot, tugasan hakiki, wad dan staf gantian (atau "Tiada penggantian · sebab" / "Belum ditetapkan"). Panel kanan: 20 hari bekerja akan datang, label **Saya** bila melibatkan staf tersebut.
- Hari Ini: kad **Tugasan gantian hari ini** di bawah Jadual rutin, dengan pautan ke tab Gantian.

**Rekod PDF untuk audit (MSQH)**
- Butang **Rekod hari ini** dan **Rekod [bulan]** di bawah tarikh. Pelayar buka dialog cetak: pilih **Save as PDF**.
- **Rekod harian** (A4 potret, satu halaman): No. rujukan RTG/yyyymmdd, staf tidak hadir (nama penuh, kawasan, jenis, tempoh), agihan gantian (slot, tugasan hakiki, staf gantian, wad diagih), dan slot "BELUM DITETAPKAN" / "BELUM DIAGIH" berlatar kuning. Kaki rekod menyatakan rekod dijana secara automatik; tiada tandatangan diperlukan.
- **Rekod bulanan:** halaman ringkasan semua hari bekerja dalam bulan tersebut, diikuti rekod harian bagi setiap hari yang ada staf bercuti.
- Simpan agihan dahulu: rekod tak boleh dicetak jika ada perubahan belum disimpan.
- Cadangan: simpan PDF rekod harian selepas agihan dimuktamadkan, dan failkan bersama rekod kehadiran unit.

**Apa yang staf nampak**
- **Staf gantian:** tugasan hakiki dan slot gantian dalam kad **Jadual rutin** (Hari Ini). Slot gantian bertanda "Gantian · Menggantikan Idayu · 8A, 8B, 8C".
- **Staf yang bercuti:** siapa yang menggantikan setiap slot mereka.
- **Unit:** kad Jadual rutin ikut kawasan papar aktiviti staf yang bercuti dengan "→ Irdina (8A, 8B, 8C), Haziqah (7B, 7C, 7D)", wad yang belum diagih, atau "Tiada gantian". Staf gantian pula ada label Gantian di bawah tugasan hakiki mereka.

> Ciri ini perlukan Apps Script versi terkini (tindakan `gantian`). Selepas kemas kini kod, deploy versi baharu (lihat `apps-script/PASANG.md`).

## 6. Paparan

| Tab | Isi |
|---|---|
| **Hari Ini** | Status cuti sendiri, tugasan saya, aktiviti unit, ringkasan *Minggu ini* (Isnin hingga Jumaat), tugasan akan datang |
| **Kalendar** | Grid bulanan atau senarai, penapis kategori, bilangan staf bercuti setiap hari, amaran ≥30% bercuti pada hari CME atau mesyuarat, cetak A4 |
| **Unit** | Untuk Ketua Unit: statistik hari (aktif, anggaran hadir, bercuti, berkursus), aktiviti, tugasan khas, jadual *Minggu ini di unit*, senarai yang bercuti |
| **Tetapan** | Nama saya, paparan lalai, kategori, status sumber data, panel admin |

**Kali pertama buka:** planner minta staf pilih nama. Nama tu disimpan dalam browser staf sahaja, dan boleh ditukar dalam Tetapan.

**Kawalan:**
- **Phone:** swipe kiri atau kanan untuk tukar bulan atau hari.
- **Desktop:** guna kekunci ← dan →.

**Cetak:** dalam Kalendar, klik ikon pencetak. Planner akan cetak paparan bulan dalam format A4 landskap.

**Tanpa internet:** planner papar data terakhir yang disimpan. Service worker hanya cache fail planner. Data Google Sheet tak pernah di-cache oleh service worker.

---

## 7. Mod demo dan ujian

Buka `index.html?demo=1` untuk guna data contoh. Mod ni tak sentuh data sebenar dan tak sentuh simpanan browser sebenar.

| Parameter | Kesan |
|---|---|
| `&today=2027-02-17` | Tetapkan tarikh "hari ini" |
| `&scenario=fail` | Sambungan gagal |
| `&scenario=empty` | Sheet kosong |
| `&scenario=notab` / `badcols` | Tab tiada, atau header tak sepadan |
| `&scenario=nostaf` / `nocuti` / `cutifail` | Tab Staf tiada, sheet cuti tak disambung, atau sheet cuti gagal dimuatkan |
| `&scenario=nokhas` / `noadmin` / `apifail` | Tab Tugasan Khas tiada, API belum ditetapkan, atau API gagal |

PIN admin dalam mod demo ialah `1234`.

Skrip ujian automatik (Playwright) ada dalam `_dev/`:

```bash
python3 -m http.server 8765
```

```bash
node _dev/screenshot.js _dev/shots
```

```bash
node _dev/test-admin.js _dev/shots
```

---

## 8. Struktur fail

```
index.html              rangka halaman
manifest.webmanifest    PWA
sw.js                   service worker (cache fail planner sahaja)
css/base.css            token reka bentuk, layout, komponen asas
css/views.css           paparan Kalendar, Hari Ini, Unit, Tetapan, Admin
css/print.css           cetak A4
js/config.js            ← tetapan
js/util.js, store.js    utiliti tarikh, ikon, simpanan
js/gviz.js              pembaca Google Sheet (gviz JSONP)
js/data*.js             parser takwim, CME, cuti umum, staf, cuti staf, tugasan khas
js/ui.js                komponen dikongsi (senarai, modal, pemilih nama)
js/view-*.js            setiap paparan
js/app.js               state, router, muat data, event
apps-script/            backend tugasan khas (Code.gs + PASANG.md)
icons/                  ikon app
mock/                   data demo
_dev/                   skrip ujian, salinan fail asal
```

## 9. Masalah biasa

| Gejala | Punca dan penyelesaian |
|---|---|
| "Tiada sambungan" | Sheet belum dikongsi dengan tetapan *Anyone with the link*, atau phone tak ada internet |
| "Tab … tidak dijumpai atau header tidak sepadan" | Nama tab dalam `config.js` berbeza dengan nama tab dalam sheet, atau header bukan di baris 1 (baris 4 untuk CME) |
| Aktiviti tak keluar | Tarikh tak sah atau bukan format tarikh. Semak amaran dalam console (F12) |
| Nama staf tak dipadankan | Ejaan nama dalam sheet cuti berbeza dengan Nama Ringkas dalam tab Staf |
| Panel admin papar "ADMIN_PIN belum ditetapkan" | Ulang langkah 2 dalam `apps-script/PASANG.md` |
| Kod baharu tak keluar selepas deploy | Tutup dan buka semula planner. Service worker guna network-first, jadi versi baharu dimuatkan bila ada internet |
