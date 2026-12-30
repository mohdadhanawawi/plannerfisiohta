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
const catLabel = k => k === "khas" ? "Tugasan khas" : k === "oncall" ? "Oncall" : k === "timeoff" ? "Time off" : k === "cmehta" ? "CME HTA" : k === "kesel" ? "Keselamatan" : k === "despatch" ? "Despatch" : (CATS.find(c => c.k === k) || { label: "Lain-lain" }).label;
const cv  = k => `var(--c-${k})`;
const cbg = k => `var(--c-${k}-bg)`;

function warn(tab, msg) { console.warn(`[Planner] ${tab}: ${msg}`); }

function requireCols(res, tab, needed) {
  const cols = colsOf(res);
  const miss = needed.filter(n => !cols.some(c => c === n || c.startsWith(n)));
  if (miss.length) throw new Error(miss.length === needed.length
    ? `Tab "${tab}" tidak dijumpai atau header tidak sepadan (perlu lajur: ${needed.join(", ")})`
    : `Tab "${tab}" tiada lajur: ${miss.join(", ")}`);
}

function parseCme(res) {
  const tab = CONFIG.TAKWIM.TAB_CME, map = {};
  requireCols(res, tab, ["tarikh", "tajuk"]);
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

/* Nama penceramah: nama ringkas jika staf unit (tanpa amaran jika penceramah luar) */
function spkName(n) {
  if (!n) return "";
  const k = normName(n), st = (S.staf || []).find(s => s.key === k || (s.penuh && normName(s.penuh) === k));
  return st ? st.ringkas : shortName(n);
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
  requireCols(res, tab, ["tarikh", "cuti"]);
  rowsOf(res).forEach((r, i) => {
    const tc = pick(r, "tarikh"), d = dateOf(tc), n = txt(pick(r, "cuti"));
    if (!d) { if (n && rawTxt(tc)) warn(tab, `tarikh tak sah "${rawTxt(tc)}" untuk "${n}" (baris ${i + 2})`); return; } // nota sumber di bawah jadual diabaikan
    if (!n) return;
    const tentative = /belum\s+disahkan/i.test(n);
    hols.push({ date: ymd(d), nama: n.replace(/\s*\(\s*belum\s+disahkan\s*\)\s*/i, "").trim(), tentative });
  });
  return hols.sort((a, b) => a.date.localeCompare(b.date));
}

/* ---------- Staf ---------- */
// Padanan nama: huruf kecil, trim, abaikan gelaran (Pn, Cik, En, Dr, Hj…)
const TITLE_RE = /^(?:(?:pn|puan|cik|en|encik|tn|tuan|dr|prof|mr|mrs|ms|miss|hj|haji|hjh|hajah|datin|dato|datuk)\s+)+/;
function normName(s) {
  return String(s || "").toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim().replace(TITLE_RE, "").trim();
}
const isNo = v => /^(tidak|tak|no|n|0|false|x)$/i.test(String(v || "").trim());

function parseStaf(res) {
  const tab = CONFIG.TAKWIM.TAB_STAF;
  requireCols(res, tab, ["nama ringkas"]);
  const out = [], seen = new Set();
  rowsOf(res).forEach((r, i) => {
    const ringkas = shortName(txt(pick(r, "nama ringkas")));
    if (!ringkas) return;
    const key = normName(ringkas);
    if (seen.has(key)) { warn(tab, `nama "${ringkas}" berulang (baris ${i + 2}) — diabaikan`); return; }
    seen.add(key);
    out.push({
      key, ringkas,
      penuh: txt(pick(r, "nama penuh")),
      jawatan: txt(pick(r, "jawatan")),
      aktif: !isNo(txt(pick(r, "aktif")))
    });
  });
  return out;
}

/* Nama ringkas untuk paparan: buang gelaran (Pn, En, Cik, Dr, Hj...) dan
   potong pada bin/binti/a/p/a/l/@. Cth "Pn. Nurul Ashikin Binti Razali" -> "Nurul Ashikin". */
function shortName(n) {
  let s = String(n || "").replace(/\s+/g, " ").trim();
  const T = /^(pn|puan|cik|en|encik|tn|tuan|dr|hj|hjh|haji|hajah|prof|ts|ir|datin|dato'?|datuk|sr)\.?\s+/i;
  let prev; do { prev = s; s = s.replace(T, ""); } while (s !== prev);
  s = s.split(/\s+(?:bin|binti|bt|bte|b\.|a\/l|a\/p|s\/o|d\/o)\s+|\s*@\s*/i)[0].trim();
  return s || String(n || "").trim();
}

/* Cari staf ikut nama dalam sheet cuti/tugasan. Padanan tepat dulu, kemudian
   padanan nama penuh / awalan unik. Nama tak padan dilog sekali sahaja. */
const _unmatched = new Set();
function matchStaf(name, source) {
  if (!S.staf) return null;
  const k = normName(name);
  if (!k) return null;
  let m = S.staf.find(s => s.key === k) || S.staf.find(s => s.penuh && normName(s.penuh) === k);
  if (!m) {
    const c = S.staf.filter(s => s.key.startsWith(k) || k.startsWith(s.key));
    if (c.length === 1) m = c[0];
  }
  if (!m && !_unmatched.has(source + "|" + k)) {
    _unmatched.add(source + "|" + k);
    warn(source, `nama "${name}" tiada dalam tab ${CONFIG.TAKWIM.TAB_STAF}`);
  }
  return m || null;
}

/* Tab "Tetapan Planner" (Kunci | Nilai). Tab tiada -> gviz pulang tab pertama -> requireCols gagal -> null */
function parseTetapan(res) {
  requireCols(res, CONFIG.TETAPAN.TAB, ["kunci", "nilai"]);
  const out = { hidden: [] };
  rowsOf(res).forEach(r => {
    if (txt(pick(r, "kunci")).trim().toLowerCase() === "sembunyi_kategori")
      out.hidden = txt(pick(r, "nilai")).split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  });
  return out;
}

async function fetchTakwim() {
  const C = CONFIG.TAKWIM;
  const soft = tab => err => { warn(tab, `tak dapat dibaca (${err.message})`); return null; };
  const [tk, cme, cuti, stf, khs, onc, chs, tet, gnt, ksl, lat] = await Promise.all([
    gviz(C.SHEET_ID, C.TAB),
    gviz(C.SHEET_ID, C.TAB_CME, C.CME_RANGE).catch(soft(C.TAB_CME)),
    gviz(C.SHEET_ID, C.TAB_CUTI_UMUM).catch(soft(C.TAB_CUTI_UMUM)),
    C.TAB_STAF ? gviz(C.SHEET_ID, C.TAB_STAF).catch(soft(C.TAB_STAF)) : null,
    CONFIG.TUGASAN_KHAS && CONFIG.TUGASAN_KHAS.TAB ? gviz(C.SHEET_ID, CONFIG.TUGASAN_KHAS.TAB).catch(soft(CONFIG.TUGASAN_KHAS.TAB)) : null,
    oncallOn() ? gviz(C.SHEET_ID, CONFIG.ONCALL.TAB, CONFIG.ONCALL.RANGE || "").catch(soft(CONFIG.ONCALL.TAB)) : null,
    cmehtaOn() ? gviz(C.SHEET_ID, CONFIG.CME_HTA.TAB, CONFIG.CME_HTA.RANGE || "").catch(soft(CONFIG.CME_HTA.TAB)) : null,
    CONFIG.TETAPAN ? gviz(C.SHEET_ID, CONFIG.TETAPAN.TAB).catch(() => null) : null,
    gantianOn() ? gviz(C.SHEET_ID, CONFIG.GANTIAN.TAB).catch(() => null) : null,
    keselOn() ? gviz(C.SHEET_ID, CONFIG.KESELAMATAN.TAB, CONFIG.KESELAMATAN.RANGE || "").catch(soft(CONFIG.KESELAMATAN.TAB)) : null,
    latihanOn() ? gviz(C.SHEET_ID, CONFIG.LATIHAN.TAB).catch(() => null) : null
  ]);
  // Nota: gviz memulangkan tab PERTAMA jika nama tab tiada — semakan header mengesan kes ini
  const safe = (fn, res, tab, fb) => { if (!res) return fb; try { return fn(res); } catch (e) { if (tab !== CONFIG.TUGASAN_KHAS.TAB) warn(tab, e.message); return fb; } };
  const staf = safe(parseStaf, stf, C.TAB_STAF, null);
  return {
    events: parseTakwim(tk, safe(parseCme, cme, C.TAB_CME, {})),
    hols: safe(parseHols, cuti, C.TAB_CUTI_UMUM, []),
    staf,                                  // null = tab Staf tiada / tak dapat dibaca
    khas: safe(parseKhas, khs, CONFIG.TUGASAN_KHAS.TAB, null), // null = tab Tugasan Khas belum wujud
    oncall: oncallOn() ? safe(parseOncall, onc, CONFIG.ONCALL.TAB, null) : null,
    cmehta: cmehtaOn() ? safe(parseCmeHta, chs, CONFIG.CME_HTA.TAB, null) : null,
    tetapan: tet ? (() => { try { return parseTetapan(tet); } catch (e) { return null; } })() : null,  // null = tab belum wujud
    latihan: lat ? (() => { try { return parseLatihan(lat); } catch (e) { return null; } })() : null,   // null = tab belum wujud
    kesel: keselOn() ? safe(parseKesel, ksl, CONFIG.KESELAMATAN.TAB, null) : null,
    gantian: gnt ? (() => { try { return parseGantian(gnt); } catch (e) { return null; } })() : null   // null = tab belum wujud
  };
}
