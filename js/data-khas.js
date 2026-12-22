/* =====================================================================
   MODUL TUGASAN KHAS — jemputan mesyuarat, wakil unit, kursus ad-hoc.
   Dibaca daripada tab "Tugasan Khas" dalam sheet takwim (gviz).
   Ditulis melalui backend Apps Script (apps-script/Code.gs) oleh admin.
   ===================================================================== */
const khasApiOn = () => !!(CONFIG.TUGASAN_KHAS && CONFIG.TUGASAN_KHAS.API_URL);

function parseKhas(res) {
  const tab = CONFIG.TUGASAN_KHAS.TAB;
  requireCols(res, tab, ["id", "tarikh", "tajuk", "staf"]);
  const out = [];
  rowsOf(res).forEach((r, i) => {
    const id = txt(pick(r, "id")), tajuk = txt(pick(r, "tajuk"));
    const d = dateOf(pick(r, "tarikh"));
    if (!id && !tajuk) return;
    if (!d) { warn(tab, `baris ${i + 2} (${tajuk || id}): tarikh tak sah`); return; }
    let a = ymd(d), b = dateOf(pick(r, "tarikh tamat")) ? ymd(dateOf(pick(r, "tarikh tamat"))) : a;
    if (b < a) b = a;
    const names = txt(pick(r, "staf")).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    const url = txt(pick(r, "lampiran"));
    out.push({
      id: id || `row${i}`, mula: a, tamat: b,
      masa: txt(pick(r, "masa")), tajuk, tempat: txt(pick(r, "tempat")),
      names, lampiran: /^(https?:|blob:|mock\/)/.test(url) ? url : "",
      fail: txt(pick(r, "nama fail")), catatan: txt(pick(r, "catatan")), oleh: txt(pick(r, "dicipta oleh"))
    });
  });
  return out.sort((x, y) => x.mula.localeCompare(y.mula) || x.tajuk.localeCompare(y.tajuk));
}

/* Padankan nama dengan tab Staf (dipanggil selepas staf dimuat) */
function indexKhas() {
  if (!S.khas) return;
  const tab = CONFIG.TUGASAN_KHAS.TAB;
  S.khas.forEach(k => {
    k.staf = k.names.map(n => {
      const m = matchStaf(n, tab);
      return m ? { key: m.key, nama: m.ringkas } : { key: "?" + normName(n), nama: shortName(n) };
    });
  });
}

const khasOnDay = ds => (S.khas || []).filter(k => k.mula <= ds && ds <= k.tamat);
const isMine = k => !!(S.me && k.staf && k.staf.some(x => x.key === S.me.key));
const myKhasOn = ds => khasOnDay(ds).filter(isMine);
// Tugasan khas yang dipaparkan dalam kalendar (semua staf; milik sendiri didahulukan). Boleh ditapis "khas".
const khasShown = () => !!(S.khas && S.khas.length && !S.off.has("khas"));
const calKhasOn = ds => khasShown() ? khasOnDay(ds).sort((a, b) => isMine(b) - isMine(a)) : [];
// Tugasan khas yang bertindih dengan bulan y/m; tarikh paparan = hari pertama dalam bulan tersebut
function khasInMonth(y, m) {
  if (!khasShown()) return [];
  const a = ymd(new Date(y, m, 1)), b = ymd(new Date(y, m + 1, 0));
  return S.khas.filter(k => k.mula <= b && k.tamat >= a).map(k => ({ k, d: k.mula < a ? a : k.mula }));
}
const myKhasUpcoming = (from, n) => (S.khas || []).filter(k => isMine(k) && k.tamat >= from).slice(0, n);

function khasWhen(k) {
  const r = k.mula === k.tamat ? fmtDay(k.mula) : `${fmtShort(k.mula)} – ${fmtShort(k.tamat)} ${yOf(k.tamat)}`;
  return k.masa ? `${r} · ${k.masa}` : r;
}

/* ---------- Panggilan ke Apps Script ----------
   Content-Type text/plain = "simple request" (tiada CORS preflight, yang Apps Script tak sokong). */
async function khasApi(action, payload) {
  if (window.MOCK_API) return window.MOCK_API(action, payload);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 90000);
  try {
    const res = await fetch(CONFIG.TUGASAN_KHAS.API_URL, {
      method: "POST", redirect: "follow", signal: ctl.signal,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ action }, payload))
    });
    const j = await res.json().catch(() => ({ ok: false, error: "Respons pelayan tidak sah." }));
    if (!j.ok) throw new Error(j.error || "Ralat tidak diketahui.");
    return j;
  } catch (e) {
    if (e.name === "AbortError") throw new Error("Sambungan tamat masa. Cuba lagi.");
    if (e instanceof TypeError) throw new Error("Tak dapat sambung ke pelayan. Semak internet atau URL Apps Script.");
    throw e;
  } finally { clearTimeout(t); }
}

/* Baca fail → base64. Gambar besar dikecilkan (maks 2000px, JPEG) supaya muat naik laju di phone. */
function readFileB64(file) {
  const asB64 = blob => new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(",")[1]);
    fr.onerror = () => no(new Error("Fail tak dapat dibaca."));
    fr.readAsDataURL(blob);
  });
  if (!/^image\/(jpeg|png)$/.test(file.type) || file.size < 1.5 * 1024 * 1024) {
    return asB64(file).then(b64 => ({ b64, mime: file.type, name: file.name }));
  }
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 2000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? asB64(b).then(b64 => ok({ b64, mime: "image/jpeg", name: file.name.replace(/\.\w+$/, "") + ".jpg" })) : no(new Error("Gambar tak dapat diproses.")), "image/jpeg", 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Gambar tak dapat dibaca.")); };
    img.src = url;
  });
}
