/* =====================================================================
   MODUL CUTI STAF — sheet berasingan, diisi oleh admin/kerani.
   Aktif hanya jika CONFIG.CUTI_STAF.SHEET_ID diisi.
   Lajur: Nama Staf, Tarikh Mula, Tarikh Tamat, Jenis Cuti
   PRIVASI: lajur Catatan/sebab TIDAK dibaca langsung.
   ===================================================================== */
const cutiOn = () => !!(CONFIG.CUTI_STAF && CONFIG.CUTI_STAF.SHEET_ID);

const KURSUS_RE = /kursus|tugas\s*luar|tugas\s*rasmi|bengkel|latihan|seminar|persidangan|konvensyen/i;

function cutiLabel(jenis) {
  const j = (jenis || "").trim();
  if (!j) return "Cuti";
  const hide = (CONFIG.CUTI_STAF.SEMBUNYI_JENIS || []).map(x => x.toLowerCase().trim());
  if (hide.some(h => j.toLowerCase().startsWith(h))) return "Cuti";
  return j;
}

function parseCuti(res) {
  const tab = CONFIG.CUTI_STAF.TAB || "Cuti Staf";
  requireCols(res, tab, ["nama", "tarikh mula"]);
  const recs = [];
  rowsOf(res).forEach((r, i) => {
    const nama = txt(pick(r, "nama staf", "nama"));
    const mc = pick(r, "tarikh mula", "mula"), tc = pick(r, "tarikh tamat", "tamat", "hingga");
    const mula = dateOf(mc), tamat = dateOf(tc) || mula;
    if (!nama && !mula) return;
    const row = i + 2;
    if (!nama) { warn(tab, `baris ${row}: Nama Staf kosong`); return; }
    if (!mula) { warn(tab, `baris ${row} (${nama}): Tarikh Mula tak sah "${rawTxt(mc)}"`); return; }
    if (rawTxt(tc) && !dateOf(tc)) warn(tab, `baris ${row} (${nama}): Tarikh Tamat tak sah "${rawTxt(tc)}" — dianggap sehari`);
    let a = ymd(mula), b = ymd(tamat);
    if (b < a) { warn(tab, `baris ${row} (${nama}): Tarikh Tamat sebelum Tarikh Mula — ditukar`); [a, b] = [b, a]; }
    const jenis = txt(pick(r, "jenis cuti", "jenis"));
    const sesiTxt = (jenis + " " + txt(pick(r, "sesi"))).toLowerCase();
    const half = /separuh|half|\b(pagi|petang)\b/.test(sesiTxt)
      ? (/petang/.test(sesiTxt) ? "petang" : /pagi/.test(sesiTxt) ? "pagi" : "separuh") : null;
    recs.push({
      row, nama, mula: a, tamat: b,
      kind: KURSUS_RE.test(jenis) ? "kursus" : "cuti",
      // separuh hari: label pendek (masa sesi dipaparkan berasingan)
      label: half && cutiLabel(jenis) !== "Cuti" && !KURSUS_RE.test(jenis) ? "Separuh hari" : cutiLabel(jenis), half
    });
  });
  return recs;
}

async function fetchCuti() {
  const C = CONFIG.CUTI_STAF;
  const res = await gviz(C.SHEET_ID, C.TAB || "");
  return parseCuti(res);
}

/* Pecahkan setiap rekod kepada hari bekerja (abaikan Sabtu, Ahad, cuti umum).
   Dipanggil semula setiap kali data takwim/cuti/staf berubah. */
function indexCuti() {
  const byDay = {};
  S.cutiDays = byDay;
  if (!S.cuti) return;
  const holSet = new Set(S.hols.map(h => h.date));
  const tab = CONFIG.CUTI_STAF.TAB || "Cuti Staf";
  S.cuti.forEach(rec => {
    const st = matchStaf(rec.nama, tab);
    let ds = rec.mula, n = 0;
    while (ds <= rec.tamat && n < 400) {
      if (!isWeekend(ds) && !holSet.has(ds)) {
        (byDay[ds] = byDay[ds] || []).push({
          key: st ? st.key : "?" + normName(rec.nama),
          nama: st ? st.ringkas : rec.nama,
          known: !!st, kind: rec.kind, label: rec.label, half: rec.half,
          mula: rec.mula, tamat: rec.tamat
        });
      }
      ds = addDays(ds, 1); n++;
    }
    if (n >= 400) warn(tab, `baris ${rec.row} (${rec.nama}): julat terlalu panjang — dipotong`);
  });
  // seorang hanya dikira sekali sehari (rekod bertindih)
  Object.keys(byDay).forEach(d => {
    const seen = new Set();
    byDay[d] = byDay[d].filter(x => !seen.has(x.key) && seen.add(x.key))
      .sort((x, y) => (x.kind === y.kind ? normName(x.nama).localeCompare(normName(y.nama)) : x.kind === "cuti" ? -1 : 1));
  });
}

const cutiOnDay = ds => (S.cutiDays && S.cutiDays[ds]) || [];
const myCuti = ds => S.me ? cutiOnDay(ds).find(x => x.key === S.me.key) || null : null;
const activeCount = () => S.staf ? S.staf.filter(s => s.aktif).length : 0;

/* Amaran Ketua Unit: >= AMBANG% staf aktif bercuti pada hari ada CME/mesyuarat */
function cutiAlert(ds) {
  const n = activeCount();
  if (!n) return null;
  const out = cutiOnDay(ds).filter(x => x.known).length;
  const pct = Math.round(out / n * 100);
  if (pct < CONFIG.AMBANG_CUTI_PERATUS) return null;
  const ev = eventsOn(ds).filter(e => e.cat === "cme" || e.cat === "mesy");
  return ev.length ? { pct, out, total: n, ev } : null;
}

/* teks ringkas: "Cuti Rehat · 3–7 Mac" */
function cutiRange(x) {
  if (x.mula === x.tamat) return fmtShort(x.mula) + (x.half && x.half !== "separuh" ? ` · sesi ${x.half}` : x.half ? " · separuh hari" : "");
  return `${fmtShort(x.mula)} – ${fmtShort(x.tamat)}`;
}
