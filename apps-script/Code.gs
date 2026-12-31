/* =====================================================================
   PLANNER UNIT FISIOTERAPI HTA — Backend Tugasan Khas (Google Apps Script)

   Cara pasang (sekali sahaja) — lihat README.md bahagian "Tugasan Khas":
   1. Buka Google Sheet takwim > Extensions > Apps Script.
   2. Padam kod contoh, tampal SELURUH fail ini, Save.
   3. Project Settings > Script Properties > Add property:
        ADMIN_PIN = (PIN admin, cth. 6 digit)
   4. Deploy > New deployment > Web app
        Execute as: Me      Who has access: Anyone
   5. Salin URL web app ke CONFIG.TUGASAN_KHAS.API_URL dalam js/config.js.

   Apa yang skrip ini buat:
   - Tulis rekod ke tab "Tugasan Khas" dan "Tugasan Gantian" (dicipta automatik jika tiada).
   - Simpan lampiran (PDF/JPG/PNG) dalam folder Drive peribadi anda;
     setiap fail dikongsi "Anyone with the link – Viewer" supaya staf boleh buka.
   - Semua tindakan perlu PIN admin. 5 PIN salah = dikunci 10 minit.
   - Kecuali rekod latihan staf (tab "Rekod Latihan"): staf hantar tanpa PIN;
     edit/padam perlu PIN admin atau kod rekod yang disimpan di peranti staf yang menghantar.
   ===================================================================== */

var CFG = {
  TAB: "Tugasan Khas",
  FOLDER_NAME: "Planner Fisioterapi HTA - Lampiran",
  MAX_MB: 10,
  MIME_OK: ["application/pdf", "image/jpeg", "image/png"]
};
var HEAD = ["ID", "Tarikh", "Tarikh Tamat", "Masa", "Tajuk", "Tempat", "Staf", "Lampiran", "Nama Fail", "Catatan", "Dicipta Oleh", "Dicipta Pada"];

function doGet() {
  return json_({ ok: true, service: "planner-fisio-hta" });
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    // Rekod latihan: staf boleh hantar tanpa PIN; edit/padam perlu PIN admin ATAU kod rekod (disimpan di peranti staf)
    if (/^latihan_/.test(String(req.action || ""))) return json_(latihanRoute_(req));
    checkPin_(req.pin);
    switch (req.action) {
      case "ping":   out = { ok: true }; break;
      case "create": out = withLock_(function () { return create_(req.data || {}, req.file); }); break;
      case "delete": out = withLock_(function () { return remove_(String(req.id || "")); }); break;
      case "update": out = withLock_(function () { return update_(String(req.id || ""), req.data || {}, req.file, !!req.buang); }); break;
      case "settings": out = withLock_(function () { return settings_(req.sembunyi); }); break;
      case "gantian": out = withLock_(function () { return gantian_(req.data || {}); }); break;
      default: throw new Error("Tindakan tidak sah.");
    }
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return json_(out);
}

/* ------------------------------------------------------------------ */
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function checkPin_(pin) {
  var real = PropertiesService.getScriptProperties().getProperty("ADMIN_PIN");
  if (!real) throw new Error("ADMIN_PIN belum ditetapkan dalam Script Properties.");
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get("pin_fails") || 0);
  if (fails >= 5) throw new Error("Terlalu banyak cubaan PIN. Cuba lagi selepas 10 minit.");
  if (String(pin || "") !== String(real)) {
    cache.put("pin_fails", String(fails + 1), 600);
    throw new Error("PIN tidak sah.");
  }
  cache.remove("pin_fails");
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CFG.TAB);
  if (!sh) {
    sh = ss.insertSheet(CFG.TAB);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:A").setNumberFormat("@");          // ID sebagai teks
    sh.getRange("B:C").setNumberFormat("dd/mm/yyyy");
    sh.getRange("D:D").setNumberFormat("@");          // Masa sebagai teks (elak tukar jadi jam)
  }
  return sh;
}

/* Tugasan gantian (tab "Tugasan Gantian"): satu baris = satu staf gantian bagi satu slot roster.
   Satu slot boleh dipecah kepada beberapa staf (lajur Lokasi = wad yang diagihkan kepada staf itu).
   Kunci slot = Tarikh + Staf Bercuti + Roster ID (atau Aktiviti jika tiada ID).
   Setiap simpanan menggantikan SEMUA baris bagi slot tersebut dengan senarai items; items kosong = buang. */
