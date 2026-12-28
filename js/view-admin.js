/* =====================================================================
   PANEL ADMIN — cipta / padam tugasan khas (#/admin, dilindungi PIN)
   PIN disimpan dalam sessionStorage sahaja (hilang bila tab ditutup).
   ===================================================================== */
// Admin = PIN sah dalam sesi ini. Hanya admin boleh sembunyikan kategori.
const isAdmin = () => !!admPin.get();
// Kategori tersembunyi ditetapkan admin untuk SEMUA staf (tab Tetapan Planner)
function syncOff() { S.off = new Set(S.hidden || []); }
async function saveHidden(next, prev) {
  S.hidden = next; syncOff(); render();
  try {
    await khasApi("settings", { pin: admPin.get(), sembunyi: next });
    toast(next.length ? "Disimpan. Kategori disembunyikan untuk semua staf." : "Disimpan. Semua kategori dipaparkan untuk semua staf.");
  } catch (e) {
    S.hidden = prev; syncOff(); render();
    toast(/Tindakan tidak sah/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu) sebelum tetapan ini boleh disimpan." : e.message, true);
    if (/PIN/.test(e.message)) { admPin.set(""); render(); }
  }
}
const ADM = { keep: false, sel: new Set(), busy: false, showPast: false, editId: null, extra: {} };
const admPin = {
  get() { try { return sessionStorage.getItem("hta-admin-pin") || ""; } catch (e) { return ""; } },
  set(v) { try { v ? sessionStorage.setItem("hta-admin-pin", v) : sessionStorage.removeItem("hta-admin-pin"); } catch (e) {} }
};

