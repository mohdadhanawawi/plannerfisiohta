/* Parser untuk setiap tab sheet. Validasi + amaran console untuk data yang meragukan. */
const CATS = [
  { k: "cme",     test: /cme/i,                      label: "CME" },
  { k: "mesy",    test: /mesyuarat/i,                label: "Mesyuarat" },
  { k: "kursus",  test: /kursus|latihan|bengkel/i,   label: "Kursus" },
  { k: "sosial",  test: /sambutan|sosial|majlis/i,   label: "Sambutan & Sosial" },
  { k: "kluster", test: /kluster/i,                  label: "Kluster" }
];
const CAT_ORDER = ["cme", "mesy", "kursus", "sosial", "kluster", "lain"];
function catOf(s) { s = s || ""; for (const c of CATS) if (c.test.test(s)) return c.k; return "lain"; }
const catLabel = k => (CATS.find(c => c.k === k) || { label: "Lain-lain" }).label;
const cv  = k => `var(--c-${k})`;
const cbg = k => `var(--c-${k}-bg)`;

function warn(tab, msg) { console.warn(`[Planner] ${tab}: ${msg}`); }

function requireCols(res, tab, needed) {
  const cols = colsOf(res);
  const miss = needed.filter(n => !cols.some(c => c === n || c.startsWith(n)));
  if (miss.length) throw new Error(`Tab "${tab}" tiada lajur: ${miss.join(", ")}`);
}

function parseCme(res) {
  const tab = CONFIG.TAKWIM.TAB_CME, map = {};
  rowsOf(res).forEach(r => {
    const d = dateOf(pick(r, "tarikh"));
    if (!d) { if (rawTxt(pick(r, "tarikh"))) warn(tab, `tarikh tak sah "${rawTxt(pick(r, "tarikh"))}" (baris ${r._row + 5})`); return; }
    map[ymd(d)] = {
      tajuk: txt(pick(r, "tajuk cme", "tajuk")),
      penceramah: txt(pick(r, "nama penceramah", "penceramah"))
    };
  });
  return map;
}

function parseTakwim(res, cmeMap) {
  const tab = CONFIG.TAKWIM.TAB;
  requireCols(res, tab, ["tarikh", "aktiviti"]);
  const events = [];
  rowsOf(res).forEach((r, i) => {
    const tc = pick(r, "tarikh"), d = dateOf(tc), akt = txt(pick(r, "aktiviti"));
    if (!d && !akt) return;                       // baris kosong
    if (!d)  { warn(tab, `"${akt}" tiada tarikh sah (baris ${i + 2}, nilai: "${rawTxt(tc)}")`); return; }
    if (!akt){ warn(tab, `baris ${i + 2} (${ymd(d)}) bertarikh tapi Aktiviti kosong — mungkin nilai hilang kerana jenis lajur`); return; }
    const kat = txt(pick(r, "kategori"));
    const e = {
      id: i, date: ymd(d), aktiviti: akt,
      kategori: kat || "Lain-lain", cat: catOf(kat || akt),
      masa: txt(pick(r, "masa")),
      // "Minggu ke-N" ialah nota dalaman — tidak dipaparkan
      catatan: txt(pick(r, "catatan")).replace(/^\s*minggu ke-?\s*\d+\s*$/i, "")
    };
    if (e.cat === "cme" && cmeMap[e.date]) e.cme = cmeMap[e.date];
    events.push(e);
  });
  events.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  return events;
}

function parseHols(res) {
  const tab = CONFIG.TAKWIM.TAB_CUTI_UMUM, hols = [];
  rowsOf(res).forEach((r, i) => {
    const tc = pick(r, "tarikh"), d = dateOf(tc), n = txt(pick(r, "cuti"));
    if (!d) { if (n && rawTxt(tc)) warn(tab, `tarikh tak sah "${rawTxt(tc)}" untuk "${n}" (baris ${i + 2})`); return; } // nota sumber di bawah jadual diabaikan
    if (!n) return;
    const tentative = /belum\s+disahkan/i.test(n);
    hols.push({ date: ymd(d), nama: n.replace(/\s*\(\s*belum\s+disahkan\s*\)\s*/i, "").trim(), tentative });
  });
  return hols.sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchTakwim() {
  const C = CONFIG.TAKWIM;
  const soft = tab => err => { warn(tab, `tak dapat dibaca (${err.message})`); return null; };
  const [tk, cme, cuti] = await Promise.all([
    gviz(C.SHEET_ID, C.TAB),
    gviz(C.SHEET_ID, C.TAB_CME, C.CME_RANGE).catch(soft(C.TAB_CME)),
    gviz(C.SHEET_ID, C.TAB_CUTI_UMUM).catch(soft(C.TAB_CUTI_UMUM))
  ]);
  return {
    events: parseTakwim(tk, cme ? parseCme(cme) : {}),
    hols: cuti ? parseHols(cuti) : []
  };
}