var HEAD_G = ["ID", "Tarikh", "Staf Bercuti", "Slot", "Masa", "Aktiviti", "Lokasi", "Roster ID", "Staf Gantian", "Catatan", "Dicipta Oleh", "Dicipta Pada"];
function sheetG_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), name = "Tugasan Gantian";
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, HEAD_G.length).setValues([HEAD_G]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:A").setNumberFormat("@");
    sh.getRange("B:B").setNumberFormat("dd/mm/yyyy");
    sh.getRange("E:E").setNumberFormat("@");
    sh.getRange("H:H").setNumberFormat("@");
  }
  return sh;
}
function gantian_(d) {
  var tarikh = toDate_(d.tarikh);
  if (!tarikh) throw new Error("Tarikh tidak sah.");
  var cuti = clean_(d.cuti, 80), akt = clean_(d.aktiviti, 200), rid = clean_(d.rid, 40);
  if (!cuti || !akt) throw new Error("Maklumat jadual tidak lengkap.");
  var items = (Array.isArray(d.items) ? d.items : []).map(function (it) {
    return { ganti: clean_(it && it.ganti, 80), lokasi: clean_(it && it.lokasi, 200) };
  }).filter(function (it) { return it.ganti; }).slice(0, 12);
  items.forEach(function (it) {
    if (it.ganti.toLowerCase() === cuti.toLowerCase()) throw new Error("Staf gantian sama dengan staf bercuti.");
  });
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  var sh = sheetG_(), vals = sh.getDataRange().getValues();
  for (var i = vals.length - 1; i >= 1; i--) {   // buang semua baris lama slot ini
    var v = vals[i][1], ds = v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : String(v);
    if (ds === String(d.tarikh) && String(vals[i][2]).trim().toLowerCase() === cuti.toLowerCase() &&
        (rid ? String(vals[i][7]).trim() === rid : String(vals[i][5]).trim() === akt)) sh.deleteRow(i + 1);
  }
  var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMddHHmmss"), ids = [];
  items.forEach(function (it, k) {
    var id = "G" + stamp + k + Math.floor(Math.random() * 90 + 10);
    ids.push(id);
    sh.appendRow([id, tarikh, cuti, clean_(d.slot, 20), clean_(d.masa, 40), akt, it.lokasi, rid, it.ganti, clean_(d.catatan, 300), clean_(d.oleh, 80), new Date()]);
  });
  return { ok: true, ids: ids };
}

/* Tetapan planner untuk semua staf (tab "Tetapan Planner": Kunci | Nilai | Dikemas Kini).
   sembunyi_kategori = senarai kunci kategori dipisah koma, cth "sosial,timeoff". */
function settings_(list) {
  var keys = (Array.isArray(list) ? list : []).map(function (k) { return String(k || "").trim().toLowerCase(); })
    .filter(function (k) { return /^[a-z0-9_-]{1,30}$/.test(k); }).slice(0, 40);
  var ss = SpreadsheetApp.getActiveSpreadsheet(), name = "Tetapan Planner";
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, 3).setValues([["Kunci", "Nilai", "Dikemas Kini"]]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:B").setNumberFormat("@");
  }
  var vals = sh.getDataRange().getValues(), row = 0;
  for (var i = 1; i < vals.length; i++) if (String(vals[i][0]).trim() === "sembunyi_kategori") { row = i + 1; break; }
  if (!row) row = Math.max(2, sh.getLastRow() + 1);
  sh.getRange(row, 1, 1, 3).setValues([["sembunyi_kategori", keys.join(","), new Date()]]);
  return { ok: true, sembunyi: keys };
}

function folder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("FOLDER_ID");
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(CFG.FOLDER_NAME);   // folder kekal peribadi
  props.setProperty("FOLDER_ID", f.getId());
  return f;
}

function clean_(s, max) { return String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max || 300); }
// Tarikh "yyyy-mm-dd" -> Date pada 12:00 tengah hari mengikut ZON WAKTU SHEET.
// (Bukan zon skrip: jika sheet bukan zon KL, tarikh tengah malam boleh teranjak ke hari sebelumnya.
//  Tengah hari beri ruang ±12 jam supaya tarikh kekal betul.)
function toDate_(s) {
  var m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  var chk = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (chk.getUTCMonth() !== Number(m[2]) - 1) return null;
  var tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  return Utilities.parseDate(m[1] + "-" + m[2] + "-" + m[3] + " 12:00", tz, "yyyy-MM-dd HH:mm");
}

// Semak & bersihkan medan borang (dikongsi create_ dan update_)
function fields_(d) {
  var tajuk = clean_(d.tajuk, 200);
  var mula = toDate_(d.tarikh);
  var tamat = d.tamat ? toDate_(d.tamat) : null;
  var staf = (Array.isArray(d.staf) ? d.staf : []).map(function (x) { return clean_(x, 80).replace(/,/g, " "); }).filter(String);
  if (!tajuk) throw new Error("Tajuk wajib diisi.");
  if (!mula) throw new Error("Tarikh tidak sah.");
  if (tamat && tamat < mula) throw new Error("Tarikh tamat sebelum tarikh mula.");
  if (!staf.length) throw new Error("Pilih sekurang-kurangnya seorang staf.");
  if (staf.length > 150) throw new Error("Terlalu ramai staf dipilih.");
  return { tajuk: tajuk, mula: mula, tamat: tamat, staf: staf };
}

