/* =====================================================================
   JADUAL TUGASAN GANTIAN (paparan semua staf, baca sahaja)
   Tab "Gantian" + kad "Tugasan gantian hari ini" dalam Hari Ini.
   Data: gantiNeeds(ds) daripada data-gantian.js (roster + cuti + time off
   + tab Tugasan Gantian yang diisi admin).
   ===================================================================== */
const GP = { ds: null };

// Teks siapa ganti satu slot (tanpa HTML admin)
function gpCover(n) {
  if (!n.c.gs.length) return `<span class="gp-st is-open">Belum ditetapkan</span>`;
  if (n.c.gs.some(g => g.none)) { const g = n.c.gs.find(x => x.none); return `<span class="gp-st is-none">Tiada penggantian${g.sebab ? ` · ${esc(g.sebab)}` : ""}</span>`; }
  const mine = n.c.gs.some(g => S.me && g.gantiS.key === S.me.key);
  return `<span class="gp-to${mine ? " is-me" : ""}">${coverTxt(n.c, n.x)}</span>${n.c.left.length ? `<br><span class="gp-st is-open">Belum diagih: ${esc(n.c.left.join(", "))}</span>` : ""}`;
}
const gpMine = n => !!S.me && (n.p.key === S.me.key || (n.ns ? n.ns : [n]).some(m => m.c.gs.some(g => g.gantiS && g.gantiS.key === S.me.key)));
const gpLv = lv => lv.kind === "timeoff" ? `Time off ${lv.range.split(" · ")[0]}` : lv.kind === "kursus" ? "Tugas luar" : (lv.label || "Cuti") + (lv.half && lv.half !== "separuh" ? ` (${lv.half})` : "");

// Senarai slot satu hari, dikumpul ikut staf tidak hadir
function gpDayHTML(ds, opt = {}) {
  const needs = gantiNeeds(ds);
  if (!needs.length) return `<p class="muted${opt.pad ? " pad" : ""}">Tiada tugasan gantian diperlukan pada hari ini.</p>`;
  const by = [];
  gnUnits(needs).forEach(u => { let g = by.find(x => x.p.key === u.p.key); if (!g) by.push(g = { p: u.p, lv: u.lv, l: [] }); g.l.push(u); });
  return `<div class="gp-list">${by.map(g => `<div class="gp-p${g.l.some(gpMine) ? " is-me" : ""}">
    <div class="gp-ph"><b>${esc(g.p.ringkas)}</b>${g.p.kawasan ? `<span class="muted">${esc(g.p.kawasan)}</span>` : ""}<span class="gn-lv">${esc(gpLv(g.lv))}</span></div>
    <ul class="gp-rows">${g.l.map(u => { const n = u.ns[0], note = unitNote(u); return `<li class="${u.ns.every(m => m.c.full) ? "is-ok" : "is-open"}">
      <span class="rt-t">${esc(unitSlot(u))}<small>${unitSpan(u, ds)}</small></span>
      <span class="rt-a"><b>${esc(n.x.aktiviti)}</b>${n.x.lokasi ? `<small>${esc(n.x.lokasi)}</small>` : ""}</span>
      <span class="gp-cv">${gpCover(n)}${note ? `<br><span class="gp-note">Catatan: ${esc(note)}</span>` : ""}</span></li>`; }).join("")}</ul></div>`).join("")}</div>`;
}

function renderGantianStaf(el) {
  const head = `<div class="page-head"><div class="ph-main"><p class="ph-eyebrow">Jadual tugasan gantian</p>
    <h1 class="ph-title">Tugasan gantian</h1><p class="ph-sub">Agihan tugasan staf yang bercuti, bertugas luar atau time off, seperti yang ditetapkan oleh admin.</p></div>`;
  if (!gantianOn()) { el.innerHTML = head + `</div><div class="card"><div class="card-b"><p class="muted">Tugasan gantian belum dihubungkan.</p></div></div>`; return; }
  if (!S.ready) { el.innerHTML = head + `</div>` + loadingHTML(); return; }
  if (!S.roster || !S.cuti) { el.innerHTML = head + `</div><div class="card"><div class="card-b"><p class="muted">Jadual roster atau rekod cuti belum dapat dibaca.</p></div></div>`; return; }
  const ds = GP.ds = GP.ds || gnDefault(), needs = gantiNeeds(ds), done = needs.filter(n => n.c.full).length;
  // hari bekerja akan datang yang ada gantian
  const days = []; let d = gnDefault();
  for (let k = 0; k < 20; k++) { const l = gantiNeeds(d); if (l.length) days.push({ d, l }); d = gnStep(d, 1); }
  el.innerHTML = head + `<div class="ph-actions">
      <button type="button" class="btn btn-icon" data-act="gp-step" data-dir="-1" aria-label="Hari bekerja sebelumnya">${ICO.left}</button>
      <input type="date" class="inp gn-date" id="gpDate" value="${ds}" aria-label="Tarikh">
      <button type="button" class="btn btn-icon" data-act="gp-step" data-dir="1" aria-label="Hari bekerja berikutnya">${ICO.right}</button></div></div>
    <div class="cols">
      <div class="col-main"><section class="card">
        <div class="card-h"><h2>${esc(fmtLong(ds))}</h2>${needs.length ? `<span class="gn-count${done < needs.length ? " is-open" : ""}">${done} daripada ${needs.length} slot ditetapkan</span>` : ""}</div>
        <div class="card-b">${isWorkday(ds) ? gpDayHTML(ds) : `<p class="muted">Bukan hari bekerja.</p>`}</div></section></div>
      <aside class="col-side"><section class="card"><div class="card-h"><h2>20 hari bekerja akan datang</h2></div>
        ${days.length ? `<ul class="adm-list">${days.map(x => { const ok = x.l.filter(n => n.c.full).length, me = x.l.some(gpMine);
          return `<li class="${x.d === ds ? "is-editing" : ""}"><button type="button" class="adm-it" data-act="gp-go" data-ds="${x.d}">
            <span class="adm-d">${esc(fmtDay(x.d))}${me ? ` <span class="gn-badge">Saya</span>` : ""}</span>
            <span class="adm-t">${esc([...new Set(x.l.map(n => n.p.ringkas))].join(", "))}</span>
            <span class="adm-s${ok < x.l.length ? " txt-amber" : ""}">${ok === x.l.length ? "Semua slot ditetapkan" : `${x.l.length - ok} slot belum ditetapkan`}</span></button></li>`; }).join("")}</ul>`
          : `<div class="card-b"><p class="muted">Tiada tugasan gantian dalam 20 hari bekerja akan datang.</p></div>`}</section></aside>
    </div>`;
  $("#gpDate").addEventListener("change", e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { GP.ds = e.target.value; render(); } });
}

// Kad Hari Ini (selepas Jadual rutin): semua tugasan gantian unit pada hari ini
function todayGantiHTML(ds) {
  if (!gantianOn() || !S.roster || !S.cuti || !isWorkday(ds) || !gantiNeeds(ds).length) return "";
  return `<section class="card"><div class="card-h"><h2>Tugasan gantian hari ini</h2><a class="card-link" href="#/gantian" data-act="gp-open" data-ds="${ds}">Jadual gantian</a></div>
    <div class="card-b">${gpDayHTML(ds)}</div></section>`;
}
