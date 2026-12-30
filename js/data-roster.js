/* =====================================================================
   JADUAL ROSTER (Carta Penggunaan Masa): sheet roster berasingan, tab JADUAL.
   Satu baris = satu aktiviti staf pada satu hari & slot.
   Lajur: Sesi, Tarikh_Mula, Tarikh_Tamat, Nama_Penuh, Nama_Panggilan, Jawatan,
          Kawasan, Hari, Hari_No, Slot, Masa ("08:00-13:00"), Aktiviti, Lokasi,
          Kekerapan ("Setiap minggu" | "Minggu 1 & 2" | "1 kali sebulan"), Catatan
   ===================================================================== */
const rosterOn = () => !!(CONFIG.ROSTER && CONFIG.ROSTER.SHEET_ID && CONFIG.ROSTER.TAB);

const HARI_NO = { isnin: 1, selasa: 2, rabu: 3, khamis: 4, jumaat: 5, sabtu: 6, ahad: 7 };

// "2027-01-01", Date(2027,0,1) atau 01/01/2027 -> "2027-01-01"
function isoOf(cell) {
  const s = txt(cell), m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const d = dateOf(cell);
  return d ? ymd(d) : "";
}
// "08:00-13:00" -> [480, 780]
function rangeOf(s) {
  const m = String(s || "").match(/(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
  return b > a ? [a, b] : null;
}
// Masa dalam teks aktiviti, cth "(2.45-5.00 PM)" -> [885, 1020]
function rangeInText(s, slot) {
  const m = String(s || "").match(/\(?\s*(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})\s*(AM|PM|PG|PTG)?\s*\)?/i);
  if (!m) return null;
  const pm = /PM|PTG/i.test(m[5] || "") || slot === "PM";
  const h = x => (pm && x < 8 ? x + 12 : x);   // 2.45 PM -> 14:45; 12.30 kekal
  const a = h(+m[1]) * 60 + +m[2], b = h(+m[3]) * 60 + +m[4];
  return b > a ? [a, b] : null;
}
const stripTimeTxt = s => String(s || "").replace(/\s*\(\s*\d{1,2}[.:]\d{2}\s*[-–]\s*\d{1,2}[.:]\d{2}\s*(AM|PM|PG|PTG)?\s*\)/i, "").trim();

function parseRoster(res) {
  const tab = CONFIG.ROSTER.TAB;
  requireCols(res, tab, ["hari", "masa", "aktiviti"]);
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const row = i + 2;
    const nama = txt(pick(r, "nama_panggilan", "nama panggilan")) || txt(pick(r, "nama_penuh", "nama penuh", "nama"));
    const akt = txt(pick(r, "aktiviti"));
    if (!nama && !akt) return;
    if (!nama || !akt) { warn(tab, `baris ${row}: nama atau aktiviti kosong`); return; }
    const hariTxt = txt(pick(r, "hari")).toLowerCase();
    const dow = parseInt(txt(pick(r, "hari_no", "hari no")), 10) || HARI_NO[hariTxt] || 0;
    if (!dow) { warn(tab, `baris ${row} (${nama}): hari tak sah "${hariTxt}"`); return; }
    const slot = txt(pick(r, "slot")).toUpperCase();
    const rg = rangeInText(akt, slot) || rangeOf(txt(pick(r, "masa"))) || (slot === "PM" ? [840, 1020] : [480, 780]);
    out.push({
      id: txt(pick(r, "id_rekod", "id")) || "R" + row,
      sesi: txt(pick(r, "sesi")),
      mula: isoOf(pick(r, "tarikh_mula", "tarikh mula")), tamat: isoOf(pick(r, "tarikh_tamat", "tarikh tamat")),
      nama, penuh: txt(pick(r, "nama_penuh", "nama penuh")), jawatan: txt(pick(r, "jawatan")),
      kawasan: txt(pick(r, "kawasan")).toUpperCase(),
      dow, slot, from: rg[0], to: rg[1],
      aktiviti: stripTimeTxt(akt), lokasi: txt(pick(r, "lokasi")),
      kekerapan: txt(pick(r, "kekerapan")) || "Setiap minggu",
      catatan: txt(pick(r, "catatan"))
    });
  });
  return out;
}

