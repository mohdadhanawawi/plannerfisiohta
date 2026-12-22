/* =====================================================================
   REKOD TIME OFF (penggunaan lebihan jam): sheet TIMEOFF berasingan,
   tab "Rekod Time Off", header baris 4. Julat A-H sahaja: lajur Status
   (baki KLM) dan Catatan TIDAK dibaca (privasi).
   Lajur: Nama Staf, Tarikh Time Off, Masa Mula, Masa Akhir, Jumlah Jam (perpuluhan)
   ===================================================================== */
const timeoffOn = () => !!(CONFIG.TIMEOFF && CONFIG.TIMEOFF.SHEET_ID && CONFIG.TIMEOFF.TAB);

// Masa: "Date(1899,11,30,14,0,0)" (gviz) atau teks "14:00" -> "14:00"
function timeOf(cell) {
  if (!cell) return "";
  const v = String(cell.v ?? ""), m = v.match(/^Date\(\d+,\d+,\d+,(\d+),(\d+)/);
  if (m) return pad2(+m[1]) + ":" + pad2(+m[2]);
  const t = String(cell.f ?? v).match(/(\d{1,2})[:.](\d{2})/);
  return t ? pad2(+t[1]) + ":" + t[2] : "";
}
const toMin = s => { const m = (s || "").match(/^(\d+):(\d+)$/); return m ? +m[1] * 60 + +m[2] : null; };

function parseTimeoff(res) {
  const C = CONFIG.TIMEOFF, tab = C.TAB;
  requireCols(res, tab, ["nama", "tarikh"]);
  const hdr = +((C.RANGE || "").match(/^[A-Z]+(\d+)/i) || [0, 1])[1];
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const row = i + hdr + 1;
    const nama = txt(pick(r, "nama staf", "nama"));
    const tc = pick(r, "tarikh time off", "tarikh"), d = dateOf(tc);
    if (!nama && !d) return;
    if (!nama) { warn(tab, `baris ${row}: Nama Staf kosong`); return; }
    if (!d) { warn(tab, `baris ${row} (${nama}): tarikh tak sah "${rawTxt(tc)}"`); return; }
    const mula = timeOf(pick(r, "masa mula", "mula")), akhir = timeOf(pick(r, "masa akhir", "masa tamat", "akhir", "tamat"));
    let jam = parseFloat(txt(pick(r, "jumlah jam diguna (perpuluhan)", "jumlah jam (perpuluhan)")));
    if (!isFinite(jam) && toMin(mula) != null && toMin(akhir) != null) jam = ((toMin(akhir) - toMin(mula) + 1440) % 1440) / 60;
    out.push({ date: ymd(d), nama, mula, akhir, jam: isFinite(jam) ? Math.round(jam * 100) / 100 : null });
  });
  out.sort((a, b) => a.date.localeCompare(b.date) || (a.mula || "").localeCompare(b.mula || ""));
  return out;
}

async function fetchTimeoff() {
  const C = CONFIG.TIMEOFF;
  return parseTimeoff(await gviz(C.SHEET_ID, C.TAB, C.RANGE || ""));
}

function indexTimeoff() {
  S.toBy = {};
  if (!S.timeoff) return;
  const tab = CONFIG.TIMEOFF.TAB;
  S.timeoff.forEach(t => {
    const st = matchStaf(t.nama, tab);
    t.key = st ? st.key : "?" + normName(t.nama);
    t.ringkas = st ? st.ringkas : shortName(t.nama);
    (S.toBy[t.date] = S.toBy[t.date] || []).push(t);
  });
}

const timeoffShown = () => !!(S.timeoff && S.timeoff.length && !S.off.has("timeoff"));
const timeoffOnDay = ds => (S.toBy && S.toBy[ds]) || [];
const isMyTo = t => !!(S.me && t.key === S.me.key);
const myTimeoffOn = ds => timeoffOnDay(ds).filter(isMyTo);
function toJam(j) {
  if (j == null) return "";
  const h = Math.floor(j), m = Math.round((j - h) * 60);
  return h && m ? `${h} jam ${m} minit` : h ? `${h} jam` : `${m} minit`;
}
const toWhen = t => [t.mula && t.akhir ? `${t.mula} – ${t.akhir}` : t.mula || "", toJam(t.jam)].filter(Boolean).join(" · ");

/* Baris time off (senarai) */
function toRowHTML(t, opt = {}) {
  const d = parseYmd(t.date);
  return `<div class="torow${isMyTo(t) ? " is-mine" : ""}">
    ${opt.noDate ? "" : `<span class="hr-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="hr-body"><span class="hr-name">${ICO.clock}${esc(t.ringkas)}${isMyTo(t) ? ` <span class="muted">(anda)</span>` : ""}</span>
    <span class="hr-lbl">Time off${toWhen(t) ? " · " + esc(toWhen(t)) : ""}</span></span>
  </div>`;
}