function renderAdmin(el) {
  const mode = /[?&]t=gantian/.test(location.hash) && gantianOn() ? "gantian" : "khas";
  // Kekalkan borang yang sedang diisi bila data dimuat semula — kemas kini senarai sahaja
  if (mode === "khas" && ADM.keep && $("#admForm", el)) { $("#admList", el).innerHTML = admListHTML(); return; }
  ADM.keep = false;

  const authed = admPin.get() && khasApiOn();
  const tabs = authed && gantianOn() ? `<div class="seg adm-tabs">
      <button type="button" data-act="adm-mode" data-v="khas" aria-pressed="${mode === "khas"}">Tugasan khas</button>
      <button type="button" data-act="adm-mode" data-v="gantian" aria-pressed="${mode === "gantian"}">Tugasan gantian</button></div>` : "";
  const head = `<div class="page-head"><div class="ph-main"><p class="ph-eyebrow">Admin</p>
    <h1 class="ph-title">${mode === "gantian" ? "Tugasan gantian" : "Tugasan khas"}</h1><p class="ph-sub">${mode === "gantian"
      ? "Tentukan staf yang menggantikan jadual rutin staf yang bercuti, bertugas luar atau time off."
      : "Jemputan mesyuarat, wakil unit dan tugasan luar staf."}</p></div>
    ${authed ? `<div class="ph-actions">${tabs}<button type="button" class="btn btn-ghost" data-act="adm-logout">Log keluar admin</button></div>` : ""}</div>`;

  if (!khasApiOn()) {
    el.innerHTML = head + `<div class="card"><div class="card-b">
      <p class="state-t">Backend admin belum disediakan.</p>
      <p class="muted">Pasang skrip <b>apps-script/Code.gs</b> dalam Google Sheet takwim dan isi <code>CONFIG.TUGASAN_KHAS.API_URL</code>. Langkah penuh ada dalam README, bahagian "Tugasan Khas".</p></div></div>`;
    return;
  }
  if (!S.ready) { el.innerHTML = head + loadingHTML(); return; }
  if (!admPin.get()) { el.innerHTML = head + pinHTML(); bindPin(); return; }
  if (!S.staf) {
    el.innerHTML = head + `<div class="card"><div class="card-b"><p class="muted">Tab <b>${esc(CONFIG.TAKWIM.TAB_STAF)}</b> diperlukan untuk memilih staf. Tambah tab tersebut dalam Google Sheet takwim dahulu.</p></div></div>`;
    return;
  }
  if (mode === "gantian") return renderGantianAdmin(el, head);

  el.innerHTML = head + `
  <div class="adm">
    <form class="card adm-form" id="admForm" novalidate>
      <div class="card-h"><h2 id="fHead">Tugasan baharu</h2></div>
      <div class="card-b">
        <div class="fld"><label for="fTajuk">Tajuk <span class="req">*</span></label>
          <input id="fTajuk" class="inp" maxlength="200" required placeholder="cth. Mesyuarat Jawatankuasa Kualiti HTA"></div>
        <div class="fld-row">
          <div class="fld"><label for="fTarikh">Tarikh <span class="req">*</span></label><input id="fTarikh" class="inp" type="date" required></div>
          <div class="fld"><label for="fTamat">Tarikh tamat</label><input id="fTamat" class="inp" type="date"><small>Kosongkan jika sehari.</small></div>
        </div>
        <div class="fld-row">
          <div class="fld"><label for="fMasa">Masa</label><input id="fMasa" class="inp" maxlength="60" placeholder="cth. 9.00 - 11.00 pagi"></div>
          <div class="fld"><label for="fTempat">Tempat</label><input id="fTempat" class="inp" maxlength="200" placeholder="cth. Bilik Mesyuarat Aras 3"></div>
        </div>
        <div class="fld"><span class="lbl">Staf terlibat <span class="req">*</span></span>
          <div class="stfpick">
            <div class="stf-sel" id="stfSel"></div>
            <label class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>
              <input type="search" id="stfQ" placeholder="Cari nama staf" autocomplete="off" aria-label="Cari nama staf"></label>
            <ul class="stf-list" id="stfList">${S.staf.filter(s => s.aktif).sort((a, b) => a.key.localeCompare(b.key)).map(s => `
              <li data-q="${esc(s.key + " " + normName(s.penuh))}"><label class="stf-it">
                <input type="checkbox" value="${esc(s.key)}" ${ADM.sel.has(s.key) ? "checked" : ""}>
                <span class="stf-cb" aria-hidden="true"></span>
                <span class="stf-n">${esc(s.ringkas)}</span><span class="stf-j">${esc(s.jawatan || "")}</span></label></li>`).join("")}
            </ul>
          </div>
        </div>
        <div class="fld"><label for="fCatatan">Catatan</label><textarea id="fCatatan" class="inp" rows="2" maxlength="500" placeholder="cth. Bawa laporan KPI suku tahun"></textarea></div>
        <div class="fld"><span class="lbl">Lampiran (jemputan / memo)</span>
          <div class="att-cur" id="attCur" hidden></div>
          <label class="drop" id="drop"><input type="file" id="fFail" accept="application/pdf,image/jpeg,image/png">
            <span class="drop-t" id="dropT">Pilih fail PDF, JPG atau PNG <span class="muted">(maks ${10} MB)</span></span></label>
          <p class="hint">${ICO.alert}<span>Lampiran boleh dibuka oleh sesiapa yang ada pautan. <b>Jangan muat naik dokumen TERHAD/SULIT atau maklumat pesakit.</b></span></p>
        </div>
        <p class="form-err" id="fErr" role="alert" hidden></p>
      </div>
      <div class="card-f adm-actions">
        <button type="reset" class="btn btn-ghost" id="fReset">Kosongkan</button>
        <button type="submit" class="btn btn-primary" id="fSubmit">Simpan tugasan</button>
      </div>
    </form>
    <section class="card adm-listcard">
      <div class="card-h"><h2>Senarai tugasan</h2>
        <label class="mini-tg"><input type="checkbox" id="admPast" ${ADM.showPast ? "checked" : ""}> Papar yang lepas</label></div>
      <div id="admList">${admListHTML()}</div>
    </section>
  </div>`;
  ADM.keep = true;
  bindAdminForm();
}