// Muat naik lampiran ke folder Drive; pulangkan { url, fname }
function upload_(file, mula, prefix) {
  var mime = String(file.mime || "");
  if (CFG.MIME_OK.indexOf(mime) < 0) throw new Error("Jenis fail tidak dibenarkan. Guna PDF, JPG atau PNG.");
  var bytes = Utilities.base64Decode(file.b64);
  if (bytes.length > CFG.MAX_MB * 1024 * 1024) throw new Error("Fail melebihi " + CFG.MAX_MB + " MB.");
  var fname = clean_(file.name, 120).replace(/[\\/:*?"<>|]/g, "_") || "lampiran";
  var stamp = Utilities.formatDate(mula, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), "yyyyMMdd");
  var f = folder_().createFile(Utilities.newBlob(bytes, mime, (prefix ? prefix + " " : "") + stamp + " - " + fname));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: f.getUrl(), fname: fname };
}

function trashFile_(url) {
  var m = String(url || "").match(/\/d\/([\w-]+)/);
  if (m) { try { DriveApp.getFileById(m[1]).setTrashed(true); } catch (e) {} }
}

function create_(d, file) {
  var v = fields_(d);
  var up = file && file.b64 ? upload_(file, v.mula) : { url: "", fname: "" };
  var id = "K" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMddHHmmss") + Math.floor(Math.random() * 90 + 10);
  var row = [id, v.mula, v.tamat || "", clean_(d.masa, 60), v.tajuk, clean_(d.tempat, 200), v.staf.join(", "),
             up.url, up.fname, clean_(d.catatan, 500), clean_(d.oleh, 80), new Date()];
  sheet_().appendRow(row);
  return { ok: true, id: id, lampiran: up.url, fail: up.fname };
}

// Kemas kini tugasan sedia ada. Lampiran: fail baharu = ganti; buang = padam; selain itu kekal.
// "Dicipta Oleh" dan "Dicipta Pada" tidak diubah.
function update_(id, d, file, buang) {
  if (!id) throw new Error("ID tiada.");
  var v = fields_(d);
  var sh = sheet_(), vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) !== id) continue;
    var url = String(vals[i][7] || ""), fname = String(vals[i][8] || "");
    if (file && file.b64) {
      var up = upload_(file, v.mula);            // muat naik dahulu; padam lama hanya jika berjaya
      trashFile_(url); url = up.url; fname = up.fname;
    } else if (buang) { trashFile_(url); url = ""; fname = ""; }
    sh.getRange(i + 1, 2, 1, 9).setValues([[v.mula, v.tamat || "", clean_(d.masa, 60), v.tajuk, clean_(d.tempat, 200),
      v.staf.join(", "), url, fname, clean_(d.catatan, 500)]]);
    return { ok: true, id: id, lampiran: url, fail: fname };
  }
  throw new Error("Rekod tidak dijumpai (mungkin sudah dipadam).");
}

function remove_(id) {
  if (!id) throw new Error("ID tiada.");
  var sh = sheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === id) {
      trashFile_(vals[i][7]);
      sh.deleteRow(i + 1);
      return { ok: true };
    }
  }
  throw new Error("Rekod tidak dijumpai (mungkin sudah dipadam).");
}


/* =====================================================================
   REKOD LATIHAN STAF (tab "Rekod Latihan")
   Kursus / bengkel / conference / CME luar. Sijil (PDF/JPG/PNG) disimpan dalam folder Drive yang sama.
   Lajur Kod = cincangan SHA-256 kod rekod (kod sebenar hanya ada di peranti staf).
   ===================================================================== */
var HEAD_L = ["ID", "Nama Staf", "Jenis", "Tajuk", "Penganjur", "Tempat", "Tarikh Mula", "Tarikh Tamat",
              "Masa Mula", "Masa Tamat", "Jam CPD", "Sijil", "Nama Fail", "Kod", "Dihantar Pada"];
var JENIS_L = ["Kursus", "Bengkel", "Conference", "Seminar", "CME", "Lain-lain"];