/* ---------- Despatch PPK (giliran mingguan, sepanjang hari) ---------- */
function parseDespatch(res) {
  const tab = CONFIG.ROSTER.DESPATCH_TAB;
  requireCols(res, tab, ["tarikh_mula", "tugasan"]);
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const row = i + 2;
    const nama = txt(pick(r, "nama_panggilan", "nama panggilan")) || txt(pick(r, "nama_penuh", "nama penuh", "nama petugas", "nama"));
    const mula = isoOf(pick(r, "tarikh_mula", "tarikh mula")), tamat = isoOf(pick(r, "tarikh_tamat", "tarikh tamat")) || mula;
    if (!nama && !mula) return;
    if (!nama || !mula) { warn(tab, `baris ${row}: nama atau tarikh kosong`); return; }
    if (tamat < mula) { warn(tab, `baris ${row} (${nama}): tarikh tamat sebelum tarikh mula`); return; }
    out.push({ id: "DSP" + (txt(pick(r, "bil")) || row), nama, penuh: txt(pick(r, "nama_penuh", "nama penuh")), mula, tamat,
      aktiviti: txt(pick(r, "tugasan")) || "DESPATCH PPK", catatan: txt(pick(r, "catatan")) });
  });
  return out;
}
async function fetchDespatch() {
  const C = CONFIG.ROSTER;
  return parseDespatch(await gviz(C.SHEET_ID, C.DESPATCH_TAB, ""));
}
const despatchOn = () => !!(rosterOn() && CONFIG.ROSTER.DESPATCH_TAB);
function indexDespatch() {
  S.despBy = {};
  (S.despatch || []).forEach(x => {
    const st = matchStaf(x.nama, CONFIG.ROSTER.DESPATCH_TAB) || (x.penuh ? matchStaf(x.penuh, CONFIG.ROSTER.DESPATCH_TAB) : null);
    x.key = st ? st.key : "?" + normName(x.nama);
    x.ringkas = st ? st.ringkas : shortName(x.nama);
    (S.despBy[x.key] = S.despBy[x.key] || []).push(x);
  });
}
// Item despatch pada tarikh (hari bekerja dalam minggu bertugas): satu tugasan sepanjang hari
function despatchOnDay(key, ds) {
  const dow = parseYmd(ds).getDay();
  if (!dow || dow === 6) return [];
  const rows = (S.despBy && S.despBy[key]) || [];
  const r0 = ((S.rosterBy && S.rosterBy[key]) || [])[0] || {};
  return rows.filter(x => ds >= x.mula && ds <= x.tamat).map(x => ({ ...x, ringkas: x.ringkas, kawasan: r0.kawasan || "", sesi: r0.sesi || "",
    dow: dow, slot: "HARI", from: 480, to: 1020, allDay: true, desp: true, lokasi: "Pigeon hole", kekerapan: `Minggu ${fmtShort(x.mula)} – ${fmtShort(x.tamat)}`, pasti: true }));
}
const rosterById = id => (S.roster && S.roster.find(r => r.id === id)) || (S.despatch && S.despatch.find(r => r.id === id) && { from: 480, to: 1020, allDay: true }) || null;
const slotOf = x => x.allDay ? "Sepanjang hari" : slotName(x.from);
const despatchOf = ds => Object.keys(S.despBy || {}).flatMap(k => despatchOnDay(k, ds));

async function fetchRoster() {
  const C = CONFIG.ROSTER;
  return parseRoster(await gviz(C.SHEET_ID, C.TAB, C.RANGE || ""));
}

function indexRoster() {
  S.rosterBy = {};
  if (!S.roster) return;
  const tab = CONFIG.ROSTER.TAB;
  S.roster.forEach(x => {
    const st = matchStaf(x.nama, tab) || (x.penuh ? matchStaf(x.penuh, tab + " (nama penuh)") : null);
    x.key = st ? st.key : "?" + normName(x.nama);
    x.ringkas = st ? st.ringkas : shortName(x.nama);
    (S.rosterBy[x.key] = S.rosterBy[x.key] || []).push(x);
  });
}