function pinHTML() {
  return `<form class="card pin-card" id="pinForm" novalidate><div class="card-b">
    <p class="state-t">Masukkan PIN admin</p>
    <p class="muted small">PIN ditetapkan oleh Ketua Unit dalam Apps Script. PIN tidak disimpan selepas tab ditutup.</p>
    <div class="pin-row"><input id="pinIn" class="inp" type="password" inputmode="numeric" autocomplete="current-password" maxlength="20" aria-label="PIN admin">
    <button type="submit" class="btn btn-primary" id="pinBtn">Masuk</button></div>
    <p class="form-err" id="pinErr" role="alert" hidden></p></div></form>`;
}
function bindPin() {
  const f = $("#pinForm"); if (!f) return;
  $("#pinIn").focus();
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const pin = $("#pinIn").value.trim(), err = $("#pinErr"), btn = $("#pinBtn");
    if (!pin) return;
    btn.disabled = true; btn.textContent = "Menyemak…"; err.hidden = true;
    try { await khasApi("ping", { pin }); admPin.set(pin); ADM.keep = false; render(); }
    catch (e) { err.textContent = e.message; err.hidden = false; btn.disabled = false; btn.textContent = "Masuk"; }
  });
}

function admListHTML() {
  const t = todayStr();
  const all = (S.khas || []).filter(k => ADM.showPast || k.tamat >= t);
  if (!S.khas) return `<p class="muted pad">Tab "${esc(CONFIG.TUGASAN_KHAS.TAB)}" belum wujud. Ia akan dicipta automatik selepas tugasan pertama disimpan.</p>`;
  if (!all.length) return `<p class="muted pad">${S.khas.length ? "Tiada tugasan akan datang." : "Belum ada tugasan."}</p>`;
  return `<ul class="adm-list">${all.map(k => `<li class="${k.tamat < t ? "is-past" : ""}${k.id === ADM.editId ? " is-editing" : ""}">
    <button type="button" class="adm-it" data-act="open-khas" data-id="${esc(k.id)}">
      <span class="adm-d">${esc(khasWhen(k))}</span>
      <span class="adm-t">${esc(k.tajuk)}${k.lampiran ? ` <span class="att">${ICO.clip}</span>` : ""}</span>
      <span class="adm-s">${esc(k.staf ? k.staf.map(x => x.nama).join(", ") : k.names.join(", "))}</span>
    </button>
    <span class="adm-btns">
      <button type="button" class="btn btn-ghost btn-sm adm-edit" data-act="adm-edit" data-id="${esc(k.id)}" aria-label="Edit ${esc(k.tajuk)}">Edit</button>
      <button type="button" class="btn btn-ghost btn-sm adm-del" data-act="adm-del" data-id="${esc(k.id)}" aria-label="Padam ${esc(k.tajuk)}">Padam</button>
    </span>
  </li>`).join("")}</ul>`;
}

