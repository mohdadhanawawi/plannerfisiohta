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
  const mine = myCuti(ds);
  if (mine) {
    notice += `<div class="notice notice-blue">${ICO.person}<span><b>${ds === t ? "Anda" : "Anda dijadualkan"} ${mine.kind === "kursus" ? "berkursus / bertugas luar" : "bercuti"}${ds === t ? " hari ini" : ""}</b> · ${esc(mine.label)} · ${esc(cutiRange(mine))}</span></div>`;
  }
  if (hs.length) {
    notice += hs.map(h => `<div class="notice notice-red${h.tentative ? " is-tentative" : ""}">
      <b>Cuti umum${h.tentative ? " (belum disahkan)" : ""}</b><span>${esc(h.nama)}</span></div>`).join("");
  } else if (we) {
    notice += `<div class="notice"><b>Hujung minggu</b><span>Tiada tugasan klinikal berjadual.</span></div>`;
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
      ${myCardHTML(ds)}
      <section class="card">
        <div class="card-h"><h2>Aktiviti unit</h2><span class="card-c">${es.length || ""}</span></div>
        <div class="card-b">${es.length ? `<div class="list">${es.map(e => itemHTML(e, { noDate: true })).join("")}</div>` : `<p class="muted">Tiada aktiviti unit pada hari ini.</p>`}</div>
      </section>
    </div>
    <aside class="col-side">
      ${myUpcomingCardHTML(ds)}
      <section class="card">
        <div class="card-h"><h2>Akan datang</h2><a class="card-link" href="#/kalendar">Kalendar</a></div>
        ${upcomingHTML(4)}
      </section>
    </aside>
  </div>`;
}

function setDay(ds) { S.day = ds; render(); }

function myUpcomingCardHTML(ds) {
  if (!S.me || !S.khas) return "";
  const up = myKhasUpcoming(addDays(ds, 1), 4);
  if (!up.length) return "";
  return `<section class="card"><div class="card-h"><h2>Tugasan saya akan datang</h2><span class="card-c">${up.length}</span></div>
    <ul class="uplist">${up.map(k => {
      const d = parseYmd(k.mula);
      return `<li><button type="button" class="up" data-act="open-khas" data-id="${esc(k.id)}" style="--cc:var(--brand)">
        <span class="up-date"><b>${d.getDate()}</b><span>${BLN3[d.getMonth()]}</span></span>
        <span class="up-body"><span class="up-when">${relDay(k.mula)} · ${HARI[d.getDay()]}</span><span class="up-t">${esc(k.tajuk)}${k.lampiran ? ` <span class="att">${ICO.clip}</span>` : ""}</span>
        ${k.masa || k.tempat ? `<span class="up-s">${esc([k.masa, k.tempat].filter(Boolean).join(" · "))}</span>` : ""}</span>
      </button></li>`;
    }).join("")}</ul></section>`;
}

/* Kad "Tugasan saya" — identiti staf + tugasan (tugasan disambung dalam fasa 4) */
function myCardHTML(ds) {
  if (!S.staf) {
    return `<section class="card"><div class="card-h"><h2>Tugasan saya</h2></div>
      <div class="card-b"><p class="muted">Senarai staf belum tersedia. Ketua Unit perlu menambah tab <b>${esc(CONFIG.TAKWIM.TAB_STAF)}</b> dalam Google Sheet.</p></div></section>`;
  }
  if (!S.me) {
    return `<section class="card"><div class="card-h"><h2>Tugasan saya</h2></div>
      <div class="card-b me-empty"><p>Pilih nama anda untuk melihat tugasan dan status cuti sendiri.</p>
      <button type="button" class="btn btn-primary" data-act="pick-open">Pilih nama</button></div></section>`;
  }
  const mine = myKhasOn(ds), lv = myCuti(ds);
  let body;
  if (mine.length) body = `<div class="list">${mine.map(k => khasItemHTML(k, { noDate: true })).join("")}</div>`;
  else if (lv) body = `<p class="muted">Tiada tugasan. Anda ${lv.kind === "kursus" ? "berkursus / bertugas luar" : "bercuti"} pada hari ini.</p>`;
  else body = `<p class="muted">Tiada tugasan khas pada hari ini.</p>`;
  return `<section class="card">
    <div class="card-h"><h2>Tugasan saya</h2>
      <button type="button" class="me-chip" data-act="pick-open" title="Tukar nama"><span class="pk-av sm" aria-hidden="true">${esc(initials(S.me.ringkas))}</span>${esc(S.me.ringkas)}</button>
    </div>
    <div class="card-b">${body}</div>
  </section>`;
}
