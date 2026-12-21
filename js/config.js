/* =====================================================================
   KONFIGURASI — satu-satunya tempat yang perlu ditukar.
   Untuk tahun baharu, tukar nama tab sahaja (cth. "Takwim 2028").
   ===================================================================== */
const CONFIG = {
  TAKWIM: {
    SHEET_ID: "1d6u5yUmVVSX27pSnJHGk_Xu-GeeDZUYYOhlbIKPbkhA",
    TAB: "Takwim 2027",                 // Bil, Tarikh, Hari, Bulan, Masa, Aktiviti, Kategori, Catatan
    TAB_CME: "CME 2027",                // header di baris 4
    CME_RANGE: "A4:H",
    TAB_CUTI_UMUM: "Cuti Umum WP KL 2027", // Tarikh, Hari, Cuti
    TAB_STAF: "Staf"                    // Nama Ringkas, Nama Penuh, Jawatan, Aktif
  },
  // Kosongkan SHEET_ID = modul tidak aktif (tiada ralat dipaparkan)
  CUTI_STAF: { SHEET_ID: "", TAB: "", SEMBUNYI_JENIS: ["Cuti Sakit", "Cuti Kecemasan"] },
  TUGASAN:   { SHEET_ID: "", TAB: "" },   // jadual kawasan klinikal (KIV)
  // Tugasan khas: tab dalam sheet takwim + URL web app Apps Script (apps-script/Code.gs)
  // Kosongkan API_URL = staf masih nampak tugasan, tetapi panel admin tidak aktif.
  TUGASAN_KHAS: { TAB: "Tugasan Khas", API_URL: "https://script.google.com/macros/s/AKfycbwmnpX_gWAESVC65reC5zajrb6uzi3HlNjt4CTbBqd49emOgYTsfptZ_sc2-oiftqfB/exec" },
  KAWASAN: ["Wad Paediatrik & O&G", "WHU", "CDC", "CDRC"],
  AMBANG_CUTI_PERATUS: 30,
  REFRESH_MIN: 3
};