function bindAdminForm() {
  const f = $("#admForm"), list = $("#stfList"), q = $("#stfQ");
  const syncSel = () => {
    const box = $("#stfSel");
    const names = [...ADM.sel].map(selName);
    box.innerHTML = names.length
      ? `<span class="muted small">${names.length} dipilih:</span>` + [...ADM.sel].map((k, i) => `<button type="button" class="tok" data-k="${esc(k)}" aria-label="Buang ${esc(names[i])}">${esc(names[i])}<span aria-hidden="true">×</span></button>`).join("")
      : `<span class="muted small">Belum ada staf dipilih.</span>`;
  };
  syncSel();
  list.addEventListener("change", e => {
    const cb = e.target; if (cb.type !== "checkbox") return;
    cb.checked ? ADM.sel.add(cb.value) : ADM.sel.delete(cb.value); syncSel();
  });
  $("#stfSel").addEventListener("click", e => {
    const b = e.target.closest(".tok"); if (!b) return;
    ADM.sel.delete(b.dataset.k);
    const cb = list.querySelector(`input[value="${CSS.escape(b.dataset.k)}"]`); if (cb) cb.checked = false;
    syncSel();
  });
  q.addEventListener("input", () => {
    const v = normName(q.value);
    $$("li", list).forEach(li => { li.hidden = !!v && !li.dataset.q.includes(v); });
  });
  q.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });
  $("#fFail").addEventListener("change", e => {
    const fl = e.target.files[0];
    const sz = fl ? (fl.size < 1048576 ? `${Math.max(1, Math.round(fl.size / 1024))} KB` : `${(fl.size / 1048576).toFixed(1)} MB`) : "";
    $("#dropT").innerHTML = fl ? `<b>${esc(fl.name)}</b> <span class="muted">(${sz})</span>` : `Pilih fail PDF, JPG atau PNG <span class="muted">(maks 10 MB)</span>`;
    $("#drop").classList.toggle("has-file", !!fl);
  });
  $("#admPast").addEventListener("change", e => { ADM.showPast = e.target.checked; $("#admList").innerHTML = admListHTML(); });
  f.addEventListener("reset", () => setTimeout(() => {
    ADM.sel.clear(); ADM.extra = {}; $$("input[type=checkbox]", list).forEach(c => c.checked = false); syncSel();
    $("#fFail").dispatchEvent(new Event("change")); $("#fErr").hidden = true;
    setEditMode(null);
  }));
  ADM.syncSel = syncSel;
  f.addEventListener("input", () => { $("#fErr").hidden = true; });
  list.addEventListener("change", () => { $("#fErr").hidden = true; });
  f.addEventListener("submit", submitKhas);
}

async function submitKhas(ev) {
  ev.preventDefault();
  if (ADM.busy) return;
  const err = $("#fErr"), btn = $("#fSubmit");
  const v = id => $(id).value.trim();
  const data = { tajuk: v("#fTajuk"), tarikh: v("#fTarikh"), tamat: v("#fTamat"), masa: v("#fMasa"), tempat: v("#fTempat"),
    catatan: v("#fCatatan"), oleh: S.me ? S.me.ringkas : "",
    staf: [...ADM.sel].map(selName) };
  const editId = ADM.editId, buang = !!($("#attDel") && $("#attDel").checked);
  const fail = $("#fFail").files[0];
  const problems = [];
  if (!data.tajuk) problems.push("Tajuk wajib diisi.");
  if (!data.tarikh) problems.push("Tarikh wajib diisi.");
  if (data.tamat && data.tamat < data.tarikh) problems.push("Tarikh tamat sebelum tarikh mula.");
  if (!data.staf.length) problems.push("Pilih sekurang-kurangnya seorang staf.");
  if (fail && !/^(application\/pdf|image\/jpeg|image\/png)$/.test(fail.type)) problems.push("Lampiran mesti PDF, JPG atau PNG.");
  if (fail && fail.size > 10 * 1048576 && fail.type === "application/pdf") problems.push("Fail PDF melebihi 10 MB.");
  if (problems.length) { err.textContent = problems.join(" "); err.hidden = false; return; }
  err.hidden = true;

  ADM.busy = true; btn.disabled = true; btn.textContent = fail ? "Memuat naik…" : "Menyimpan…";
  try {
    const file = fail ? await readFileB64(fail) : null;
    const r = editId
      ? await khasApi("update", { pin: admPin.get(), id: editId, data, file, buang })
      : await khasApi("create", { pin: admPin.get(), data, file });
    // papar segera; data penuh dimuat semula sebentar lagi
    S.khas = S.khas || [];
    const old = editId ? S.khas.find(x => x.id === editId) : null;
    const rec = { id: r.id || editId, mula: data.tarikh, tamat: data.tamat || data.tarikh, masa: data.masa, tajuk: data.tajuk, tempat: data.tempat,
      names: data.staf, lampiran: r.lampiran || "", fail: r.fail || "", catatan: data.catatan, oleh: old ? old.oleh : data.oleh };
    if (old) Object.assign(old, rec); else S.khas.push(rec);
    S.khas.sort((x, y) => x.mula.localeCompare(y.mula));
    indexKhas();
    $("#admForm").reset();
    $("#admList").innerHTML = admListHTML();
    toast(editId ? "Perubahan disimpan." : "Tugasan disimpan.");
    setTimeout(load, 2500);
  } catch (e) {
    if (/PIN/.test(e.message)) admPin.set("");
    err.textContent = /Tindakan tidak sah/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu) sebelum tugasan boleh diedit." : e.message; err.hidden = false;
    if (!admPin.get()) { ADM.keep = false; setTimeout(render, 1200); }
  } finally {
    ADM.busy = false; btn.disabled = false; btn.textContent = ADM.editId ? "Simpan perubahan" : "Simpan tugasan";
  }
}

