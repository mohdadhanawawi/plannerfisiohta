/* Baca Google Sheet melalui endpoint gviz (JSONP). Tak perlu API key, tiada isu CORS.
   Syarat: sheet dikongsi "Anyone with the link – Viewer". */
let _gvN = 0;
function gviz(sheetId, sheet, range) {
  if (window.MOCK_GVIZ) return window.MOCK_GVIZ(sheetId, sheet, range); // mod demo / ujian
  return new Promise((resolve, reject) => {
    const cb = "__gv" + (++_gvN) + "_" + Date.now();
    const s = document.createElement("script");
    const t = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, 15000);
    function cleanup() { clearTimeout(t); delete window[cb]; s.remove(); }
    window[cb] = res => {
      cleanup();
      if (res && res.status === "error") {
        reject(new Error((res.errors || []).map(e => e.detailed_message || e.message).join("; ") || "error"));
      } else resolve(res);
    };
    let url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json;responseHandler:${cb}&headers=1&sheet=${encodeURIComponent(sheet)}`;
    if (range) url += `&range=${encodeURIComponent(range)}`;
    url += `&_=${Date.now()}`;
    s.src = url;
    s.onerror = () => { cleanup(); reject(new Error("network")); };
    document.head.appendChild(s);
  });
}

/* Tukar respons gviz → array objek, kunci = nama header (huruf kecil, trim) */
function rowsOf(res) {
  if (!res || !res.table) return [];
  const cols = res.table.cols.map(c => (c.label || "").trim().toLowerCase().replace(/\s+/g, " "));
  return (res.table.rows || []).map((r, idx) => {
    const o = { _row: idx };
    cols.forEach((c, i) => { if (c) o[c] = (r.c && r.c[i]) || null; });
    return o;
  });
}
const colsOf = res => (res && res.table ? res.table.cols.map(c => (c.label || "").trim().toLowerCase()) : []);

const txt = cell => cell ? String(cell.v ?? cell.f ?? "").trim() : "";
const rawTxt = cell => cell ? String(cell.f ?? cell.v ?? "").trim() : "";

/* Tarikh: "Date(2027,0,8)" (bulan bermula 0) atau teks dd/mm/yyyy */
function dateOf(cell) {
  if (!cell) return null;
  const v = cell.v;
  const dmy = s => { const m = String(s).trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/); return m ? mk(+m[3], +m[2] - 1, +m[1]) : null; };
  const mk = (y, mo, d) => { const dt = new Date(y, mo, d); return (dt.getMonth() === mo && dt.getDate() === d) ? dt : null; };
  if (typeof v === "string") {
    const m = v.match(/^Date\((\d+),(\d+),(\d+)/);
    if (m) return mk(+m[1], +m[2], +m[3]);
    const d = dmy(v); if (d) return d;
  }
  if (cell.f) return dmy(cell.f);
  return null;
}

/* Cari lajur ikut nama: padanan tepat dulu, kemudian awalan */
function pick(o, ...keys) {
  for (const k of keys) if (k in o) return o[k];
  for (const k of keys) for (const ok in o) if (ok.startsWith(k)) return o[ok];
  return null;
}
