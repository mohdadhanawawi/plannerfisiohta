/* Paparan Hari Ini: status, tugasan & aktiviti staf terpilih */

function renderToday(el) {
  if (!S.ready) { el.innerHTML = loadingHTML(); return; }
  const ds = S.day || todayStr();
  const t = todayStr();
  const es = eventsOn(ds);
  const rel = ds === t ? "Hari ini" : relDay(ds);

  el.innerHTML = `
  <div class="page-head">
    <div class="ph-main">
      <p class="ph-eyebrow${ds === t ? " is-now" : ""}">${esc(rel)}</p>
      <h1 class="ph-title">${fmtDay(ds)} <span>${yOf(ds)}</span></h1>
    </div>
    <div class="ph-actions">${dayNavHTML(ds, "day")}</div>
  </div>
  ${dayNoticesHTML(ds)}
  <div class="cols">
    <div class="col-main">
      ${myCardHTML(ds)}
      ${myRosterHTML(ds)}
      ${todayGantiHTML(ds)}
      <section class="card">
        <div class="card-h"><h2>Aktiviti unit</h2><span class="card-c">${es.length || ""}</span></div>
        <div class="card-b">${es.length || cmehtaOnDay(ds).length ? `<div class="list">${es.map(e => itemHTML(e, { noDate: true })).join("")}${cmehtaOnDay(ds).map(s => chRowHTML(s, { noDate: true })).join("")}</div>` : `<p class="muted">Tiada aktiviti unit pada hari ini.</p>`}</div>
      </section>
      ${myWeekHTML(ds)}
    </div>
    <aside class="col-side">
      ${myUpcomingCardHTML(ds)}
      ${myOncallCardHTML(ds)}
      <section class="card">
        <div class="card-h"><h2>Akan datang</h2><a class="card-link" href="#/kalendar">Kalendar</a></div>
        ${upcomingHTML(4)}
      </section>
    </aside>
  </div>`;
}

/* Navigasi hari (dikongsi Hari Ini & Unit). prefix: "day" | "unit" */
function dayNavHTML(ds, prefix) {
  const t = todayStr();
  return `<div class="btn-group">
    <button type="button" class="btn btn-icon" data-act="${prefix}-prev" aria-label="Hari sebelum">${ICO.left}</button>
    <button type="button" class="btn" data-act="${prefix}-today" ${ds === t ? "disabled" : ""}>Hari ini</button>
    <button type="button" class="btn btn-icon" data-act="${prefix}-next" aria-label="Hari seterusnya">${ICO.right}</button>
  </div>`;
}

function dayNoticesHTML(ds) {
  const t = todayStr(), hs = holsOn(ds);
  let out = "";
  const mine = myCuti(ds);
  if (mine) {
    out += `<div class="notice notice-blue">${ICO.person}<span><b>${ds === t ? "Anda" : "Anda dijadualkan"} ${mine.kind === "kursus" ? "berkursus / bertugas luar" : "bercuti"}${ds === t ? " hari ini" : ""}</b> · ${esc(mine.label)} · ${esc(cutiRange(mine))}</span></div>`;
  }
  myOncallOn(ds).forEach(o => {
    out += `<div class="notice notice-oc">${ICO.phone}<span><b>${ds === t ? "Anda bertugas oncall hari ini" : "Anda dijadualkan bertugas oncall"}</b>${o.asalR ? ` · menggantikan ${esc(o.asalR)}` : ""}</span></div>`;
  });
  myCmehtaOn(ds).forEach(s => {
    out += `<div class="notice notice-ch">${ICO.users}<span><b>${ds === t ? "Anda menghadiri CME HTA hari ini" : "Anda dijadualkan menghadiri CME HTA"}</b>${s.masa ? " · " + esc(s.masa) : ""}${s.tajuk ? " · " + esc(s.tajuk) : ""}</span></div>`;
  });
  myTimeoffOn(ds).forEach(to => {
    out += `<div class="notice notice-to">${ICO.clock}<span><b>${ds === t ? "Anda mengambil time off hari ini" : "Anda dijadualkan time off"}</b>${toWhen(to) ? " · " + esc(toWhen(to)) : ""}</span></div>`;
  });
  const others = oncallOnDay(ds).filter(o => !isMyOncall(o));
  const ocTxt = others.length ? ` Petugas oncall: <b>${esc(others.map(oncallName).join(", "))}</b>.` : "";
  if (hs.length) {
    out += hs.map(h => `<div class="notice notice-red${h.tentative ? " is-tentative" : ""}">
      <b>Cuti umum${h.tentative ? " (belum disahkan)" : ""}</b><span>${esc(h.nama)}${ocTxt}</span></div>`).join("");
  } else if (isWeekend(ds) && !(myOncallOn(ds).length && !others.length)) {
    out += `<div class="notice"><b>Hujung minggu</b><span>${ocTxt ? ocTxt.trim() : "Tiada tugasan klinikal berjadual."}</span></div>`;
  }
  return out;
}