function latihanRoute_(req) {
  try {
    var a = req.action;
    if (a === "latihan_add") return withLock_(function () { rateLimit_(); return latihanAdd_(req.data || {}, req.file); });
    if (a !== "latihan_update" && a !== "latihan_delete") throw new Error("Tindakan tidak sah.");
    var id = String(req.id || "");
    return withLock_(function () {
      var sh = sheetL_(), vals = sh.getDataRange().getValues();
      for (var i = 1; i < vals.length; i++) {
        if (String(vals[i][0]) !== id) continue;
        if (req.pin) checkPin_(req.pin);
        else if (!req.kod || hash_(req.kod) !== String(vals[i][13])) throw new Error("Rekod ini hanya boleh diubah oleh staf yang menghantarnya (peranti sama) atau admin.");
        if (a === "latihan_delete") { trashFile_(vals[i][11]); sh.deleteRow(i + 1); return { ok: true }; }
        var v = latihanFields_(req.data || {}), url = String(vals[i][11] || ""), fname = String(vals[i][12] || "");
        if (req.file && req.file.b64) { var up = upload_(req.file, v.mula, "Sijil"); trashFile_(url); url = up.url; fname = up.fname; }
        else if (req.buang) { trashFile_(url); url = ""; fname = ""; }
        sh.getRange(i + 1, 2, 1, 12).setValues([[v.nama, v.jenis, v.tajuk, v.penganjur, v.tempat, v.mula, v.tamat || "",
          v.masaMula, v.masaTamat, v.jam, url, fname]]);
        return { ok: true, id: id, sijil: url, fail: fname };
      }
      throw new Error("Rekod tidak dijumpai (mungkin sudah dipadam).");
    });
  } catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
}

function sheetL_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), name = "Rekod Latihan";
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, HEAD_L.length).setValues([HEAD_L]).setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.getRange("A:A").setNumberFormat("@");
    sh.getRange("G:H").setNumberFormat("dd/mm/yyyy");
    sh.getRange("I:J").setNumberFormat("@");
    sh.getRange("N:N").setNumberFormat("@");
  }
  return sh;
}

// Had 30 hantaran setiap 10 minit (elak spam kerana tindakan ini tanpa PIN)
function rateLimit_() {
  var c = CacheService.getScriptCache(), n = Number(c.get("lt_n") || 0);
  if (n >= 30) throw new Error("Terlalu banyak hantaran. Cuba lagi selepas 10 minit.");
  c.put("lt_n", String(n + 1), 600);
}
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)
    .map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}
// Nama mesti wujud dalam tab Staf (Nama Ringkas atau Nama Penuh)
function stafOk_(nama) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Staf");
  if (!sh) return true;
  var norm = function (x) { return String(x).toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim().replace(/^((pn|puan|en|encik|cik|dr|hj|hjh|tn|tuan)\s+)+/, ""); };
  var n = norm(nama), vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) for (var j = 0; j < Math.min(2, vals[i].length); j++)
    if (norm(vals[i][j]) === n) return true;
  return false;
}
function hhmm_(s) { var m = String(s || "").match(/^(\d{1,2}):(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? ("0" + m[1]).slice(-2) + ":" + m[2] : ""; }
function latihanFields_(d) {
  var nama = clean_(d.nama, 80), tajuk = clean_(d.tajuk, 200), jenis = clean_(d.jenis, 30);
  var mula = toDate_(d.mula), tamat = d.tamat ? toDate_(d.tamat) : null;
  if (!nama || !stafOk_(nama)) throw new Error("Nama staf tidak dijumpai dalam tab Staf.");
  if (JENIS_L.indexOf(jenis) < 0) throw new Error("Jenis latihan tidak sah.");
  if (!tajuk) throw new Error("Tajuk wajib diisi.");
  if (!mula) throw new Error("Tarikh mula tidak sah.");
  if (tamat && tamat < mula) throw new Error("Tarikh tamat sebelum tarikh mula.");
  var mm = hhmm_(d.masaMula), mt = hhmm_(d.masaTamat);
  if (mm && mt && mt <= mm) throw new Error("Masa tamat mesti selepas masa mula.");
  var jam = String(d.jam == null ? "" : d.jam).trim();
  if (jam && !/^\d{1,3}(\.\d{1,2})?$/.test(jam)) throw new Error("Jam CPD mesti nombor.");
  return { nama: nama, jenis: jenis, tajuk: tajuk, penganjur: clean_(d.penganjur, 200), tempat: clean_(d.tempat, 200),
           mula: mula, tamat: tamat, masaMula: mm, masaTamat: mt, jam: jam };
}
function latihanAdd_(d, file) {
  var v = latihanFields_(d);
  var up = file && file.b64 ? upload_(file, v.mula, "Sijil") : { url: "", fname: "" };
  var id = "L" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMddHHmmss") + Math.floor(Math.random() * 90 + 10);
  var kod = Utilities.getUuid();
  sheetL_().appendRow([id, v.nama, v.jenis, v.tajuk, v.penganjur, v.tempat, v.mula, v.tamat || "", v.masaMula, v.masaTamat, v.jam,
                       up.url, up.fname, hash_(kod), new Date()]);
  return { ok: true, id: id, kod: kod, sijil: up.url, fail: up.fname };
}