/* Senarai staf yang ada roster, disusun ikut kawasan kemudian nama */
function rosterStaff() {
  return Object.keys(S.rosterBy || {}).map(k => {
    const rows = S.rosterBy[k], st = S.staf && S.staf.find(s => s.key === k);
    return { key: k, ringkas: rows[0].ringkas, penuh: (st && st.penuh) || rows[0].penuh || rows[0].nama,
             jawatan: (st && st.jawatan) || rows[0].jawatan, kawasan: rows[0].kawasan, rows };
  }).sort((a, b) => a.kawasan.localeCompare(b.kawasan) || a.ringkas.localeCompare(b.ringkas));
}

/* Kekerapan pada tarikh: true / false / null (tak pasti, cth "1 kali sebulan") */
function freqMatch(k, ds) {
  const s = (k || "").toLowerCase();
  if (!s || /setiap/.test(s)) return true;
  const nums = (s.match(/minggu\s*([\d\s&,dan]+)/) || [, ""])[1].match(/\d/g);
  if (nums) {
    const n = Math.min(Math.ceil(parseYmd(ds).getDate() / 7), 4);   // minggu ke-5 dikira minggu ke-4
    return nums.map(Number).includes(n);
  }
  return null;
}

/* Aktiviti roster staf pada tarikh (hari bekerja, dalam tempoh sesi) */
function rosterOnDay(key, ds) {
  const rows = (S.rosterBy && S.rosterBy[key]) || [];
  const d = parseYmd(ds), dow = d.getDay() || 7;
  return rows.filter(x => x.dow === dow && (!x.mula || ds >= x.mula) && (!x.tamat || ds <= x.tamat))
    .map(x => ({ ...x, pasti: freqMatch(x.kekerapan, ds) }))
    .filter(x => x.pasti !== false)
    .concat(despatchOnDay(key, ds), typeof keselRosterOnDay === "function" ? keselRosterOnDay(key, ds) : [])
    .sort((a, b) => a.from - b.from || (b.pasti === true) - (a.pasti === true));
}
const myRosterOn = ds => (S.me ? rosterOnDay(S.me.key, ds) : []);

const hm = m => `${Math.floor(m / 60)}:${pad2(m % 60)}`;
// 480 -> "8.00", 780 -> "1.00" (format 12 jam seperti carta asal)
const hm12 = m => { const h = Math.floor(m / 60) % 12 || 12; return `${h}.${pad2(m % 60)}`; };
const slotName = m => (m < 720 ? "Pagi" : m < 840 ? "Tengah hari" : "Petang");

/* Penyelia ikut nama (keutamaan) atau kawasan — CONFIG.ROSTER.PENYELIA */
function penyeliaOf(p) {
  const P = (CONFIG.ROSTER && CONFIG.ROSTER.PENYELIA) || {};
  const byName = P.STAF || {}, byArea = P.KAWASAN || {};
  const hit = Object.keys(byName).find(n => normName(n) === p.key);
  const nm = hit !== undefined ? byName[hit] : byArea[p.kawasan];
  if (!nm) return "";
  const st = matchStaf(nm, "Penyelia (config)");
  return st ? (st.penuh || st.ringkas) : nm;
}

/* Kalendar: petugas despatch pada satu hari (hari bekerja, bukan cuti umum) */
const despShown = () => !!(S.despatch && S.despatch.length && !S.off.has("despatch"));
function despOnDay(ds) {
  const dow = parseYmd(ds).getDay();
  if (!despShown() || !dow || dow === 6 || holsOn(ds).length) return [];
  return S.despatch.filter(x => ds >= x.mula && ds <= x.tamat);
}
const isMyDesp = x => !!(S.me && x.key === S.me.key);
function despDayHTML(ds) {
  const l = despOnDay(ds);
  if (!l.length) return "";
  return `<h3 class="sub-t">Despatch PPK</h3><div class="list">${l.map(x => `<div class="ocrow dsp-row${isMyDesp(x) ? " is-mine" : ""}">
    <span class="hr-body"><span class="hr-name">${ICO.mail}${esc(x.ringkas)}${isMyDesp(x) ? ` <span class="muted">(anda)</span>` : ""}</span>
    <span class="hr-lbl">Sepanjang hari · Pigeon hole · minggu ${esc(fmtShort(x.mula))} – ${esc(fmtShort(x.tamat))}</span></span></div>`).join("")}</div>`;
}
