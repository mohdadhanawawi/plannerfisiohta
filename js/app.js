/* Router, state, muat data, pengendali tindakan */

const S = {
  ready: false, loading: false, online: false, demo: false,
  events: [], hols: [], cats: [], last: null, sig: null,
  staf: null, me: null, pickerDismissed: false,
  cuti: null, cutiDays: {}, cutiErr: false, khas: null, oncall: null, oncallBy: {}, timeoff: null, toBy: {}, toErr: false, cmehta: null, chBy: {}, hidden: [], roster: null, rosterBy: {}, rosterErr: false, despatch: null, despBy: {}, kesel: null, kselBy: {}, kselKey: {}, latihan: null,
  year: null, month: null, sel: null, day: null, unitDay: null,
  calView: null, route: null, off: new Set()
};

const ROUTES = {
  "hari-ini": { render: el => renderToday(el),    title: "Hari Ini" },
  "kalendar": { render: el => renderCalendar(el), title: "Kalendar" },
  "unit":     { render: el => renderUnit(el),     title: "Unit" },
  "jadual":   { render: el => renderJadual(el),   title: "Jadual" },
  "gantian":  { render: el => renderGantianStaf(el), title: "Gantian" },
  "latihan":  { render: el => renderLatihan(el), title: "Latihan" },
  "tetapan":  { render: el => renderSettings(el), title: "Tetapan" },
  "admin":    { render: el => renderAdmin(el),    title: "Admin" }
};
// Hari Ini menjadi paparan utama sebaik staf memilih nama
const defaultRoute = () => store.get("staf") ? "hari-ini" : "kalendar";

