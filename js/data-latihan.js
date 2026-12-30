/* =====================================================================
   REKOD LATIHAN STAF — kursus, bengkel, conference, seminar, CME luar.
   Tab "Rekod Latihan" dalam sheet takwim (dicipta oleh Apps Script).
   Staf hantar sendiri melalui planner (tanpa PIN). Edit/padam: peranti yang
   menghantar (kod rekod disimpan dalam localStorage) atau admin (PIN).
   Rekod juga dikira sebagai "berkursus" (cuti staf) supaya masuk tugasan gantian.
   ===================================================================== */
const latihanOn = () => !!(CONFIG.LATIHAN && CONFIG.LATIHAN.TAB);
const LT_JENIS = ["Kursus", "Bengkel", "Conference", "Seminar", "CME", "Lain-lain"];
const LT_KOD_KEY = "hta-latihan-kod";
const ltKod = {
  all() { try { return JSON.parse(localStorage.getItem(LT_KOD_KEY) || "{}"); } catch (e) { return {}; } },
  get(id) { return this.all()[id] || ""; },
  set(id, kod) { const a = this.all(); if (kod) a[id] = kod; else delete a[id]; try { localStorage.setItem(LT_KOD_KEY, JSON.stringify(a)); } catch (e) {} }
};

function parseLatihan(res) {
  const tab = CONFIG.LATIHAN.TAB;
  requireCols(res, tab, ["id", "nama staf", "tajuk", "tarikh mula"]);
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const id = txt(pick(r, "id")), nama = txt(pick(r, "nama staf")), tajuk = txt(pick(r, "tajuk"));
    if (!id && !nama && !tajuk) return;
    const d = dateOf(pick(r, "tarikh mula"));
    if (!d) { warn(tab, `baris ${i + 2} (${tajuk || id}): tarikh mula tak sah`); return; }
    const a = ymd(d), t = dateOf(pick(r, "tarikh tamat")), b = t && ymd(t) >= a ? ymd(t) : a;
    const url = txt(pick(r, "sijil"));
    out.push({
      id: id || `row${i}`, nama, jenis: txt(pick(r, "jenis")) || "Kursus", tajuk,
      penganjur: txt(pick(r, "penganjur")), tempat: txt(pick(r, "tempat")), mula: a, tamat: b,
      masaMula: rawTxt(pick(r, "masa mula")), masaTamat: rawTxt(pick(r, "masa tamat")),
      jam: txt(pick(r, "jam cpd", "jam")),
      sijil: /^(https?:|blob:|mock\/)/.test(url) ? url : "", fail: txt(pick(r, "nama fail"))
    });
  });
  return out.sort((x, y) => x.mula.localeCompare(y.mula) || x.tajuk.localeCompare(y.tajuk));
}

function indexLatihan() {
  if (!S.latihan) return;
  const tab = CONFIG.LATIHAN.TAB;
  S.latihan.forEach(x => {
    const st = matchStaf(x.nama, tab);
    x.key = st ? st.key : "?" + normName(x.nama);
    x.ringkas = st ? st.ringkas : shortName(x.nama);
  });
}

// Sesi ikut masa: tamat <= 1.00 tgh = pagi; mula >= 2.00 ptg = petang; selain itu sepanjang hari
function ltHalf(x) {
  const a = toMin(x.masaMula), b = toMin(x.masaTamat);
  if (b != null && b <= 780) return "pagi";
  if (a != null && a >= 840) return "petang";
  return null;
}
const ltMasa = x => x.masaMula && x.masaTamat ? `${x.masaMula} – ${x.masaTamat}` : x.masaMula || "";
const ltWhen = x => (x.mula === x.tamat ? fmtShort(x.mula) : `${fmtShort(x.mula)} – ${fmtShort(x.tamat)}`) + (ltMasa(x) ? ` · ${ltMasa(x)}` : "");
// Bilangan hari bekerja (untuk ringkasan rekod)
function ltDays(x) {
  let n = 0, ds = x.mula;
  while (ds <= x.tamat && n < 400) { if (!isWeekend(ds) && !holsOn(ds).length) n++; ds = addDays(ds, 1); }
  return n || 1;
}
const ltMine = x => !!ltKod.get(x.id);

// Rekod latihan sebagai "cuti" jenis kursus (disuntik ke indexCuti)
function latihanAsCuti() {
  return (S.latihan || []).map(x => ({ row: 0, nama: x.nama, mula: x.mula, tamat: x.tamat, kawasan: "", kind: "kursus",
    label: x.jenis === "CME" ? "CME (luar)" : x.jenis, half: ltHalf(x), latihan: x.id }));
}