/* ---------- Edit tugasan ---------- */
const selName = k => (S.staf.find(s => s.key === k) || { ringkas: ADM.extra[k] || k }).ringkas;

function setEditMode(k) {
  ADM.editId = k ? k.id : null;
  $("#fHead").textContent = k ? "Edit tugasan" : "Tugasan baharu";
  $("#fSubmit").textContent = k ? "Simpan perubahan" : "Simpan tugasan";
  $("#fReset").textContent = k ? "Batal edit" : "Kosongkan";
  $("#admForm").classList.toggle("is-editing", !!k);
  const cur = $("#attCur");
  if (k && k.lampiran) {
    cur.innerHTML = `<span>${ICO.clip}Lampiran sedia ada: <a href="${esc(k.lampiran)}" target="_blank" rel="noopener">${esc(k.fail || "Buka lampiran")}</a></span>
      <label class="mini-tg"><input type="checkbox" id="attDel"> Buang lampiran</label>`;
    cur.hidden = false;
  } else { cur.innerHTML = ""; cur.hidden = true; }
  $("#dropT").innerHTML = k && k.lampiran ? `Pilih fail baharu untuk <b>ganti</b> lampiran <span class="muted">(PDF, JPG atau PNG, maks 10 MB)</span>` : `Pilih fail PDF, JPG atau PNG <span class="muted">(maks 10 MB)</span>`;
  $("#admList").innerHTML = admListHTML();
}

function startEditKhas(id) {
  const k = (S.khas || []).find(x => x.id === id), f = $("#admForm");
  if (!k || !f) return;
  closeSheet();
  f.reset();
  setTimeout(() => {
    $("#fTajuk").value = k.tajuk || ""; $("#fTarikh").value = k.mula || "";
    $("#fTamat").value = k.tamat && k.tamat !== k.mula ? k.tamat : "";
    $("#fMasa").value = k.masa || ""; $("#fTempat").value = k.tempat || ""; $("#fCatatan").value = k.catatan || "";
    ADM.sel = new Set(); ADM.extra = {};
    (k.staf || []).forEach(x => { ADM.sel.add(x.key); if (x.key[0] === "?") ADM.extra[x.key] = x.nama; });
    $$("#stfList input[type=checkbox]").forEach(c => { c.checked = ADM.sel.has(c.value); });
    ADM.syncSel();
    setEditMode(k);
    f.scrollIntoView({ behavior: "smooth", block: "start" });
    $("#fTajuk").focus({ preventScroll: true });
  }, 0);
}

async function deleteKhas(id) {
  const k = (S.khas || []).find(x => x.id === id); if (!k) return;
  if (!confirm(`Padam tugasan "${k.tajuk}"?${k.lampiran ? "\nLampiran juga akan dipadam dari Drive." : ""}`)) return;
  try {
    await khasApi("delete", { pin: admPin.get(), id });
    S.khas = S.khas.filter(x => x.id !== id);
    closeSheet();
    $("#admList") ? ($("#admList").innerHTML = admListHTML()) : render();
    toast("Tugasan dipadam.");
    setTimeout(load, 2500);
  } catch (e) {
    if (/PIN/.test(e.message)) { admPin.set(""); ADM.keep = false; render(); }
    toast(e.message, true);
  }
}

let _toastT;
function toast(msg, isErr) {
  const t = $("#toast");
  t.textContent = msg; t.className = "toast show" + (isErr ? " is-err" : "");
  clearTimeout(_toastT); _toastT = setTimeout(() => { t.className = "toast"; }, 3200);
}
