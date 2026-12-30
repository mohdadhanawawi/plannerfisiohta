/* =====================================================================
   TAB LATIHAN — staf isi rekod kursus / bengkel / conference / CME luar,
   lampir sijil, dan cetak rekod latihan ikut nama staf.
   ===================================================================== */
const LT = { key: "", year: 0, editId: "", keep: false, busy: false };

function ltStaffList() { return (S.staf || []).filter(s => s.aktif).sort((a, b) => a.ringkas.localeCompare(b.ringkas)); }
function ltDefaultKey() { return LT.key || (S.me && S.me.key) || ((ltStaffList()[0] || {}).key || ""); }
function ltYear() { return LT.year || +todayStr().slice(0, 4); }
const ltStaf = key => (S.staf || []).find(s => s.key === key) || null;

// Semua rekod satu staf bagi satu tahun: rekod latihan + CME HTA (peserta) + CME Unit (penceramah)
function ltRows(key, year) {
  const y = String(year), rows = [];
  (S.latihan || []).filter(x => x.key === key && (x.mula.slice(0, 4) === y || x.tamat.slice(0, 4) === y))
    .forEach(x => rows.push({ src: "lt", x, mula: x.mula, tamat: x.tamat, jenis: x.jenis, tajuk: x.tajuk,
      tempat: [x.penganjur, x.tempat].filter(Boolean).join(" · "), masa: ltMasa(x), hari: ltDays(x), jam: x.jam, sijil: x.sijil }));
  (S.cmehta && S.cmehta.list || []).filter(s => s.date.slice(0, 4) === y && s.peserta.some(p => p.key === key))
    .forEach(s => rows.push({ src: "auto", mula: s.date, tamat: s.date, jenis: "CME HTA", tajuk: chTitle(s), tempat: "Hospital Tunku Azizah",
      masa: s.masa || "", hari: 0, jam: "", sijil: "", nota: "Direkod daripada tab CME HTA" }));
  // CME Unit: penceramah = staf dalam lajur Nama Penceramah; peserta = staf aktif lain yang tidak bercuti / time off pada masa CME.
  // Dikira hanya bagi sesi yang sudah berlangsung (tarikh <= hari ini).
  const t = todayStr();
  (S.events || []).filter(e => e.cme && e.date.slice(0, 4) === y && e.date <= t).forEach(e => {
    const m = e.cme.penceramah ? matchStaf(e.cme.penceramah, CONFIG.TAKWIM.TAB_CME) : null;
    const base = { src: "auto", mula: e.date, tamat: e.date, tajuk: e.cme.tajuk || "CME Unit", tempat: "Unit Fisioterapi HTA",
      masa: e.masa && !isTBC(e.masa) ? e.masa : "", hari: 0, jam: "", sijil: "" };
    if (m && m.key === key) rows.push({ ...base, jenis: "CME Unit (penceramah)", nota: "Direkod daripada tab CME Unit" });
    else if (cmeUnitHadir(key, e)) rows.push({ ...base, jenis: "CME Unit (peserta)", nota: (m ? `Penceramah: ${m.ringkas} · ` : "") + "dikira hadir (tidak bercuti pada hari CME)" });
  });
  return rows.sort((a, b) => a.mula.localeCompare(b.mula));
}
// Staf dikira hadir CME Unit jika aktif dan tidak bercuti / berkursus / time off yang bertindih dengan masa CME
function cmeUnitHadir(key, e) {
  const st = ltStaf(key);
  if (!st || !st.aktif || holsOn(e.date).length) return false;
  const pm = (() => { const m = String(e.masa || "").match(/(\d{1,2})[:.](\d{2})/); if (!m) return true; const h = +m[1]; return h < 8 || h >= 12 || /ptg|petang/i.test(e.masa); })();
  const lv = cutiOnDay(e.date).find(x => x.key === key);
  if (lv && !(lv.half === "pagi" && pm) && !(lv.half === "petang" && !pm)) return false;
  const span = (() => { const m = String(e.masa || "").match(/(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/); if (!m) return null;
    const f = h => (pm && h < 8 ? h + 12 : h); return [f(+m[1]) * 60 + +m[2], f(+m[3]) * 60 + +m[4]]; })();
  const to = (typeof timeoffOnDay === "function" ? timeoffOnDay(e.date) : []).filter(x => x.key === key);
  if (to.some(x => { const a = toMin(x.mula), b = toMin(x.akhir); return !span || a == null || b == null || (a < span[1] && b > span[0]); })) return false;
  return true;
}
const ltRange = r => r.mula === r.tamat ? fmtShort(r.mula) : `${fmtShort(r.mula)} – ${fmtShort(r.tamat)}`;

function renderLatihan(el) {
  if (!latihanOn()) { el.innerHTML = emptyHTML("Rekod latihan belum diaktifkan.", "CONFIG.LATIHAN tiada dalam js/config.js."); return; }
  if (!S.staf) { el.innerHTML = emptyHTML("Tab Staf belum ada.", "Rekod latihan perlukan senarai staf."); return; }
  // Kekalkan borang yang sedang diisi bila data dimuat semula
  if (LT.keep && $("#ltForm", el)) { $("#ltList", el).innerHTML = ltListHTML(); return; }
  LT.keep = false;
  const key = ltDefaultKey(), year = ltYear(), cy = +todayStr().slice(0, 4);
  const years = [...new Set([cy - 1, cy, cy + 1, ...(S.latihan || []).map(x => +x.mula.slice(0, 4))])].sort();
  el.innerHTML = `
  <div class="page-head"><div class="ph-main"><p class="ph-eyebrow">Rekod latihan</p><h1 class="ph-title">Latihan staf</h1>
    <p class="ph-sub">Kursus, bengkel, conference, seminar dan CME luar. CME HTA dan CME Unit (penceramah / peserta) direkod automatik.</p></div>
    <div class="ph-actions lt-tools">
      <select class="inp" id="ltKey" aria-label="Staf">${ltStaffList().map(s => `<option value="${esc(s.key)}"${s.key === key ? " selected" : ""}>${esc(s.ringkas)}</option>`).join("")}</select>
      <select class="inp" id="ltYear" aria-label="Tahun">${years.map(y => `<option${y === year ? " selected" : ""}>${y}</option>`).join("")}</select>
      <button type="button" class="btn" data-act="lt-print">${ICO.print || ""}Cetak rekod</button>
      ${isAdmin() ? `<button type="button" class="btn btn-ghost" data-act="lt-print-all">Cetak semua staf</button>` : ""}
    </div></div>
  <div class="cols">
    <div class="col-main"><section class="card"><div id="ltList">${ltListHTML()}</div></section></div>
    <div class="col-side">${ltFormHTML()}</div>
  </div>`;
  $("#ltKey").addEventListener("change", e => { LT.key = e.target.value; $("#ltList").innerHTML = ltListHTML(); });
  $("#ltYear").addEventListener("change", e => { LT.year = +e.target.value; $("#ltList").innerHTML = ltListHTML(); });
  bindLtForm();
}

function ltListHTML() {
  const key = ltDefaultKey(), year = ltYear(), st = ltStaf(key), rows = ltRows(key, year);
  const nLt = rows.filter(r => r.src === "lt"), days = nLt.reduce((a, r) => a + r.hari, 0);
  const jam = rows.reduce((a, r) => a + (parseFloat(r.jam) || 0), 0);
  const head = `<div class="card-h"><h2>${esc(st ? st.ringkas : key)} <span class="muted">· ${year}</span></h2>
    <span class="muted small">${rows.length} rekod${days ? ` · ${days} hari` : ""}${jam ? ` · ${+jam.toFixed(2)} jam CPD` : ""}</span></div>`;
  if (!rows.length) return head + `<div class="card-b">${emptyHTML("Tiada rekod latihan.", S.latihan ? "Isi borang di sebelah untuk tambah rekod." : "Tab Rekod Latihan akan dicipta bila rekod pertama dihantar.")}</div>`;
  return head + `<ul class="lt-list">${rows.map(r => {
    const can = r.src === "lt" && (ltMine(r.x) || isAdmin());
    return `<li class="lt-it${r.src === "auto" ? " is-auto" : ""}${r.x && LT.editId === r.x.id ? " is-edit" : ""}">
      <span class="lt-d"><b>${esc(ltRange(r))}</b>${r.masa ? `<small>${esc(r.masa)}</small>` : ""}</span>
      <span class="lt-b"><span class="lt-j">${esc(r.jenis)}</span><span class="lt-t">${esc(r.tajuk)}</span>
        ${r.tempat ? `<span class="lt-s">${esc(r.tempat)}</span>` : ""}
        <span class="lt-s">${[r.hari ? `${r.hari} hari bekerja` : "", r.jam ? `${r.jam} jam CPD` : "", r.nota || ""].filter(Boolean).join(" · ")}</span></span>
      <span class="lt-a">${r.sijil ? `<a class="btn btn-sm" href="${esc(r.sijil)}" target="_blank" rel="noopener">${ICO.clip || ""}Sijil</a>` : ""}
        ${can ? `<button type="button" class="btn btn-sm btn-ghost" data-act="lt-edit" data-id="${esc(r.x.id)}">Edit</button>
        <button type="button" class="btn btn-sm btn-ghost adm-del" data-act="lt-del" data-id="${esc(r.x.id)}">Padam</button>` : ""}</span>
    </li>`;
  }).join("")}</ul>`;
}

function ltFormHTML() {
  if (!khasApiOn()) return `<section class="card"><div class="card-b">${emptyHTML("Borang belum disambung.", "API Apps Script belum ditetapkan dalam config.")}</div></section>`;
  const x = LT.editId ? (S.latihan || []).find(r => r.id === LT.editId) : null;
  const me = x ? x.key : ltDefaultKey();
  return `<form class="card" id="ltForm" novalidate>
    <div class="card-h"><h2>${x ? "Edit rekod latihan" : "Tambah rekod latihan"}</h2>${x ? `<button type="button" class="btn btn-sm btn-ghost" data-act="lt-cancel">Batal edit</button>` : ""}</div>
    <div class="card-b">
      <div class="fld"><label for="lNama">Nama staf <span class="req">*</span></label>
        <select id="lNama" class="inp">${ltStaffList().map(s => `<option value="${esc(s.key)}"${s.key === me ? " selected" : ""}>${esc(s.ringkas)}</option>`).join("")}</select></div>
      <div class="fld"><label for="lJenis">Jenis <span class="req">*</span></label>
        <select id="lJenis" class="inp">${LT_JENIS.map(j => `<option${x && x.jenis === j ? " selected" : ""}>${j}</option>`).join("")}</select>
        <small>CME: hanya CME luar. CME Unit dan CME HTA tidak perlu diisi.</small></div>
      <div class="fld"><label for="lTajuk">Tajuk <span class="req">*</span></label>
        <input id="lTajuk" class="inp" maxlength="200" value="${esc(x ? x.tajuk : "")}" placeholder="cth. Kursus Pengurusan Kesakitan Kronik"></div>
      <div class="fld-row">
        <div class="fld"><label for="lPenganjur">Penganjur</label><input id="lPenganjur" class="inp" maxlength="200" value="${esc(x ? x.penganjur : "")}" placeholder="cth. Bahagian Perkembangan Perubatan"></div>
        <div class="fld"><label for="lTempat">Tempat</label><input id="lTempat" class="inp" maxlength="200" value="${esc(x ? x.tempat : "")}" placeholder="cth. IPK, Setia Alam"></div>
      </div>
      <div class="fld-row">
        <div class="fld"><label for="lMula">Tarikh mula <span class="req">*</span></label><input id="lMula" class="inp" type="date" value="${x ? x.mula : ""}"></div>
        <div class="fld"><label for="lTamat">Tarikh tamat</label><input id="lTamat" class="inp" type="date" value="${x && x.tamat !== x.mula ? x.tamat : ""}"><small>Kosongkan jika sehari.</small></div>
      </div>
      <div class="fld-row">
        <div class="fld"><label for="lMm">Masa mula</label><input id="lMm" class="inp" type="time" value="${esc(x ? x.masaMula : "08:00")}"></div>
        <div class="fld"><label for="lMt">Masa tamat</label><input id="lMt" class="inp" type="time" value="${esc(x ? x.masaTamat : "17:00")}"></div>
      </div>
      <div class="fld"><label for="lJam">Jam CPD</label><input id="lJam" class="inp" inputmode="decimal" maxlength="6" value="${esc(x ? x.jam : "")}" placeholder="cth. 7"></div>
      <div class="fld"><span class="lbl">Sijil (jika ada)</span>
        ${x && x.sijil ? `<div class="att-cur"><a href="${esc(x.sijil)}" target="_blank" rel="noopener">${esc(x.fail || "Sijil semasa")}</a>
          <label class="mini-tg"><input type="checkbox" id="lBuang"> Buang sijil</label></div>` : ""}
        <label class="drop" id="lDrop"><input type="file" id="lFail" accept="application/pdf,image/jpeg,image/png">
          <span class="drop-t" id="lDropT">${x && x.sijil ? "Pilih fail baharu untuk <b>ganti</b> sijil" : "Pilih fail PDF, JPG atau PNG"} <span class="muted">(maks 10 MB)</span></span></label>
        <p class="hint">${ICO.alert}<span>Sijil boleh dibuka oleh sesiapa yang ada pautan. Jangan muat naik dokumen TERHAD/SULIT.</span></p>
      </div>
      <p class="hint">${ICO.alert}<span>Jika tarikh latihan bertembung dengan jadual rutin, slot anda keluar dalam <b>Tugasan gantian</b> untuk admin tetapkan staf pengganti.</span></p>
      <p class="form-err" id="lErr" role="alert" hidden></p>
    </div>
    <div class="card-f adm-actions">
      <button type="reset" class="btn btn-ghost">Kosongkan</button>
      <button type="submit" class="btn btn-primary" id="lSubmit">${x ? "Simpan perubahan" : "Hantar rekod"}</button>
    </div></form>`;
}

function bindLtForm() {
  const f = $("#ltForm"); if (!f) return;
  f.addEventListener("input", () => { LT.keep = true; });
  $("#lFail").addEventListener("change", e => {
    const fl = e.target.files[0];
    $("#lDropT").innerHTML = fl ? `<b>${esc(fl.name)}</b> <span class="muted">(${(fl.size / 1048576).toFixed(1)} MB)</span>` : `Pilih fail PDF, JPG atau PNG <span class="muted">(maks 10 MB)</span>`;
    $("#lDrop").classList.toggle("has-file", !!fl);
  });
  f.addEventListener("reset", () => { setTimeout(() => { $("#lFail").dispatchEvent(new Event("change")); $("#lErr").hidden = true; LT.keep = false; }); });
  f.addEventListener("submit", ltSubmit);
}

async function ltSubmit(ev) {
  ev.preventDefault();
  if (LT.busy) return;
  const v = s => $(s).value.trim(), err = $("#lErr"), btn = $("#lSubmit");
  const st = ltStaf(v("#lNama"));
  const data = { nama: st ? (st.penuh || st.ringkas) : "", jenis: v("#lJenis"), tajuk: v("#lTajuk"), penganjur: v("#lPenganjur"), tempat: v("#lTempat"),
    mula: v("#lMula"), tamat: v("#lTamat"), masaMula: v("#lMm"), masaTamat: v("#lMt"), jam: v("#lJam").replace(",", ".") };
  const fail = $("#lFail").files[0], buang = !!($("#lBuang") && $("#lBuang").checked), editId = LT.editId;
  const p = [];
  if (!st) p.push("Pilih nama staf.");
  if (!data.tajuk) p.push("Tajuk wajib diisi.");
  if (!data.mula) p.push("Tarikh mula wajib diisi.");
  if (data.tamat && data.tamat < data.mula) p.push("Tarikh tamat sebelum tarikh mula.");
  if (data.masaMula && data.masaTamat && data.masaTamat <= data.masaMula) p.push("Masa tamat mesti selepas masa mula.");
  if (data.jam && !/^\d{1,3}(\.\d{1,2})?$/.test(data.jam)) p.push("Jam CPD mesti nombor.");
  if (fail && !/^(application\/pdf|image\/jpeg|image\/png)$/.test(fail.type)) p.push("Sijil mesti PDF, JPG atau PNG.");
  if (fail && fail.type === "application/pdf" && fail.size > 10 * 1048576) p.push("Fail PDF melebihi 10 MB.");
  if (p.length) { err.textContent = p.join(" "); err.hidden = false; return; }
  err.hidden = true;
  LT.busy = true; btn.disabled = true; btn.textContent = fail ? "Memuat naik…" : "Menyimpan…";
  try {
    const file = fail ? await readFileB64(fail) : null;
    const auth = isAdmin() ? { pin: admPin.get() } : { kod: ltKod.get(editId) };
    const r = editId ? await khasApi("latihan_update", Object.assign({ id: editId, data, file, buang }, auth))
                     : await khasApi("latihan_add", { data, file });
    if (!editId && r.kod) ltKod.set(r.id, r.kod);
    // papar segera; data penuh dimuat semula sebentar lagi
    S.latihan = S.latihan || [];
    const old = editId ? S.latihan.find(x => x.id === editId) : null;
    const rec = { id: r.id || editId, nama: data.nama, jenis: data.jenis, tajuk: data.tajuk, penganjur: data.penganjur, tempat: data.tempat,
      mula: data.mula, tamat: data.tamat || data.mula, masaMula: data.masaMula, masaTamat: data.masaTamat, jam: data.jam,
      sijil: r.sijil || "", fail: r.fail || "" };
    if (old) Object.assign(old, rec); else S.latihan.push(rec);
    S.latihan.sort((a, b) => a.mula.localeCompare(b.mula));
    indexLatihan(); indexCuti();
    LT.key = st.key; LT.year = +data.mula.slice(0, 4); LT.editId = ""; LT.keep = false;
    toast(editId ? "Perubahan disimpan." : "Rekod latihan dihantar.");
    render();
    setTimeout(load, 2500);
  } catch (e) {
    err.textContent = /Tindakan tidak sah/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu) sebelum rekod latihan boleh dihantar." : e.message;
    err.hidden = false;
  } finally { LT.busy = false; if (btn.isConnected) { btn.disabled = false; btn.textContent = LT.editId ? "Simpan perubahan" : "Hantar rekod"; } }
}