/* Isnin–Jumaat bagi minggu tarikh ds (hujung minggu → minggu berikutnya) */
function weekDays(ds) {
  const d = parseYmd(ds), w = d.getDay();
  const mon = addDays(ds, w === 0 ? 1 : w === 6 ? 2 : 1 - w);
  return [0, 1, 2, 3, 4].map(i => addDays(mon, i));
}
function weekTitle(days) {
  const a = parseYmd(days[0]), b = parseYmd(days[4]);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${BULAN[b.getMonth()]}`
    : `${a.getDate()} ${BLN3[a.getMonth()]} – ${b.getDate()} ${BLN3[b.getMonth()]}`;
}

/* "Minggu ini" untuk staf: cuti umum, cuti sendiri, tugasan khas sendiri, aktiviti unit */
function myWeekHTML(ds) {
  const days = weekDays(ds), t = todayStr();
  const rows = days.map(d => {
    const bits = [];
    holsOn(d).forEach(h => bits.push(`<span class="wk-b is-hol">${esc(h.nama)}</span>`));
    myOncallOn(d).forEach(() => bits.push(`<span class="wk-b is-oc">Oncall</span>`));
    myCmehtaOn(d).forEach(s => bits.push(`<span class="wk-b is-ch">CME HTA${s.masa ? " · " + esc(s.masa) : ""}${s.tajuk ? " · " + esc(s.tajuk) : ""}</span>`));
    myTimeoffOn(d).forEach(to => bits.push(`<span class="wk-b is-to">Time off${toWhen(to) ? " · " + esc(toWhen(to)) : ""}</span>`));
    const lv = myCuti(d);
    if (lv) bits.push(`<span class="wk-b is-lv">${esc(lv.kind === "kursus" ? "Berkursus" : "Bercuti")} · ${esc(lv.label)}</span>`);
    myKhasOn(d).forEach(k => bits.push(`<span class="wk-b is-khas">${esc(k.tajuk)}${k.masa ? ` · ${esc(k.masa)}` : ""}</span>`));
    eventsOn(d).filter(visible).forEach(e => bits.push(`<span class="wk-b" style="--cc:${cv(e.cat)}">${esc(e.aktiviti)}${e.masa && !isTBC(e.masa) ? ` · ${esc(e.masa)}` : ""}</span>`));
    const dd = parseYmd(d);
    return `<li><button type="button" class="wk-row${d === ds ? " is-sel" : ""}${d === t ? " is-today" : ""}${d < t ? " is-past" : ""}" data-act="day-go" data-d="${d}">
      <span class="wk-d"><b>${dd.getDate()}</b><span>${HARI3[dd.getDay()]}</span></span>
      <span class="wk-c">${bits.join("") || `<span class="muted">—</span>`}</span></button></li>`;
  }).join("");
  return `<section class="card"><div class="card-h"><h2>Minggu ini</h2><span class="card-c">${weekTitle(days)}</span></div><ul class="wk">${rows}</ul></section>`;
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

/* Kad oncall saya akan datang */
function myOncallCardHTML(ds) {
  if (!S.me || !S.oncall || !S.oncall.list.length) return "";
  const up = oncallFrom(addDays(ds, 1), 4, true);
  return `<section class="card"><div class="card-h"><h2>Oncall saya</h2><span class="card-c">${up.length || ""}</span></div>
    ${oncallListHTML(up, { mine: true, empty: "Tiada oncall dijadualkan untuk anda." })}</section>`;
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
