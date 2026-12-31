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

/* Tiada penggantian: dipilih admin dengan sebab */
const GN_SEBAB = ["Tiada pesakit", "Tiada temujanji", "Klinik tutup", "Tiada pengganti"];
const noneTxt = sebab => `TIADA PENGGANTIAN${sebab ? ` (${sebab})` : ""}`;

/* Padankan nama dengan tab Staf */
function indexGantian() {
  if (!S.gantian) return;
  const tab = CONFIG.GANTIAN.TAB;
  const who = n => { const m = matchStaf(n, tab); return m ? { key: m.key, nama: m.ringkas } : { key: "?" + normName(n), nama: shortName(n) }; };
  S.gantian.forEach(g => {
    g.cutiS = who(g.cuti);
    const m = g.ganti.match(/^tiada penggantian\s*(?:\((.*)\))?/i);   // "TIADA PENGGANTIAN (Tiada pesakit)"
    g.none = !!m; g.sebab = m ? (m[1] || "").trim() : "";
    g.gantiS = m ? { key: "__none", nama: "Tiada penggantian" } : who(g.ganti);
  });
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

/* Staf tidak hadir pada tarikh: cuti / tugas luar, dan time off (ikut jam).
   Seorang yang bercuti penuh tidak dikira dua kali walaupun ada rekod time off. */
function absentOn(ds) {
  const out = cutiOnDay(ds).map(l => ({ ...l, range: cutiRange(l) }));
  const full = new Set(out.filter(l => !l.half || l.half === "separuh").map(l => l.key));
  (typeof timeoffOnDay === "function" ? timeoffOnDay(ds) : []).forEach(t => {
    if (full.has(t.key)) return;
    const a = toMin(t.mula), b = toMin(t.akhir);
    out.push({ key: t.key, nama: t.ringkas, known: t.key[0] !== "?", kind: "timeoff", label: "Time off", half: null,
      from: a, to: b != null && a != null && b > a ? b : null, range: [t.mula && t.akhir ? `${t.mula} – ${t.akhir}` : t.mula || "", toJam(t.jam)].filter(Boolean).join(" · ") });
  });
  return out;
}
// Slot roster yang terjejas oleh ketidakhadiran: cuti separuh hari ikut sesi; time off ikut jam yang bertindih
function absentSlots(lv, ds) {
  return rosterOnDay(lv.key, ds).filter(x => {
    if (lv.kind === "timeoff") return lv.from == null || lv.to == null || (x.from < lv.to && x.to > lv.from);
    return lv.half === "pagi" ? x.from < 780 : lv.half === "petang" ? x.from >= 780 : true;
  });
}

/* Slot roster yang perlu diganti pada tarikh: staf bercuti / bertugas luar / time off yang ada jadual rutin. */
function gantiNeeds(ds) {
  if (!S.roster) return [];
  const out = [];
  absentOn(ds).forEach(lv => {
    const list = absentSlots(lv, ds);
    if (!list.length) return;
    const p = rosterStaff().find(s => s.key === lv.key) || { key: lv.key, ringkas: lv.nama, kawasan: "" };
    list.forEach(x => out.push({ p, lv, x, c: coverOf(ds, lv.key, x) }));
  });
  return out.sort((a, b) => a.p.kawasan.localeCompare(b.p.kawasan) || a.p.ringkas.localeCompare(b.p.ringkas) || a.x.from - b.x.from);
}

/* Gabung slot Pagi + Petang yang tugasannya sama (aktiviti & lokasi sama, cth. wad pesakit dalam)
   menjadi satu unit agihan, jika agihan yang disimpan bagi kedua-dua slot sama.
   loose (borang admin): juga digabung jika satu slot belum diisi, supaya admin simpan sekali untuk kedua-dua.
   Pulangkan [{ p, lv, ns: [n...], x, merged }] mengikut susunan asal. */
const gnSig = n => JSON.stringify([n.c.gs.map(g => [g.none ? "~" + g.sebab : g.gantiS.key, n.c.all.length > 1 ? wardsOfGanti(g, n.x).slice().sort() : []]).sort(), (n.c.gs[0] || {}).catatan || ""]);
function gnUnits(needs, loose) {
  const out = [], used = new Set();
  needs.forEach((n, i) => {
    if (used.has(i)) return;
    used.add(i);
    const u = { p: n.p, lv: n.lv, ns: [n], idx: [i], x: n.x, merged: false };
    if (!n.x.allDay && isAM(n.x)) {
      const j = needs.findIndex((m, k) => !used.has(k) && m.p.key === n.p.key && !m.x.allDay && !isAM(m.x) &&
        m.x.aktiviti === n.x.aktiviti && (m.x.lokasi || "") === (n.x.lokasi || "") && (gnSig(m) === gnSig(n) || (loose && (!m.c.gs.length || !n.c.gs.length))));
      if (j >= 0) { used.add(j); u.ns.push(needs[j]); u.idx.push(j); u.merged = true; }
    }
    out.push(u);
  });
  return out;
}
const unitSlot = u => u.merged ? "Pagi & Petang" : slotOf(u.x);
const unitSpan = (u, ds) => u.merged ? `${spanTxt(u.ns[0].x, ds).split("–")[0]}–${spanTxt(u.ns[1].x, ds).split("–")[1]}` : spanTxt(u.x, ds);
const unitNote = u => (u.ns[0].c.gs[0] || {}).catatan || "";