function ltEdit(id) { LT.editId = id; LT.keep = false; render(); const f = $("#ltForm"); if (f) f.scrollIntoView({ behavior: "smooth", block: "start" }); }
async function ltDelete(id) {
  const x = (S.latihan || []).find(r => r.id === id); if (!x) return;
  if (!confirm(`Padam rekod "${x.tajuk}"?${x.sijil ? " Sijil dalam Drive juga dipadam." : ""}`)) return;
  try {
    await khasApi("latihan_delete", Object.assign({ id }, isAdmin() ? { pin: admPin.get() } : { kod: ltKod.get(id) }));
    ltKod.set(id, "");
    S.latihan = S.latihan.filter(r => r.id !== id); indexCuti();
    if (LT.editId === id) LT.editId = "";
    LT.keep = false; render(); toast("Rekod dipadam."); setTimeout(load, 2500);
  } catch (e) { toast(/Tindakan tidak sah/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu)." : e.message, true); }
}

/* ---------- Cetak rekod latihan (A4 potret, satu staf satu muka surat) ---------- */
function ltDocHTML(key, year) {
  const st = ltStaf(key) || { ringkas: key, penuh: "", jawatan: "" }, rows = ltRows(key, year);
  const days = rows.reduce((a, r) => a + r.hari, 0), jam = rows.reduce((a, r) => a + (parseFloat(r.jam) || 0), 0);
  const rp = typeof rosterStaff === "function" ? rosterStaff().find(p => p.key === key) : null;
  return `<section class="gn-doc">
    <div class="gd-h"><div class="gd-t">REKOD LATIHAN STAF ${year}</div><div class="gd-s">Unit Fisioterapi, Hospital Tunku Azizah, Kuala Lumpur</div></div>
    <table class="gd-meta"><tbody>
      <tr><th>Nama</th><td>${esc(st.penuh || st.ringkas)}</td></tr>
      <tr><th>Jawatan</th><td>${esc(st.jawatan || "—")}</td></tr>
      ${rp && rp.kawasan ? `<tr><th>Kawasan</th><td>${esc(rp.kawasan)}</td></tr>` : ""}
      <tr><th>Ringkasan</th><td>${rows.length} rekod${days ? ` · ${days} hari bekerja` : ""}${jam ? ` · ${+jam.toFixed(2)} jam CPD` : ""}</td></tr>
    </tbody></table>
    <h3 class="gd-sub">Senarai latihan</h3>
    ${rows.length ? `<table class="gd-tbl lt-tbl"><thead><tr><th>Bil</th><th>Tarikh</th><th>Jenis</th><th>Tajuk</th><th>Penganjur / tempat</th><th>Hari</th><th>Jam CPD</th><th>Sijil</th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(ltRange(r))}${r.masa ? `<br><small>${esc(r.masa)}</small>` : ""}</td><td>${esc(r.jenis)}</td>
        <td>${esc(r.tajuk)}${r.nota ? `<br><small>${esc(r.nota)}</small>` : ""}</td><td>${esc(r.tempat || "—")}</td><td>${r.hari || "—"}</td><td>${esc(r.jam || "—")}</td><td>${r.sijil ? "Ada" : "—"}</td></tr>`).join("")}</tbody></table>`
      : `<div class="gd-empty">Tiada rekod latihan bagi tahun ${year}.</div>`}
    <div class="gd-f">Rekod ini dijana secara automatik oleh Planner Unit Fisioterapi HTA pada <b>${esc(PRINTED_AT())}</b>. Tiada tandatangan diperlukan.<br>
      Sumber: tab Rekod Latihan (diisi oleh staf), CME HTA dan CME Unit dalam Google Sheet Takwim Unit.</div>
  </section>`;
}
function printLatihan(all) {
  const year = ltYear();
  const keys = all ? ltStaffList().map(s => s.key) : [ltDefaultKey()];
  let box = document.getElementById("gnPrint");
  if (!box) { box = document.createElement("div"); box.id = "gnPrint"; box.className = "gn-printbox"; document.body.appendChild(box); }
  box.innerHTML = keys.map(k => ltDocHTML(k, year)).join("");
  const old = document.title, st = ltStaf(keys[0]);
  document.title = all ? `Rekod Latihan Staf ${year}` : `Rekod Latihan ${st ? st.ringkas : ""} ${year}`;
  document.documentElement.classList.add("gn-printing");
  const done = () => { document.documentElement.classList.remove("gn-printing"); box.innerHTML = ""; document.title = old; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}
