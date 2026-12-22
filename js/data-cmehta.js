/* =====================================================================
   CME HTA (peringkat hospital): tab "CME HTA 2027" dalam sheet takwim,
   header baris 4. Satu baris = seorang peserta. Baris dikumpul ikut
   Tarikh + Masa + Tajuk menjadi satu sesi. Lajur Catatan TIDAK dibaca.
   ===================================================================== */
const cmehtaOn = () => !!(CONFIG.CME_HTA && CONFIG.CME_HTA.TAB);

function parseCmeHta(res) {
  const C = CONFIG.CME_HTA, tab = C.TAB;
  requireCols(res, tab, ["tarikh", "nama peserta"]);
  const hdr = +((C.RANGE || "").match(/^[A-Z]+(\d+)/i) || [0, 1])[1];
  const map = new Map(), dates = new Set();
  rowsOf(res).forEach((r, i) => {
    const row = i + hdr + 1;
    const nama = txt(pick(r, "nama peserta", "nama")).trim();
    const tc = pick(r, "tarikh"), d = dateOf(tc);
    if (d) dates.add(ymd(d));
    if (!nama) return;                                   // baris templat kosong
    if (!d) { warn(tab, `baris ${row} (${nama}): tarikh kosong / tak sah "${rawTxt(tc)}"`); return; }
    const masa = txt(pick(r, "masa")).trim(), tajuk = txt(pick(r, "tajuk cme", "tajuk")).trim();
    const k = [ymd(d), masa, tajuk].join("|");
    if (!map.has(k)) map.set(k, { id: "H" + map.size, date: ymd(d), masa, tajuk, names: [] });
    const s = map.get(k);
    if (!s.names.some(n => normName(n) === normName(nama))) s.names.push(nama);
  });
  const list = [...map.values()].sort((a, b) => a.date.localeCompare(b.date) || a.masa.localeCompare(b.masa));
  return { list, dates: dates.size };
}

function indexCmeHta() {
  S.chBy = {};
  if (!S.cmehta) return;
  const tab = CONFIG.CME_HTA.TAB;
  S.cmehta.list.forEach(s => {
    s.peserta = s.names.map(n => { const m = matchStaf(n, tab); return m ? { key: m.key, nama: m.ringkas } : { key: "?" + normName(n), nama: shortName(n) }; });
    (S.chBy[s.date] = S.chBy[s.date] || []).push(s);
  });
}

const cmehtaShown = () => !!(S.cmehta && S.cmehta.list.length && !S.off.has("cmehta"));
const cmehtaOnDay = ds => (S.chBy && S.chBy[ds]) || [];
const isMyCh = s => !!(S.me && s.peserta && s.peserta.some(p => p.key === S.me.key));
const myCmehtaOn = ds => cmehtaOnDay(ds).filter(isMyCh);
const chTitle = s => s.tajuk || "CME HTA";
function cmehtaInMonth() {
  return cmehtaShown() ? S.cmehta.list.filter(s => yOf(s.date) === S.year && mOf(s.date) === S.month) : [];
}
function cmehtaFrom(from, n, mineOnly) {
  return (S.cmehta ? S.cmehta.list : []).filter(s => s.date >= from && (!mineOnly || isMyCh(s))).slice(0, n);
}

/* Baris sesi CME HTA (senarai / panel hari) */
function chRowHTML(s, opt = {}) {
  const d = parseYmd(s.date), mine = isMyCh(s);
  const names = s.peserta.map(p => esc(p.nama) + (S.me && p.key === S.me.key ? ` <span class="muted">(anda)</span>` : "")).join(", ");
  return `<div class="chrow${mine ? " is-mine" : ""}${s.date < todayStr() ? " is-past" : ""}">
    ${opt.noDate ? "" : `<span class="hr-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="hr-body">
      <span class="ch-meta"><span class="ch-tag">${ICO.users}CME HTA</span>${s.masa ? `<span class="it-time">${ICO.clock}${esc(s.masa)}</span>` : ""}</span>
      <span class="hr-name">${esc(chTitle(s))}</span>
      <span class="ch-ppl">Peserta (${s.peserta.length}): ${names}</span>
    </span></div>`;
}