function readRoute() {
  const r = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  return ROUTES[r] ? r : null;
}
function onRoute() {
  const r = readRoute();
  if (!r) { history.replaceState(null, "", "#/" + defaultRoute()); }
  const nr = r || defaultRoute();
  const changed = nr !== S.route;
  S.route = nr;
  document.documentElement.dataset.route = nr;
  if (changed) ADM.keep = false;
  $$("[data-route]").forEach(a => {
    const on = a.dataset.route === (nr === "admin" ? "tetapan" : nr);
    a.classList.toggle("is-on", on);
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
  document.title = `${ROUTES[nr].title} · Planner Unit Fisioterapi HTA`;
  if (changed && sheetKind() === "event") closeSheet();
  render();
  if (changed) window.scrollTo(0, 0);
}
function render() {
  const el = $("#view");
  if (S.failed && !S.ready && S.route !== "tetapan") {
    el.innerHTML = `<div class="state state-empty"><p class="state-t">Data belum dapat dipaparkan.</p>
      <p>Rujuk mesej di atas, kemudian cuba lagi.</p>
      <div class="btn-row" style="justify-content:center"><button type="button" class="btn" data-act="refresh">${ICO.refresh}Cuba lagi</button></div></div>`;
    return;
  }
  ROUTES[S.route].render(el);
  requestAnimationFrame(fitCols);
}

/* ---------------------------- DATA ---------------------------- */
async function load() {
  if (S.loading) return; S.loading = true;
  $("#btnRef").classList.add("is-spin");
  try {
    const [data, cuti, to, ros, dsp] = await Promise.all([
      fetchTakwim(),
      cutiOn() ? fetchCuti().catch(e => { warn(CONFIG.CUTI_STAF.TAB || "Cuti Staf", `tak dapat dibaca (${e.message})`); return undefined; }) : null,
      timeoffOn() ? fetchTimeoff().catch(e => { warn(CONFIG.TIMEOFF.TAB, `tak dapat dibaca (${e.message})`); return undefined; }) : null,
      rosterOn() ? fetchRoster().catch(e => { warn(CONFIG.ROSTER.TAB, `tak dapat dibaca (${e.message})`); return undefined; }) : null,
      despatchOn() ? fetchDespatch().catch(e => { warn(CONFIG.ROSTER.DESPATCH_TAB, `tak dapat dibaca (${e.message})`); return undefined; }) : null
    ]);
    data.despatch = dsp === undefined ? S.despatch : dsp;
    S.rosterErr = ros === undefined;
    data.roster = ros === undefined ? S.roster : ros;
    S.cutiErr = cuti === undefined;
    data.cuti = cuti === undefined ? S.cuti : cuti;   // gagal: kekalkan data cuti terakhir
    S.toErr = to === undefined;
    data.timeoff = to === undefined ? S.timeoff : to;
    const at = new Date().toISOString();
    apply(data, at, true);
    store.set("cache", { ...data, at });
    banner();
  } catch (err) {
    console.warn("[Planner] gagal memuatkan:", err);
    const c = store.get("cache");
    if (c && !S.ready) apply(c, c.at, false);
    if (S.ready) {
      S.online = false; setSync();
      banner("warn", "Tak dapat sambung ke Google Sheet. Paparan menggunakan data terakhir yang disimpan.");
    } else {
      banner("err", /lajur|header/.test(err.message)
        ? `Format sheet berubah: ${esc(err.message)}. Semak nama header dalam Google Sheet.`
        : `Data tak dapat dimuatkan. Pastikan Google Sheet dikongsi sebagai <b>Anyone with the link – Viewer</b> dan sambungan internet aktif.`);
      S.failed = true;
      $("#syncTxt").textContent = "Tiada sambungan"; $("#syncDot").className = "sync-dot is-off";
      render();
    }
  } finally {
    S.loading = false; $("#btnRef").classList.remove("is-spin");
  }
}

function apply(data, at, online) {
  const sig = JSON.stringify([data.events, data.hols, data.staf, data.cuti, S.cutiErr, data.khas, data.oncall, data.timeoff, S.toErr, data.cmehta, data.tetapan, data.roster, S.rosterErr, data.gantian, data.despatch, data.kesel, data.latihan]);
  const changed = sig !== S.sig || !S.ready; S.sig = sig;
  S.events = data.events || []; S.hols = data.hols || []; S.last = at; S.online = online;
  S.staf = Array.isArray(data.staf) ? data.staf : null;
  S.me = resolveMe();
  S.latihan = Array.isArray(data.latihan) ? data.latihan : null;
  indexLatihan();
  S.cuti = cutiOn() && Array.isArray(data.cuti) ? data.cuti : null;
  indexCuti();
  S.khas = Array.isArray(data.khas) ? data.khas : null;
  indexKhas();
  S.oncall = data.oncall && Array.isArray(data.oncall.list) ? data.oncall : null;
  indexOncall();
  S.timeoff = timeoffOn() && Array.isArray(data.timeoff) ? data.timeoff : null;
  indexTimeoff();
  S.hidden = data.tetapan ? data.tetapan.hidden : [];
  syncOff();
  S.cmehta = data.cmehta && Array.isArray(data.cmehta.list) ? data.cmehta : null;
  indexCmeHta();
  S.kesel = keselOn() && Array.isArray(data.kesel) ? data.kesel : null;
  indexKesel();
  S.roster = rosterOn() && Array.isArray(data.roster) ? data.roster : null;
  indexRoster();
  S.despatch = despatchOn() && Array.isArray(data.despatch) ? data.despatch : null;
  indexDespatch();
  S.gantian = gantianOn() && Array.isArray(data.gantian) ? data.gantian : null;
  indexGantian();
  if (S.year === null) {
    const yrs = S.events.map(e => yOf(e.date));
    S.year = yrs.length ? Math.min(...yrs) : today().getFullYear();
    const t = today(), saved = store.get("month");
    S.month = t.getFullYear() === S.year ? t.getMonth() : (saved != null ? saved : 0);
  }
  S.cats = [...new Set(S.events.map(e => e.cat))].sort((a, b) => CAT_ORDER.indexOf(a) - CAT_ORDER.indexOf(b));
  S.ready = true; S.failed = false;
  setSync();
  if (changed) render();
  maybeAskName();
}

/* ---------------------------- STAF ---------------------------- */
// Staf terpilih (objek) atau null. Nama disimpan sebagai kunci ternormal.
function resolveMe() {
  const k = store.get("staf");
  if (!k || !S.staf) return null;
  return S.staf.find(s => s.key === k) || null;
}
function maybeAskName() {
  if (!S.online || S.me || S.route === "admin" || !S.staf || !S.staf.some(s => s.aktif)) return;
  if (store.get("staf") || store.get("staf-skip") || S.pickerDismissed || sheetKind()) return;
  openPicker(true);
}
function pickStaf(key) {
  const first = !store.get("staf");
  store.set("staf", key); store.del("staf-skip");
  S.me = resolveMe();
  S.pickerDismissed = true;
  closeSheet();
  if (first && S.route !== "hari-ini") location.hash = "#/hari-ini"; else render();
}
function clearStaf() {
  store.del("staf"); S.me = null; render();
}

function setSync() {
  const el = $("#syncTxt"), dot = $("#syncDot");
  if (!S.last) return;
  const d = new Date(S.last);
  const tm = d.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" });
  const dd = d.toLocaleDateString("ms-MY", { day: "numeric", month: "short" });
  const isToday = ymd(d) === ymd(new Date());
  el.textContent = S.online ? `Dikemas kini ${tm}` : `Luar talian · data ${isToday ? tm : dd + ", " + tm}`;
  dot.className = "sync-dot " + (S.online ? "is-on" : "is-off");
  $("#btnRef").title = S.online ? `Disegerakkan ${dd}, ${tm}. Tekan untuk muat semula.` : "Luar talian. Tekan untuk cuba lagi.";
}

function banner(type, html) {
  const b = $("#banner");
  if (!type) { b.hidden = true; b.innerHTML = ""; return; }
  b.className = `banner banner-${type}`; b.innerHTML = html; b.hidden = false;
}

/* ---------------------------- TINDAKAN ---------------------------- */
const ACT = {
  "open":       el => openEvent(el.dataset.id),
  "close":      () => closeSheet(),
  "month":      el => setMonth(+el.dataset.m),
  "month-prev": () => setMonth(S.month - 1),
  "month-next": () => setMonth(S.month + 1),
  "month-now":  () => setMonth(today().getMonth()),
  "cal-view":   el => { S.calView = el.dataset.v; store.set("view", S.calView); S.sel = null; render(); },
  "toggle-cat": el => {
    if (!isAdmin()) { render(); return; }
    const k = el.dataset.c, prev = [...(S.hidden || [])];
    saveHidden(prev.includes(k) ? prev.filter(x => x !== k) : prev.concat(k), prev);
  },
  "day":        el => clickDay(el.dataset.d),
  "day-clear":  () => { S.sel = null; render(); },
  "day-prev":   () => setDay(addDays(S.day || todayStr(), -1)),
  "day-next":   () => setDay(addDays(S.day || todayStr(), 1)),
  "day-today":  () => setDay(todayStr()),
  "day-go":     el => setDay(el.dataset.d),
  "unit-prev":  () => setUnitDay(addDays(S.unitDay || todayStr(), -1)),
  "unit-next":  () => setUnitDay(addDays(S.unitDay || todayStr(), 1)),
  "unit-today": () => setUnitDay(todayStr()),
  "unit-go":    el => setUnitDay(el.dataset.d),
  "print":      () => window.print(),
  "refresh":    () => load(),
  "jd-print":   () => printJadual(false),
  "jd-print-all": () => printJadual(true),
  "pick-open":  () => openPicker(false),
  "open-khas":  el => openKhas(el.dataset.id),
  "adm-del":    el => deleteKhas(el.dataset.id),
  "adm-edit": el => startEditKhas(el.dataset.id),
  "adm-logout": () => { admPin.set(""); ADM.keep = false; render(); },
  "adm-mode": el => { location.hash = el.dataset.v === "gantian" ? "#/admin?t=gantian" : "#/admin"; },
  "gn-step": el => { GN.ds = gnStep(GN.ds || gnDefault(), +el.dataset.dir); render(); },
  "gn-go": el => { GN.ds = el.dataset.ds; render(); window.scrollTo(0, 0); },
  "gn-ward": el => gnWard(el),
  "gn-add": el => gnAdd(el),
  "gn-del": el => gnDel(el),
  "gn-copy": el => gnCopy(el),
  "gn-reset": el => gnReset(el),
  "gn-save": el => gnSave(el),
  "gn-print": el => printGantian(el.dataset.scope),
  "gp-step": el => { GP.ds = gnStep(GP.ds || gnDefault(), +el.dataset.dir); render(); },
  "gp-go": el => { GP.ds = el.dataset.ds; render(); window.scrollTo(0, 0); },
  "lt-print": () => printLatihan(false),
  "lt-print-all": () => printLatihan(true),
  "lt-edit": el => ltEdit(el.dataset.id),
  "lt-del": el => ltDelete(el.dataset.id),
  "lt-cancel": () => { LT.editId = ""; LT.keep = false; render(); },
  "gp-open": el => { GP.ds = el.dataset.ds; location.hash = "#/gantian"; },
  "pick-staf":  el => pickStaf(el.dataset.k),
  "pick-skip":  () => { store.set("staf-skip", true); closeSheet(); },
  "pick-clear": () => clearStaf(),
  "clear-cache":() => { if (confirm("Kosongkan data dan tetapan yang disimpan dalam peranti ini?")) { store.clearAll(); location.reload(); } }
};

document.addEventListener("click", ev => {
  if (ev.target === $("#ov")) { closeSheet(); return; }
  const el = ev.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (fn) { if (el.tagName !== "INPUT") ev.preventDefault(); fn(el); }
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeSheet(); return; }
  if (sheetKind() === "picker" && e.key === "Enter" && e.target.id === "pickQ") {
    const b = $$("#pickList [data-act=pick-staf]").find(x => !x.closest("li").hidden);
    if (b) pickStaf(b.dataset.k);
    return;
  }
  if (sheetOpen()) { if (e.key === "Tab") trapFocus(e); return; }
  if (e.altKey || e.ctrlKey || e.metaKey || /input|textarea|select/i.test(e.target.tagName)) return;
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const dir = e.key === "ArrowLeft" ? -1 : 1;
  if (S.route === "kalendar") setMonth(S.month + dir);
  else if (S.route === "hari-ini") setDay(addDays(S.day || todayStr(), dir));
  else if (S.route === "unit") setUnitDay(addDays(S.unitDay || todayStr(), dir));
});
// Enter pada baris jadual minggu (tr tidak menerima klik papan kekunci secara asli)
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.matches && e.target.matches("tr[data-act]")) e.target.click();
});
function setUnitDay(ds) { S.unitDay = ds; render(); }
function trapFocus(e) {
  const f = $$("#sheet button, #sheet a[href], #sheet input").filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* swipe kiri/kanan: tukar bulan (Kalendar) atau hari (Hari Ini) */
let sx = null, sy = null;
const viewEl = () => $("#view");
document.addEventListener("touchstart", e => {
  if (!viewEl().contains(e.target) || e.target.closest(".mstrip,.filters")) { sx = null; return; }
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
}, { passive: true });
document.addEventListener("touchend", e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const dir = dx < 0 ? 1 : -1;
  if (S.route === "kalendar") setMonth(S.month + dir);
  else if (S.route === "hari-ini") setDay(addDays(S.day || todayStr(), dir));
  else if (S.route === "unit") setUnitDay(addDays(S.unitDay || todayStr(), dir));
}, { passive: true });

