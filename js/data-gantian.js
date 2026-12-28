/* =====================================================================
   MODUL TUGASAN GANTIAN — staf yang menggantikan tugasan roster
   (Jadual kawasan klinikal) bagi staf yang bercuti / bertugas luar.
   Dibaca daripada tab "Tugasan Gantian" dalam sheet takwim (gviz).
   Ditulis oleh admin melalui Apps Script (tindakan "gantian").
   ===================================================================== */
const gantianOn = () => !!(CONFIG.GANTIAN && CONFIG.GANTIAN.TAB && rosterOn());

function parseGantian(res) {
  const tab = CONFIG.GANTIAN.TAB;
  requireCols(res, tab, ["tarikh", "staf bercuti", "aktiviti", "staf gantian"]);
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const d = dateOf(pick(r, "tarikh")), cuti = txt(pick(r, "staf bercuti")), ganti = txt(pick(r, "staf gantian"));
    const akt = txt(pick(r, "aktiviti"));
    if (!cuti && !akt) return;
    if (!d) { warn(tab, `baris ${i + 2} (${cuti}): tarikh tak sah`); return; }
    if (!ganti) return;
    out.push({
      id: txt(pick(r, "id")) || `G${i}`, tarikh: ymd(d), cuti, ganti,
      slot: txt(pick(r, "slot")), masa: txt(pick(r, "masa")), aktiviti: akt, lokasi: txt(pick(r, "lokasi")),
      rid: txt(pick(r, "roster id")), catatan: txt(pick(r, "catatan"))
    });
  });
  return out.sort((a, b) => a.tarikh.localeCompare(b.tarikh));
}

/* Padankan nama dengan tab Staf */
function indexGantian() {
  if (!S.gantian) return;
  const tab = CONFIG.GANTIAN.TAB;
  const who = n => { const m = matchStaf(n, tab); return m ? { key: m.key, nama: m.ringkas } : { key: "?" + normName(n), nama: shortName(n) }; };
  S.gantian.forEach(g => { g.cutiS = who(g.cuti); g.gantiS = who(g.ganti); });
}

const gantiOnDay = ds => (S.gantian || []).filter(g => g.tarikh === ds);
// Senarai wad / lokasi dalam satu slot roster ("AICU, OHR, 10D" -> ["AICU","OHR","10D"])
const wardsOf = lok => String(lok || "").split(/\s*[,;\/]\s*/).map(w => w.trim()).filter(Boolean);
const sameSlot = (g, key, x) => g.cutiS && g.cutiS.key === key && (g.rid && x.id ? g.rid === x.id : g.aktiviti === x.aktiviti);
// Semua rekod gantian bagi satu slot (satu slot boleh dipecah kepada beberapa staf ikut wad)
const gantiFor = (ds, key, x) => gantiOnDay(ds).filter(g => sameSlot(g, key, x));
// Wad yang diagih kepada satu rekod gantian (kosong / sama dengan slot = semua wad)
function wardsOfGanti(g, x) {
  const all = wardsOf(x.lokasi), w = wardsOf(g.lokasi).filter(v => !all.length || all.includes(v));
  return w.length ? w : all;
}
// Liputan slot: { gs, all, left, full }
function coverOf(ds, key, x) {
  const gs = gantiFor(ds, key, x), all = wardsOf(x.lokasi);
  if (!gs.length) return { gs, all, left: all, full: false };
  const got = new Set(gs.flatMap(g => wardsOfGanti(g, x)));
  const left = all.filter(w => !got.has(w));
  return { gs, all, left, full: !left.length };
}
const myGantiOn = ds => S.me ? gantiOnDay(ds).filter(g => g.gantiS && g.gantiS.key === S.me.key) : [];

/* Slot roster yang perlu diganti pada tarikh: staf bercuti / bertugas luar yang ada jadual rutin.
   Cuti separuh hari: pagi -> slot pagi sahaja, petang -> slot petang sahaja. */
function gantiNeeds(ds) {
  if (!S.roster) return [];
  const out = [];
  cutiOnDay(ds).forEach(lv => {
    const list = rosterOnDay(lv.key, ds).filter(x => lv.half === "pagi" ? x.from < 780 : lv.half === "petang" ? x.from >= 780 : true);
    if (!list.length) return;
    const p = rosterStaff().find(s => s.key === lv.key) || { key: lv.key, ringkas: lv.nama, kawasan: "" };
    list.forEach(x => out.push({ p, lv, x, c: coverOf(ds, lv.key, x) }));
  });
  return out.sort((a, b) => a.p.kawasan.localeCompare(b.p.kawasan) || a.p.ringkas.localeCompare(b.p.ringkas) || a.x.from - b.x.from);
}
