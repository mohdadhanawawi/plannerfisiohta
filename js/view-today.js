/* Paparan Hari Ini (asas — tugasan & cuti diri akan disambung dalam fasa seterusnya) */

function renderToday(el) {
  if (!S.ready) { el.innerHTML = loadingHTML(); return; }
  const ds = S.day || todayStr();
  const t = todayStr();
  const es = eventsOn(ds);
  const hs = holsOn(ds);
  const we = isWeekend(ds);
  const rel = ds === t ? "Hari ini" : relDay(ds);

  let notice = "";
  if (hs.length) {
    notice = hs.map(h => `<div class="notice notice-red${h.tentative ? " is-tentative" : ""}">
      <b>Cuti umum${h.tentative ? " (belum disahkan)" : ""}</b><span>${esc(h.nama)}</span></div>`).join("");
  } else if (we) {
    notice = `<div class="notice"><b>Hujung minggu</b><span>Tiada tugasan klinikal berjadual.</span></div>`;
  }

  el.innerHTML = `
  <div class="page-head">
    <div class="ph-main">
      <p class="ph-eyebrow${ds === t ? " is-now" : ""}">${esc(rel)}</p>
      <h1 class="ph-title">${fmtDay(ds)} <span>${yOf(ds)}</span></h1>
    </div>
    <div class="ph-actions">
      <div class="btn-group">
        <button type="button" class="btn btn-icon" data-act="day-prev" aria-label="Hari sebelum">${ICO.left}</button>
        <button type="button" class="btn" data-act="day-today" ${ds === t ? "disabled" : ""}>Hari ini</button>
        <button type="button" class="btn btn-icon" data-act="day-next" aria-label="Hari seterusnya">${ICO.right}</button>
      </div>
    </div>
  </div>
  ${notice}
  <div class="cols">
    <div class="col-main">
      <section class="card">
        <div class="card-h"><h2>Tugasan saya</h2></div>
        <div class="card-b"><p class="muted">Jadual tugasan belum dihubungkan.</p></div>
      </section>
      <section class="card">
        <div class="card-h"><h2>Aktiviti unit</h2><span class="card-c">${es.length || ""}</span></div>
        <div class="card-b">${es.length ? `<div class="list">${es.map(e => itemHTML(e, { noDate: true })).join("")}</div>` : `<p class="muted">Tiada aktiviti unit pada hari ini.</p>`}</div>
      </section>
    </div>
    <aside class="col-side">
      <section class="card">
        <div class="card-h"><h2>Akan datang</h2><a class="card-link" href="#/kalendar">Kalendar</a></div>
        ${upcomingHTML(4)}
      </section>
    </aside>
  </div>`;
}

function setDay(ds) { S.day = ds; render(); }