let _rz;
mq.addEventListener ? mq.addEventListener("change", () => S.ready && render()) : window.addEventListener("resize", () => { clearTimeout(_rz); _rz = setTimeout(() => S.ready && render(), 150); });

window.addEventListener("hashchange", onRoute);
$("#btnRef").addEventListener("click", () => load());
setInterval(() => { if (document.visibilityState === "visible") load(); }, CONFIG.REFRESH_MIN * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });

/* ---------------------------- MULA ---------------------------- */
(function init() {
  const q = new URLSearchParams(location.search);
  S.demo = q.has("demo");
  if (S.demo) {
    store.prefix = "hta-planner-demo-";
    if (/^\d{4}-\d{2}-\d{2}$/.test(q.get("today") || "")) Clock.override = q.get("today");
    document.documentElement.classList.add("is-demo");
  }
  syncOff();                                   // staf: semua kategori sentiasa dipapar
  S.calView = store.get("view") || (isWide() ? "cal" : "list");

  const start = () => {
    onRoute();
    const c = store.get("cache");
    if (c && c.events && c.events.length) apply(c, c.at, false); // papar cache dulu (laju)
    load();
  };
  if (S.demo) {
    const s = document.createElement("script");
    s.src = "mock/mock.js";
    s.onload = start;
    s.onerror = () => { banner("err", "Fail mock/mock.js tidak dijumpai."); start(); };
    document.head.appendChild(s);
  } else start();

  // PWA: daftar service worker (hanya http/https; abaikan bila dibuka terus dari fail)
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !S.demo) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
  }
})();
