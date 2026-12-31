/* =====================================================================
   KONFIGURASI — satu-satunya tempat yang perlu ditukar.
   Untuk tahun baharu, tukar nama tab sahaja (cth. "Takwim 2028").
   ===================================================================== */
const CONFIG = {
  TAKWIM: {
    SHEET_ID: "1d6u5yUmVVSX27pSnJHGk_Xu-GeeDZUYYOhlbIKPbkhA",
    TAB: "Takwim 2027",                 // Bil, Tarikh, Hari, Bulan, Masa, Aktiviti, Kategori, Catatan
    TAB_CME: "CME Unit 2027",           // header di baris 4
    CME_RANGE: "A4:H",
    TAB_CUTI_UMUM: "Cuti Umum WP KL 2027", // Tarikh, Hari, Cuti
    TAB_STAF: "Staf"                    // Nama Ringkas, Nama Penuh, Jawatan, Aktif
  },
  // Kosongkan SHEET_ID = modul tidak aktif (tiada ralat dipaparkan)
  // Rekod cuti: tab CUTI dalam sheet takwim yang sama. Header di baris 4, lajur A-F sahaja
  // (lajur H dan seterusnya ialah jadual formula, tidak dibaca).
  // SEMBUNYI_JENIS: jenis yang dipaparkan sebagai "Cuti" sahaja (privasi).
  CUTI_STAF: {
    SHEET_ID: "1d6u5yUmVVSX27pSnJHGk_Xu-GeeDZUYYOhlbIKPbkhA", TAB: "CUTI", RANGE: "A4:F",
    SEMBUNYI_JENIS: []   // kosong = semua jenis dipapar. Contoh: ["MC AWAM", "MC SWASTA", "EL"]
  },
  // Tugasan khas: tab dalam sheet takwim + URL web app Apps Script (apps-script/Code.gs)
  // Kosongkan API_URL = staf masih nampak tugasan, tetapi panel admin tidak aktif.
  // Jadual oncall: tab ONCALL dalam sheet takwim, header baris 4, lajur A-E
  ONCALL: { TAB: "ONCALL", RANGE: "A4:E" },
  // Tugasan keselamatan: tab KESELAMATAN, header baris 5 (data dari baris 6), lajur A-I ikut kedudukan
  KESELAMATAN: { TAB: "KESELAMATAN", RANGE: "A5:I" },
  // Rekod latihan staf (kursus/bengkel/conference/CME luar): dicipta oleh Apps Script bila rekod pertama dihantar
  LATIHAN: { TAB: "Rekod Latihan" },
  // CME HTA (peringkat hospital): satu baris = seorang peserta. Julat A-E (lajur Catatan tak dibaca)
  CME_HTA: { TAB: "CME HTA 2027", RANGE: "A4:E" },
  // Tetapan untuk semua staf (dicipta oleh Apps Script bila admin simpan kali pertama)
  TETAPAN: { TAB: "Tetapan Planner" },
  // Tugasan gantian (staf ganti tugasan roster staf yang bercuti) — ditulis oleh admin melalui Apps Script
  GANTIAN: { TAB: "Tugasan Gantian" },
  // Rekod time off: sheet TIMEOFF berasingan. Julat A4:H sahaja (Status & Catatan tidak dibaca)
  TIMEOFF: { SHEET_ID: "17-PYAXfRbAi01hdM7f7UxIJj92ltTS6mSmyTFAQDQWc", TAB: "Rekod Time Off", RANGE: "A4:H" },
  TUGASAN_KHAS: { TAB: "Tugasan Khas", API_URL: "https://script.google.com/macros/s/AKfycbwmnpX_gWAESVC65reC5zajrb6uzi3HlNjt4CTbBqd49emOgYTsfptZ_sc2-oiftqfB/exec" },
  // Jadual roster (Carta Penggunaan Masa): sheet roster berasingan, tab JADUAL (satu baris = satu aktiviti)
  ROSTER: {
    SHEET_ID: "1uAUq2N2iG2-dwvI5LLsZm9hwPjOBr-2zkbB8NSwU6ls", TAB: "JADUAL",
    DESPATCH_TAB: "DESPATCH",   // giliran mingguan despatch PPK (Tarikh_Mula, Tarikh_Tamat, Nama, Tugasan)
    TAJUK: "CARTA PENGGUNAAN MASA KAKITANGAN UNIT FISIOTERAPI, HOSPITAL TUNKU AZIZAH",
    // [label, mula, tamat, hari (1=Isnin ... 5=Jumaat; kosong = semua hari)]
    REHAT: [["TEA BREAK", "10:30", "10:50"], ["REHAT", "13:00", "14:00", [1, 2, 3, 4]], ["REHAT", "12:15", "14:45", [5]]],
    // Penyelia dalam carta: ikut nama staf dahulu, kemudian ikut kawasan. Nama = Nama Ringkas tab Staf.
    PENYELIA: {
      STAF: { "Siti Hajar": "Adha", "Lily": "Adha", "Ashikin": "Amirah", "Faiqa": "Amirah", "Muin": "Amirah", "Izyan": "Siti Hajar", "Selvi": "Siti Hajar", "Amirah": "Siti Hajar", "Adha": "" },
      KAWASAN: { "CDRC": "Izyan", "WHU": "Selvi", "WAD": "Amirah" }
    }
  },
  KAWASAN: ["INPATIENT", "CDRC", "WHU", "PPK"],
  AMBANG_CUTI_PERATUS: 30,
  REFRESH_MIN: 3
};
