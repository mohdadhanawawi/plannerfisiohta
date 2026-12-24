# Pasang backend Tugasan Khas (Google Apps Script)

Backend ini membolehkan admin menyimpan tugasan khas dan memuat naik jemputan (PDF/JPG/PNG) terus dari planner. Persediaan dibuat **sekali sahaja**, guna browser. Tiada Node dan tiada install.

Anggaran masa: 10 minit.

---

## 1. Tampal kod ke dalam Google Sheet takwim

1. Buka Google Sheet **Takwim Unit Fisioterapi HTA**. Guna akaun Google yang memiliki sheet tersebut.
2. Menu **Extensions → Apps Script**.
3. Dalam fail `Code.gs`, padam semua kod contoh. Tampal **seluruh** isi fail `apps-script/Code.gs`.
4. Klik ikon gear **Project Settings**:
   - Tandakan **Show "appsscript.json" manifest file in editor**.
   - Pastikan **Time zone** ialah `(GMT+08:00) Kuala Lumpur`.
5. Klik **Save** (ikon disket).

## 2. Tetapkan PIN admin

1. Pergi ke **Project Settings → Script Properties → Add script property**.
2. Isi seperti berikut:
   - Property: `ADMIN_PIN`
   - Value: PIN pilihan tuan. Guna sekurang-kurangnya 6 digit, dan jangan guna tarikh lahir.
3. Klik **Save script properties**.

PIN ini hanya disimpan dalam Apps Script. PIN tidak ada dalam kod planner dan tidak kelihatan kepada sesiapa yang membuka planner.

## 3. Deploy sebagai Web App

1. Klik butang biru **Deploy → New deployment**.
2. Klik ikon gear di sebelah "Select type", kemudian pilih **Web app**.
3. Isi tetapan:
   - **Description:** `Planner Tugasan Khas`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Klik **Deploy**.
5. Google akan minta kebenaran (Authorize access):
   - Pilih akaun tuan.
   - Klik **Advanced → Go to (nama projek) (unsafe)**. Amaran ini biasa untuk skrip yang tuan tulis sendiri.
   - Klik **Allow**.
6. Salin **Web app URL**. Bentuknya `https://script.google.com/macros/s/AKfy…/exec`.

## 4. Sambung ke planner

1. Buka `js/config.js`.
2. Tampal URL tadi:

   ```js
   TUGASAN_KHAS: { TAB: "Tugasan Khas", API_URL: "https://script.google.com/macros/s/AKfy…/exec" },
   ```

3. Deploy semula folder planner ke Netlify.
4. Buka planner. Pergi ke **Tetapan → Panel admin (tugasan khas)**, masukkan PIN, dan cipta satu tugasan ujian.
5. Semak Google Sheet. Tab **Tugasan Khas** dicipta secara automatik. Lampiran pula disimpan dalam folder Drive **Planner Fisioterapi HTA - Lampiran**.

---

## Nota penting

- **Kemas kini kod Apps Script pada masa depan:**
  - Pilih **Deploy → Manage deployments → Edit (ikon pensel) → Version: New version → Deploy**.
  - Cara ini mengekalkan URL yang sama.
  - Jangan pilih "New deployment", kerana URL akan berubah.
- **Tukar PIN:** kemas kini nilai `ADMIN_PIN` dalam Script Properties. Tidak perlu deploy semula.
- **Keselamatan PIN:** jika PIN salah dimasukkan 5 kali, panel admin dikunci selama 10 minit.
- **Siapa boleh buka lampiran:** setiap fail dikongsi "Anyone with the link – Viewer". Folder Drive tetap peribadi. Jadi orang hanya boleh membuka fail yang pautannya ada dalam planner.
- **Jangan muat naik** dokumen bertaraf TERHAD/SULIT atau dokumen yang mengandungi maklumat pesakit.
- **Edit terus dalam sheet:** tab Tugasan Khas boleh diedit terus dalam Google Sheet. Contohnya untuk betulkan ejaan atau tambah nama staf.
  - Lajur **Staf** diisi dengan Nama Ringkas, dipisahkan koma.
  - Jangan ubah lajur **ID**.
- **Padam tugasan:** padam melalui planner (butang Padam). Cara ini turut memadam lampiran dari Drive. Jika baris dipadam terus dalam sheet, fail lampiran akan tertinggal dalam folder Drive.

## Kemas kini kod (selepas planner ditambah baik)

Bila `apps-script/Code.gs` berubah (contohnya bila penapis kategori untuk semua staf ditambah), kemas kini kod tanpa tukar URL:

1. Buka **Extensions → Apps Script** dan tampal semula seluruh isi `Code.gs` yang terbaru, kemudian klik **Save**.
2. **Deploy → Manage deployments**, klik ikon pensel ✏️, pilih **Version: New version**, kemudian klik **Deploy**.
3. Jangan pilih "New deployment". Pilihan tu akan beri URL baharu, dan planner masih guna URL lama.

Kalau planner papar "Apps Script perlu dikemas kini", maknanya langkah di atas belum dibuat.
