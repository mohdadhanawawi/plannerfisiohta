/* =====================================================================
   DATA CONTOH (mod demo) — meniru respons gviz Google Sheet.
   Buka: index.html?demo=1
   Pilihan:  &today=2027-03-26      → tetapkan "hari ini"
             &scenario=empty        → takwim kosong
             &scenario=fail         → semua sambungan gagal
             &scenario=notab        → tab CME & Cuti Umum tiada
             &scenario=badcols      → header takwim ditukar
             &scenario=nostaf       → tab Staf tiada
             &scenario=nocuti       → modul cuti staf tidak aktif
             &scenario=cutifail     → sheet cuti gagal dibaca
             &scenario=nokhas       → tab Tugasan Khas belum wujud
             &scenario=noadmin      → API Apps Script belum disediakan
             &scenario=apifail      → API Apps Script gagal
   PIN admin demo: 1234
   ===================================================================== */
(function () {
  const Q = new URLSearchParams(location.search);
  const SC = Q.get("scenario") || "";

  const TAKWIM = [
    ["Bil","Tarikh","Hari","Bulan","Masa","Aktiviti","Kategori","Catatan"],
    [1,"08/01/2027","Jumaat","Januari","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [2,"15/01/2027","Jumaat","Januari","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [3,"12/02/2027","Jumaat","Februari","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [4,"17/02/2027","Rabu","Februari","9 - 11 pagi","Mesyuarat Kluster HKL","Kluster","Bersama wakil HKL & IPR"],
    [5,"19/02/2027","Jumaat","Februari","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [6,"23/02/2027","Selasa","Februari","TBC","Jamuan Berbuka Puasa Peringkat Unit","Sambutan & Sosial","Dalam bulan Ramadan"],
    [7,"26/03/2027","Jumaat","Mac","11.00 - 5.00 ptg","Mesyuarat Unit Bil. 1/2027","Mesyuarat","Sambutan Hari Raya Aidilfitri\nPencatit Minit : Cik Preeshaa & Pn Faeqa"],
    [8,"09/04/2027","Jumaat","April","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [9,"16/04/2027","Jumaat","April","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [10,"22/04/2027","Khamis","April","TBC","Kursus Bahasa Isyarat","Kursus","Anjuran bersama PFKL"],
    [11,"30/04/2027","Jumaat","April","TBC","Mesyuarat Pengurusan Bil 1/2027","Mesyuarat","Pencatit Minit : Pn Amirah"],
    [12,"07/05/2027","Jumaat","Mei","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-1"],
    [13,"14/05/2027","Jumaat","Mei","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [14,"11/06/2027","Jumaat","Jun","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [15,"18/06/2027","Jumaat","Jun","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [16,"25/06/2027","Jumaat","Jun","TBC","Mesyuarat Unit Bil. 2/2027","Mesyuarat","Pencatit Minit : Cik Haziqah & Cik Irdianie"],
    [17,"09/07/2027","Jumaat","Julai","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [18,"16/07/2027","Jumaat","Julai","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [19,"22/07/2027","Khamis","Julai","TBC","Kursus Pediatrik","Kursus","Bersama PFKL"],
    [20,"06/08/2027","Jumaat","Ogos","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-1"],
    [21,"13/08/2027","Jumaat","Ogos","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [22,"19/08/2027","Khamis","Ogos","TBC","Kursus Kesihatan Wanita","Kursus","Bersama persatuan dan kluster"],
    [23,"27/08/2027","Jumaat","Ogos","3:00 - 4:00 ptg","Merdeka FunRobic","Sambutan & Sosial","Anjuran bersama PFKL"],
    [24,"02/09/2027","Khamis","September","TBC","Physio Day (peringkat unit)","Sambutan & Sosial",null],
    [25,"08/09/2027","Rabu","September","TBC","Sambutan World Physio Day","Sambutan & Sosial","IOI Putrajaya"],
    [26,"17/09/2027","Jumaat","September","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [27,"24/09/2027","Jumaat","September","TBC","Mesyuarat Unit Bil. 3/2027","Mesyuarat","Pencatit Minit : Cik Shafika & En Muen"],
    [28,"08/10/2027","Jumaat","Oktober","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [29,"15/10/2027","Jumaat","Oktober","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-3"],
    [30,"21/10/2027","Khamis","Oktober","9 - 11 pagi","Mesyuarat Kluster HKL","Kluster","Bersama wakil HKL & IPR"],
    [31,"22/10/2027","Jumaat","Oktober","TBC","Majlis Perpisahan Pn Lim Khee Li","Sambutan & Sosial","Makan-makan di WHU; sahkan tarikh bersara/bertukar"],
    [32,"12/11/2027","Jumaat","November","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [33,"19/11/2027","Jumaat","November","3:00 - 4:00 ptg","CME Unit","CME","bersama Sambutan Hari PPK"],
    [34,"03/12/2027","Jumaat","Disember","TBC","Mesyuarat Pengurusan Bil 2/2027","Mesyuarat","Pencatit Minit : Pn Izyan"],
    [35,"10/12/2027","Jumaat","Disember","3:00 - 4:00 ptg","CME Unit","CME","Minggu ke-2"],
    [36,"17/12/2027","Jumaat","Disember","TBC","Mesyuarat Unit Bil. 4/2027","Mesyuarat","Pencatit Minit : Cik Irdina & Pn Shikin"],
    // kes tepi: tarikh salah format & aktiviti hilang
    [37,"31/02/2027","","","","Baris ujian tarikh tak sah","Lain-lain",""],
    [38,"05/03/2027","Jumaat","Mac","","",null,""],
    [39,"10/03/2027","Rabu","Mac","8.00 - 4.00 ptg","Lawatan Pengarah ke Unit","Lain-lain","Semua staf diminta hadir"]
  ];

  const CME = [
    ["Bil","Tarikh","Hari","Masa","Catatan Takwim","Tajuk CME","Nama Penceramah","Catatan"],
    [1,"08/01/2027","Jumaat","3:00 - 4:00 ptg","Minggu ke-2","Pengurusan Low Back Pain berasaskan bukti","Pn Siti Hajar",""],
    [2,"15/01/2027","Jumaat","3:00 - 4:00 ptg","Minggu ke-3","Early Mobilisation di ICU","En Muen",""],
    [3,"12/02/2027","Jumaat","3:00 - 4:00 ptg","Minggu ke-2",null,null,""],
    [4,"19/02/2027","Jumaat","3:00 - 4:00 ptg","Minggu ke-3","Pelvic Floor Rehabilitation","Cik Irdina",""],
    [5,"09/04/2027","Jumaat","3:00 - 4:00 ptg","Minggu ke-2",null,null,""]
  ];

  const CUTI = [
    ["Tarikh","Hari","Cuti"],
    ["01/01/2027","Jumaat","Tahun Baharu"],["22/01/2027","Jumaat","Hari Thaipusam"],
    ["01/02/2027","Isnin","Hari Wilayah Persekutuan"],["06/02/2027","Sabtu","Tahun Baharu Cina"],
    ["07/02/2027","Ahad","Tahun Baharu Cina Hari Kedua"],["08/02/2027","Isnin","Cuti ganti Tahun Baharu Cina Hari Kedua"],
    ["24/02/2027","Rabu","Nuzul Al-Quran"],["10/03/2027","Rabu","Hari Raya Aidilfitri"],
    ["11/03/2027","Khamis","Hari Raya Aidilfitri Hari Kedua"],["01/05/2027","Sabtu","Hari Pekerja"],
    ["17/05/2027","Isnin","Hari Raya Haji"],["20/05/2027","Khamis","Hari Wesak"],
    ["06/06/2027","Ahad","Awal Muharam"],["07/06/2027","Isnin","Hari Keputeraan YDP Agong"],
    ["08/06/2027","Selasa","Jangkaan cuti ganti Awal Muharam (belum disahkan)"],
    ["15/08/2027","Ahad","Maulidur Rasul"],["16/08/2027","Isnin","Jangkaan cuti ganti Maulidur Rasul (belum disahkan)"],
    ["31/08/2027","Selasa","Hari Kebangsaan"],["16/09/2027","Khamis","Hari Malaysia"],
    ["28/10/2027","Khamis","Deepavali"],["25/12/2027","Sabtu","Hari Krismas"],
    [null,null,null],
    ["Sumber: Warta Kerajaan / JPM. Tarikh cuti bergantung kepada pengisytiharan.",null,null]
  ];

  const STAF = [
    ["Nama Ringkas","Nama Penuh","Jawatan","Aktif"],
    ["En Adha","Mohd Adha bin Nawawi","Ketua Unit Fisioterapi","Ya"],
    ["Pn Siti Hajar","Siti Hajar binti Hassan","Pegawai Fisioterapi U44","Ya"],
    ["Pn Amirah","Nur Amirah binti Zulkifli","Pegawai Fisioterapi U41","Ya"],
    ["Pn Faeqa","Faeqa binti Rahman","Pegawai Fisioterapi U41","Ya"],
    ["Pn Izyan","Nur Izyan binti Kamal","Pegawai Fisioterapi U41","Ya"],
    ["Pn Shikin","Nurul Ashikin binti Azmi","Pegawai Fisioterapi U41","Ya"],
    ["Pn Lim Khee Li","Lim Khee Li","Pegawai Fisioterapi U44","Ya"],
    ["Cik Preeshaa","Preeshaa a/p Murugan","Pegawai Fisioterapi U41","Ya"],
    ["Cik Haziqah","Nur Haziqah binti Roslan","Pegawai Fisioterapi U41","Ya"],
    ["Cik Irdianie","Irdianie binti Sulaiman","Pegawai Fisioterapi U41","Ya"],
    ["Cik Irdina","Irdina binti Faizal","Pegawai Fisioterapi U41","Ya"],
    ["Cik Idayu","Nur Idayu binti Rahim","Pegawai Fisioterapi U41","Ya"],
    ["Cik Shafika","Nur Shafika binti Halim","Pegawai Fisioterapi U41","Ya"],
    ["En Muen","Muhammad Mu'een bin Azhar","Pegawai Fisioterapi U41","Ya"],
    ["En Hafiz","Ahmad Hafiz bin Yusof","Juru Fisioterapi U29","Ya"],
    ["Pn Rosnah","Rosnah binti Ali","Juru Fisioterapi U32","Ya"],
    ["Pn Kavitha","Kavitha a/p Ramasamy","Juru Fisioterapi U29","Ya"],
    ["En Farid","Farid bin Ismail","Pembantu Perawatan Kesihatan","Ya"],
    ["Pn Zaleha","Zaleha binti Omar","Juru Fisioterapi U32","Tidak"],
    ["pn. siti hajar","(baris berulang untuk ujian)","",""]
  ];

  // Sheet cuti staf (berasingan). Lajur Catatan sengaja diisi untuk pastikan ia TIDAK dipaparkan.
  const CUTI_STAF = [
    ["Nama Staf","Tarikh Mula","Tarikh Tamat","Jenis Cuti","Catatan"],
    ["Pn Amirah","15/02/2027","19/02/2027","Cuti Rehat","balik kampung"],
    ["siti hajar","18/02/2027","19/02/2027","Cuti Rehat",""],
    ["Cik Irdina","19/02/2027","","Kursus / Tugas Luar","Kursus di IPR"],
    ["En Hafiz","19/02/2027","19/02/2027","Cuti Sakit","SULIT: demam denggi"],
    ["Pn Rosnah","17/02/2027","19/02/2027","Cuti Kecemasan","SULIT: anak masuk wad"],
    ["Cik Preeshaa","19/02/2027","19/02/2027","Cuti Separuh Hari (Petang)",""],
    ["Pn Kavitha","19/02/2027","22/02/2027","Cuti Rehat",""],
    ["En Muen","26/02/2027","05/03/2027","Cuti Rehat","merentas hujung bulan"],
    ["Pn Faeqa","08/03/2027","12/03/2027","Cuti Rehat","merentas Hari Raya"],
    ["Cik Haziqah","01/04/2027","30/06/2027","Cuti Bersalin",""],
    ["Cik Idayu","17/02/2027","17/02/2027","Cuti Rehat",""],
    ["Pn Nora","17/02/2027","17/02/2027","Cuti Rehat","nama tiada dalam tab Staf"],
    ["Cik Shafika","32/01/2027","02/02/2027","Cuti Rehat","tarikh salah"],
    ["En Farid","24/02/2027","22/02/2027","Cuti Rehat","tarikh terbalik"],
    ["Pn Lim Khee Li","26/03/2027","26/03/2027","Cuti Rehat",""],
    ["Cik Irdianie","26/03/2027","26/03/2027","Cuti Rehat",""],
    ["En Adha","22/02/2027","23/02/2027","Tugas Rasmi","Mesyuarat di JKWPKL"],
    [null,null,null,null,null]
  ];
  if (SC !== "nocuti") { CONFIG.CUTI_STAF.SHEET_ID = "DEMO-CUTI"; CONFIG.CUTI_STAF.TAB = "Cuti Staf 2027"; CONFIG.CUTI_STAF.RANGE = ""; CONFIG.CUTI_STAF.SEMBUNYI_JENIS = ["Cuti Sakit", "Cuti Kecemasan"]; }

  // Tab "Tugasan Khas" (biasanya ditulis oleh Apps Script)
  const KHAS = [
    ["ID","Tarikh","Tarikh Tamat","Masa","Tajuk","Tempat","Staf","Lampiran","Nama Fail","Catatan","Dicipta Oleh","Dicipta Pada"],
    ["K001","17/02/2027","","10.00 - 12.00 tgh","Mesyuarat Jawatankuasa Kualiti HTA","Bilik Mesyuarat Utama, Aras 3","Pn Siti Hajar, En Adha","mock/jemputan-contoh.pdf","Jemputan JK Kualiti.pdf","Bawa laporan KPI suku tahun ke-4","En Adha",""],
    ["K002","18/02/2027","19/02/2027","8.00 pagi - 5.00 ptg","Bengkel Audit Klinikal Fisioterapi","Institut Pengurusan Kesihatan, Setia Alam","Cik Irdina, En Muen","","","","En Adha",""],
    ["K003","24/02/2027","","2.30 ptg","Wakil unit: Mesyuarat Kluster Rehabilitasi","HKL, Bilik Seminar Rehab","Pn Siti Hajar","mock/jemputan-contoh.pdf","Memo Kluster.pdf","","En Adha",""],
    ["K004","10/03/2027","","9.00 pagi","Lawatan Penilaian Akreditasi","Unit Fisioterapi","pn. siti hajar; Cik Haziqah; Cik Tiada Nama","","","Sedia fail SOP","En Adha",""]
  ];
  // Tab "Tugasan Gantian" (ditulis oleh Apps Script). R0030 = Amirah, Khamis pagi (roster demo).
  const GANTI = [
    ["ID","Tarikh","Staf Bercuti","Slot","Masa","Aktiviti","Lokasi","Roster ID","Staf Gantian","Catatan","Dicipta Oleh","Dicipta Pada"],
    ["G001","18/02/2027","Amirah","Pagi","8.00–1.00","RAWATAN PESAKIT DALAM","PICU, 9A, 9B","R0030","Shafika","","Adha",""]
  ];
  let pinFails = 0;
  window.MOCK_API = function (action, payload) {
    return new Promise((ok, no) => setTimeout(() => {
      if (SC === "apifail") return no(new Error("Tak dapat sambung ke pelayan. Semak internet atau URL Apps Script."));
      if (/^latihan_/.test(action)) {     // tanpa PIN; edit/padam perlu kod rekod atau PIN admin
        const L = SHEETS["Rekod Latihan"] || (SHEETS["Rekod Latihan"] = [LATIH[0]]), dm = x => x ? x.split("-").reverse().join("/") : "";
        const d = payload.data || {}, f = payload.file;
        const url = f ? URL.createObjectURL(new Blob([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], { type: f.mime })) : "";
        if (action === "latihan_add") {
          if (!d.nama || !d.tajuk || !d.mula) return no(new Error("Maklumat tidak lengkap."));
          const id = "L" + Date.now(), kod = "k" + Date.now();
          L.push([id, d.nama, d.jenis, d.tajuk, d.penganjur, d.tempat, dm(d.mula), dm(d.tamat), d.masaMula, d.masaTamat, d.jam, url, f ? f.name : "", "#" + kod, ""]);
          return ok({ ok: true, id, kod, sijil: url, fail: f ? f.name : "" });
        }
        const i = L.findIndex(r => r[0] === payload.id);
        if (i < 1) return no(new Error("Rekod tidak dijumpai (mungkin sudah dipadam)."));
        if (payload.pin ? payload.pin !== "1234" : "#" + payload.kod !== L[i][13]) return no(new Error("Rekod ini hanya boleh diubah oleh staf yang menghantarnya (peranti sama) atau admin."));
        if (action === "latihan_delete") { L.splice(i, 1); return ok({ ok: true }); }
        let su = L[i][11], sf = L[i][12];
        if (f) { su = url; sf = f.name; } else if (payload.buang) { su = ""; sf = ""; }
        L[i] = [payload.id, d.nama, d.jenis, d.tajuk, d.penganjur, d.tempat, dm(d.mula), dm(d.tamat), d.masaMula, d.masaTamat, d.jam, su, sf, L[i][13], L[i][14]];
        return ok({ ok: true, id: payload.id, sijil: su, fail: sf });
      }
      if (pinFails >= 5) return no(new Error("Terlalu banyak cubaan PIN. Cuba lagi selepas 10 minit."));
      if (payload.pin !== "1234") { pinFails++; return no(new Error("PIN tidak sah.")); }
      pinFails = 0;
      if (action === "ping") return ok({ ok: true });
      if (action === "create") {
        const d = payload.data, f = payload.file, dm = x => x ? x.split("-").reverse().join("/") : "";
        const id = "K" + Date.now();
        let url = "";
        if (f) url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], { type: f.mime }));
        KHAS.push([id, dm(d.tarikh), dm(d.tamat), d.masa, d.tajuk, d.tempat, d.staf.join(", "), url, f ? f.name : "", d.catatan, d.oleh, ""]);
        return ok({ ok: true, id, lampiran: url, fail: f ? f.name : "" });
      }
      if (action === "gantian") {
        const d = payload.data, dm = x => x.split("-").reverse().join("/");
        if (!Array.isArray(d.items)) return no(new Error("Tindakan tidak sah."));
        for (let k = GANTI.length - 1; k > 0; k--) {
          const r = GANTI[k];
          if (r[1] === dm(d.tarikh) && r[2].toLowerCase() === d.cuti.toLowerCase() && (d.rid ? r[7] === d.rid : r[5] === d.aktiviti)) GANTI.splice(k, 1);
        }
        const ids = d.items.filter(it => it.ganti).map((it, k) => {
          const id = "G" + Date.now() + k;
          GANTI.push([id, dm(d.tarikh), d.cuti, d.slot, d.masa, d.aktiviti, it.lokasi, d.rid, it.ganti, d.catatan || "", d.oleh, ""]);
          return id;
        });
        return ok({ ok: true, ids });
      }
      if (action === "settings") {
        SHEETS["Tetapan Planner"] = [["Kunci","Nilai","Dikemas Kini"], ["sembunyi_kategori", (payload.sembunyi || []).join(","), "24/12/2026"]];
        return ok({ ok: true, sembunyi: payload.sembunyi });
      }
      if (action === "update") {
        const i = KHAS.findIndex(r => r[0] === payload.id);
        if (i < 1) return no(new Error("Rekod tidak dijumpai (mungkin sudah dipadam)."));
        const d = payload.data, f = payload.file, dm = x => x ? x.split("-").reverse().join("/") : "";
        let url = KHAS[i][7], fname = KHAS[i][8];
        if (f) { url = URL.createObjectURL(new Blob([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], { type: f.mime })); fname = f.name; }
        else if (payload.buang) { url = ""; fname = ""; }
        KHAS[i] = [payload.id, dm(d.tarikh), dm(d.tamat), d.masa, d.tajuk, d.tempat, d.staf.join(", "), url, fname, d.catatan, KHAS[i][10], KHAS[i][11]];
        return ok({ ok: true, id: payload.id, lampiran: url, fail: fname });
      }
      if (action === "delete") {
        const i = KHAS.findIndex(r => r[0] === payload.id);
        if (i < 1) return no(new Error("Rekod tidak dijumpai (mungkin sudah dipadam)."));
        KHAS.splice(i, 1); return ok({ ok: true });
      }
      no(new Error("Tindakan tidak sah."));
    }, 500));
  };
  if (SC !== "noadmin") CONFIG.TUGASAN_KHAS.API_URL = "demo";

  const DMY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
  function cell(v) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") return { v, f: String(v) };
    const m = String(v).match(DMY);
    if (m) return { v: `Date(${+m[3]},${+m[2] - 1},${+m[1]})`, f: v };
    return { v };
  }
  function table(rows) {
    const [head, ...body] = rows;
    return {
      version: "0.6", status: "ok",
      table: { cols: head.map((h, i) => ({ id: String.fromCharCode(65 + i), label: h, type: "string" })),
               rows: body.map(r => ({ c: head.map((_, i) => cell(r[i])) })) }
    };
  }

  const SHEETS = {};
  SHEETS["Takwim 2027"] = SC === "empty" ? [TAKWIM[0]] : SC === "badcols" ? [["Bil","Date","Day","Bulan","Masa","Activity","Kategori","Catatan"], ...TAKWIM.slice(1)] : TAKWIM;
  if (SC !== "notab") { SHEETS["CME Unit 2027"] = CME; SHEETS["Cuti Umum WP KL 2027"] = CUTI; }
  if (SC !== "notab" && SC !== "nostaf") SHEETS["Staf"] = STAF;
  if (SC !== "notab" && SC !== "nokhas") SHEETS["Tugasan Khas"] = KHAS;
  if (SC !== "notab" && SC !== "nogantian") SHEETS["Tugasan Gantian"] = GANTI;
  // Tab ONCALL: Sabtu/Ahad & cuti umum; NAMA PETUGAS ONCALL = nama penuh; CATATAN = staf pengganti
  const ONCALL = [
    ["BULAN","TARIKH","HARI","NAMA PETUGAS ONCALL","CATATAN"],
    ["Februari","06/02/2027","Sabtu","Nur Amirah binti Zulkifli",""],
    ["Februari","07/02/2027","Ahad","Nur Amirah binti Zulkifli",""],
    ["Februari","08/02/2027","Isnin","Lim Khee Li",""],
    ["Februari","13/02/2027","Sabtu","Siti Hajar binti Hassan",""],
    ["Februari","14/02/2027","Ahad","Siti Hajar binti Hassan","Nur Izyan binti Kamal"],
    ["Februari","20/02/2027","Sabtu","Preeshaa a/p Murugan",""],
    ["Februari","21/02/2027","Ahad","Preeshaa a/p Murugan",""],
    ["Februari","24/02/2027","Rabu","Siti Hajar binti Hassan",""],
    ["Februari","27/02/2027","Sabtu","Ahmad Hafiz bin Yusof",""],
    ["Februari","28/02/2027","Ahad","",""],
    ["Mac","06/03/2027","Sabtu","",""]
  ];
  if (SC !== "notab" && SC !== "nooncall") SHEETS["ONCALL"] = ONCALL;

  // Tab CME HTA 2027: satu baris = seorang peserta; baris templat (tiada nama) diabaikan
  const CMEHTA = [
    ["Bil","Tarikh","Masa","Tajuk CME","Nama Peserta"],
    [1,"16/02/2027","8:00 - 9:00 pagi","Pengurusan Sepsis di Wad","Siti Hajar binti Hassan"],
    [2,"16/02/2027","8:00 - 9:00 pagi","Pengurusan Sepsis di Wad","Nur Izyan binti Kamal"],
    [3,"16/02/2027","8:00 - 9:00 pagi","Pengurusan Sepsis di Wad","Farid bin Ismail"],
    [4,"24/02/2027","8:00 - 9:00 pagi","","Ahmad Hafiz bin Yusof"],
    [5,"","8:00 - 9:00 pagi","",""],
    [6,"","8:00 - 9:00 pagi","",""]
  ];
  if (SC !== "notab") SHEETS["CME HTA 2027"] = CMEHTA;
  const HARI_NM = ["Isnin","Selasa","Rabu","Khamis","Jumaat"];
  // Tugasan keselamatan (baris 5 = header CDRC/WHU/CATATAN; gviz headers=1 dengan julat A5:I)
  const KSL = [["","","","CDRC","WHU","CATATAN","CDRC","WHU","CATATAN"]];
  ["15","16","17","18","19"].forEach((d, i) => KSL.push(["Februari", `${d}/02/2027`, HARI_NM[i], "Muen", "Farid bin Ismail", "", i < 2 ? "Irdina" : "Shafika", "Siti Hajar", i === 4 ? "Latihan kebakaran 3 ptg" : ""]));
  if (SC !== "notab") SHEETS["KESELAMATAN"] = KSL;
  // Rekod latihan (tab dicipta oleh Apps Script)
  const LATIH = [["ID","Nama Staf","Jenis","Tajuk","Penganjur","Tempat","Tarikh Mula","Tarikh Tamat","Masa Mula","Masa Tamat","Jam CPD","Sijil","Nama Fail","Kod","Dihantar Pada"],
    ["L001", "Irdina", "Kursus", "Kursus Fisioterapi Kardiorespiratori Pediatrik", "Hospital Kuala Lumpur", "Dewan Kuliah HKL", "22/02/2027", "23/02/2027", "08:00", "17:00", "14", "mock/contoh-lampiran.pdf", "sijil-kardio.pdf", "x", ""],
    ["L002", "Siti Hajar", "Bengkel", "Bengkel Audit Klinikal", "JKWPKL", "Bilik Seminar CDC", "26/02/2027", "", "08:00", "13:00", "4", "", "", "x", ""],
    ["L003", "Irdina", "CME", "CME Luar: Neonatal Chest Physiotherapy", "Hospital Selayang", "Auditorium", "10/03/2027", "", "14:00", "16:30", "2.5", "", "", "x", ""]];
  if (SC !== "notab") SHEETS["Rekod Latihan"] = LATIH;
  CONFIG.CME_HTA.RANGE = "";

  // Sheet TIMEOFF (berasingan): nama penuh, masa sebagai teks hh:mm
  const TIMEOFF = [
    ["Bil","Nama Staf","Jawatan / Gred","Tarikh Time Off","Masa Mula","Masa Akhir","Jumlah Jam Diguna (jam:minit)","Jumlah Jam Diguna (perpuluhan)"],
    ["1","Siti Hajar binti Hassan","Pegawai Fisioterapi U44","16/02/2027","14:00","16:30","2:30","2.5"],
    ["2","Nur Izyan binti Kamal","Pegawai Fisioterapi U41","16/02/2027","08:00","09:00","1:00","1"],
    ["3","Ahmad Hafiz bin Yusof","Juru Fisioterapi U29","16/02/2027","15:00","17:00","2:00","2"],
    ["4","Farid bin Ismail","Pembantu Perawatan Kesihatan","18/02/2027","16:00","17:00","1:00",""],
    [null,null,null,null,null,null,null,null]
  ];
  if (SC !== "notimeoff") { CONFIG.TIMEOFF.SHEET_ID = "DEMO-TIMEOFF"; CONFIG.TIMEOFF.RANGE = ""; }

  /* ---- Jadual roster (format sheet JADUAL) ---- */
  const ROSTER = [["ID_Rekod","Sesi","Tarikh_Mula","Tarikh_Tamat","ID_Staf","Nama_Penuh","Nama_Panggilan","Jawatan","Kawasan","Hari","Hari_No","Slot","Masa","Aktiviti","Lokasi","Kekerapan","Catatan"]];
  const HR = ["ISNIN","SELASA","RABU","KHAMIS","JUMAAT"];
  const addR = (nama, jaw, kaw, plan) => plan.forEach(([d, slot, akt, lok, kek, cat]) => {
    ROSTER.push(["R" + String(ROSTER.length).padStart(4, "0"), "1/2027", "2027-01-01", "2027-06-30", "", nama, nama, jaw, kaw, HR[d - 1], String(d), slot,
      slot === "AM" ? "08:00-13:00" : "14:00-17:00", akt, lok || "", kek || "Setiap minggu", cat || ""]);
  });
  const wk = (am, pm, lok) => [1, 2, 3, 4, 5].flatMap(d => [[d, "AM", am, lok], [d, "PM", pm, lok]]);
  addR("Siti Hajar", "Pegawai Fisioterapi U44", "CDRC", [
    [1, "AM", "KLINIK HEMOFILIA", "Klinik"], [1, "AM", "PEDIATRIK MUSKULOSKELETAL & KARDIORESPIRATORI", "CDC 3"], [1, "PM", "PENGURUSAN"],
    [2, "AM", "PENGURUSAN"], [2, "PM", "PENGURUSAN"], [3, "AM", "PEDIATRIK MUSKULOSKELETAL & KARDIORESPIRATORI", "CDC 3"], [3, "PM", "PENGURUSAN"],
    [4, "AM", "PENGURUSAN"], [4, "PM", "MUSCLE CLINIC", "Klinik", "Minggu 1 & 2"], [4, "PM", "PENGURUSAN", "", "Minggu 3 & 4"],
    [5, "AM", "PEDIATRIK MUSKULOSKELETAL & KARDIORESPIRATORI", "CDC 3"], [5, "PM", "PENGURUSAN"]]);
  addR("Izyan", "Pegawai Fisioterapi U41", "CDRC", wk("PEDIATRIK HIDROTERAPI", "PEDIATRIK HIDROTERAPI", "HIDRO 1").concat([[1, "AM", "KLINIK BURN", "Klinik"], [5, "PM", "TUGAS BUKAN KLINIKAL"]])
    .filter(x => !(x[0] === 5 && x[1] === "PM" && x[2] === "PEDIATRIK HIDROTERAPI")));
  addR("Amirah", "Pegawai Fisioterapi U41", "WAD", wk("RAWATAN PESAKIT DALAM", "RAWATAN PESAKIT DALAM", "PICU, 9A, 9B").concat([[1, "AM", "KLINIK PALIATIF", "Klinik", "1 kali sebulan", "Minggu lain: rawatan wad"]]));
  addR("Muen", "Pegawai Fisioterapi U41", "CDRC", wk("PENYELENGGARAAN KAWASAN & LINEN", "PENYELENGGARAAN KAWASAN & LINEN", "CDRC (HIDROTERAPI)")
    .map(x => x[0] === 5 && x[1] === "PM" ? [5, "PM", "PEMBERSIHAN PERALATAN & STOR (2.45-5.00 PM)", "CDRC (HIDROTERAPI)"] : x));
  addR("Shafika", "Pegawai Fisioterapi U41", "WHU", wk("KESIHATAN WANITA", "KLINIK STAF", "WHU 2"));
  addR("Idayu", "Pegawai Fisioterapi U41", "WAD", wk("RAWATAN PESAKIT DALAM", "RAWATAN PESAKIT DALAM", "AICU, OHR, 10D, 7A, 7B, 7C, 7D, 8A, 8B, 8C"));
  addR("Irdina", "Pegawai Fisioterapi U41", "WAD", wk("RAWATAN PESAKIT DALAM", "RAWATAN PESAKIT DALAM", "NICU, 11A, 11B, 11C, KK7"));
  addR("Haziqah", "Pegawai Fisioterapi U41", "WAD", wk("RAWATAN PESAKIT DALAM", "RAWATAN PESAKIT DALAM", "PHDU, 10A, 10B, 10C"));
  addR("Pemegang Kosong", "", "WHU", [[2, "AM", "KESIHATAN WANITA"]]);   // nama tiada dalam tab Staf (ujian amaran)
  // Contoh pecahan wad: Idayu cuti Rabu 17 Feb, slot pagi diagih kepada Irdina dan Haziqah (10D, 7A, AICU, OHR belum diagih)
  { const rid = (ROSTER.find(r => r[6] === "Idayu" && r[10] === "3" && r[11] === "AM") || [])[0];
    GANTI.push(["G002","17/02/2027","Idayu","Pagi","8.00–1.00","RAWATAN PESAKIT DALAM","8A, 8B, 8C",rid,"Irdina","","Adha",""],
               ["G003","17/02/2027","Idayu","Pagi","8.00–1.00","RAWATAN PESAKIT DALAM","7B, 7C, 7D",rid,"Haziqah","","Adha",""],
               ["G004","16/02/2027","Izyan","Pagi","8.00–1.00","PEDIATRIK HIDROTERAPI","","","TIADA PENGGANTIAN (Tiada temujanji)","","Adha",""]); }
  // Giliran despatch PPK (tab DESPATCH dalam sheet roster)
  const DESP = [["Bil","Tarikh_Mula","Tarikh_Tamat","ID_Staf","Nama_Penuh","Nama_Panggilan","Tugasan","Catatan"],
    ["7","2027-02-15","2027-02-19","","Muen","Muen","DESPATCH PPK (PIGEON HOLE)",""],
    ["8","2027-02-22","2027-02-26","","Muen","Muen","DESPATCH PPK (PIGEON HOLE)",""]];
  if (SC !== "noroster") { CONFIG.ROSTER.SHEET_ID = "DEMO-ROSTER"; CONFIG.ROSTER.RANGE = ""; }

  window.MOCK_GVIZ = function (sheetId, sheet, range) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (SC === "fail") return reject(new Error("network"));
        if (sheetId === "DEMO-TIMEOFF") return resolve(table(TIMEOFF));
        if (sheetId === "DEMO-ROSTER" && sheet === "DESPATCH") return resolve(table(DESP));
        if (sheetId === "DEMO-ROSTER") return SC === "rosterfail" ? reject(new Error("network")) : resolve(table(ROSTER));
        if (sheetId === "DEMO-CUTI") return SC === "cutifail" ? reject(new Error("network")) : resolve(table(CUTI_STAF));
        // gviz sebenar: tab tiada -> pulangkan tab PERTAMA (bukan ralat)
        const rows = SHEETS[sheet] || SHEETS["Takwim 2027"];
        resolve(table(rows));
      }, 250);
    });
  };
})();
