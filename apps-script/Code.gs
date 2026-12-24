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
   - Tulis rekod ke tab "Tugasan Khas" (dicipta automatik jika tiada).
   - Simpan lampiran (PDF/JPG/PNG) dalam folder Drive peribadi anda;
     setiap fail dikongsi "Anyone with the link – Viewer" supaya staf boleh buka.
   - Semua tindakan perlu PIN admin. 5 PIN salah = dikunci 10 minit.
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
    checkPin_(req.pin);
    switch (req.action) {
      case "ping":   out = { ok: true }; break;
      case "create": out = withLock_(function () { return create_(req.data || {}, req.file); }); break;
      case "delete": out = withLock_(function () { return remove_(String(req.id || "")); }); break;
      case "settings": out = withLock_(function () { return settings_(req.sembunyi); }); break;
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

function create_(d, file) {
  var tajuk = clean_(d.tajuk, 200);
  var mula = toDate_(d.tarikh);
  var tamat = d.tamat ? toDate_(d.tamat) : null;
  var staf = (Array.isArray(d.staf) ? d.staf : []).map(function (x) { return clean_(x, 80).replace(/,/g, " "); }).filter(String);
  if (!tajuk) throw new Error("Tajuk wajib diisi.");
  if (!mula) throw new Error("Tarikh tidak sah.");
  if (tamat && tamat < mula) throw new Error("Tarikh tamat sebelum tarikh mula.");
  if (!staf.length) throw new Error("Pilih sekurang-kurangnya seorang staf.");
  if (staf.length > 150) throw new Error("Terlalu ramai staf dipilih.");

  var url = "", fname = "";
  if (file && file.b64) {
    var mime = String(file.mime || "");
    if (CFG.MIME_OK.indexOf(mime) < 0) throw new Error("Jenis fail tidak dibenarkan. Guna PDF, JPG atau PNG.");
    var bytes = Utilities.base64Decode(file.b64);
    if (bytes.length > CFG.MAX_MB * 1024 * 1024) throw new Error("Fail melebihi " + CFG.MAX_MB + " MB.");
    fname = clean_(file.name, 120).replace(/[\\/:*?"<>|]/g, "_") || "lampiran";
    var stamp = Utilities.formatDate(mula, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), "yyyyMMdd");
    var f = folder_().createFile(Utilities.newBlob(bytes, mime, stamp + " - " + fname));
    f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    url = f.getUrl();
  }

  var id = "K" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyMMddHHmmss") + Math.floor(Math.random() * 90 + 10);
  var row = [id, mula, tamat || "", clean_(d.masa, 60), tajuk, clean_(d.tempat, 200), staf.join(", "),
             url, fname, clean_(d.catatan, 500), clean_(d.oleh, 80), new Date()];
  var sh = sheet_();
  sh.appendRow(row);
  return { ok: true, id: id, lampiran: url, fail: fname };
}

function remove_(id) {
  if (!id) throw new Error("ID tiada.");
  var sh = sheet_();
  var vals = sh.getDataRange().getValues();
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === id) {
      var m = String(vals[i][7] || "").match(/\/d\/([\w-]+)/);
      if (m) { try { DriveApp.getFileById(m[1]).setTrashed(true); } catch (e) {} }
      sh.deleteRow(i + 1);
      return { ok: true };
    }
  }
  throw new Error("Rekod tidak dijumpai (mungkin sudah dipadam).");
}
