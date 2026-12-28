/* Paparan Unit: siapa bercuti / bertugas, aktiviti & ringkasan minggu (untuk Ketua Unit) */

function unitLeaveCardHTML(ds) {
  if (!cutiOn()) {
    return `<section class="card"><div class="card-h"><h2>Bercuti / berkursus</h2></div>
      <div class="card-b"><p class="muted">Rekod cuti staf belum dihubungkan.</p></div></section>`;
  }
  if (!S.cuti) {
    return `<section class="card"><div class="card-h"><h2>Bercuti / berkursus</h2></div>
      <div class="card-b"><p class="muted">Rekod cuti staf tak dapat dimuatkan.</p></div></section>`;
  }
  const lv = cutiOnDay(ds), al = cutiAlert(ds), n = activeCount();
  const nonWork = isWeekend(ds) || holsOn(ds).length;
  return `<section class="card">
    <div class="card-h"><h2>Bercuti / berkursus</h2><span class="card-c">${lv.length}${n ? ` / ${n} staf` : ""}</span></div>
    ${leaveListHTML(lv, { pad: true, empty: nonWork ? "Hari tidak bekerja." : "Tiada staf bercuti." })}
    ${S.cutiErr ? `<div class="card-f txt-amber">Sambungan gagal: data cuti mungkin tidak terkini.</div>` : ""}
  </section>`;
}

function renderUnit(el) {
  if (!S.ready) { el.innerHTML = loadingHTML(); return; }
  const ds = S.unitDay || todayStr(), t = todayStr();
  const es = eventsOn(ds), kh = khasOnDay(ds), lv = cutiOnDay(ds);
  const nonWork = isWeekend(ds) || holsOn(ds).length;
  const n = activeCount();
  const stat = (lbl, v, sub, cls) => `<div class="stat${cls ? " " + cls : ""}"><span class="st-l">${lbl}</span><span class="st-v">${v}</span>${sub ? `<span class="st-s">${sub}</span>` : ""}</div>`;
  const nCuti = lv.filter(x => x.kind === "cuti").length, nKursus = lv.filter(x => x.kind === "kursus").length;
  const al = cutiAlert(ds);
  const avail = n && S.cuti && !nonWork ? n - lv.filter(x => x.known).length : null;

  el.innerHTML = `
  <div class="page-head">
    <div class="ph-main">
      <p class="ph-eyebrow${ds === t ? " is-now" : ""}">${ds === t ? "Hari ini di unit" : esc(relDay(ds))}</p>
      <h1 class="ph-title">${fmtDay(ds)} <span>${yOf(ds)}</span></h1>
    </div>
    <div class="ph-actions">${dayNavHTML(ds, "unit")}</div>
  </div>
  ${holsOn(ds).map(h => `<div class="notice notice-red${h.tentative ? " is-tentative" : ""}"><b>Cuti umum${h.tentative ? " (belum disahkan)" : ""}</b><span>${esc(h.nama)}</span></div>`).join("")}
  ${oncallOnDay(ds).length ? `<div class="notice notice-oc">${ICO.phone}<span><b>Oncall:</b> ${esc(oncallOnDay(ds).map(oncallName).join(", "))}</span></div>` : ""}
  <div class="stats">
    ${stat("Staf aktif", n || "—", S.staf ? "" : "Tab Staf belum ada")}
    ${stat("Hadir (anggaran)", avail == null ? "—" : avail, avail == null ? (nonWork ? "Hari tidak bekerja" : !S.cuti ? "Rekod cuti belum dihubungkan" : "") : `${Math.round(avail / n * 100)}% staf`)}
    ${stat("Bercuti", S.cuti ? nCuti : "—", "", al ? "is-alert" : "")}
    ${stat("Berkursus / tugas luar", S.cuti ? nKursus : "—")}
  </div>
  ${al ? alertHTML(al) : ""}
  <div class="cols">
    <div class="col-main">
      ${unitRosterHTML(ds)}
      ${CONFIG.TUGASAN.SHEET_ID ? `<section class="card">
        <div class="card-h"><h2>Bertugas mengikut kawasan</h2></div>
        <div class="area-grid">${CONFIG.KAWASAN.map(k => `<div class="area"><h3>${esc(k)}</h3><p class="muted">—</p></div>`).join("")}</div>
      </section>` : ""}
      <section class="card">
        <div class="card-h"><h2>Aktiviti unit</h2><span class="card-c">${es.length || ""}</span></div>
        <div class="card-b">${es.length || cmehtaOnDay(ds).length ? `<div class="list">${es.map(e => itemHTML(e, { noDate: true })).join("")}${cmehtaOnDay(ds).map(s => chRowHTML(s, { noDate: true })).join("")}</div>` : `<p class="muted">Tiada aktiviti unit.</p>`}</div>
      </section>
      ${S.khas ? `<section class="card"><div class="card-h"><h2>Tugasan khas</h2><span class="card-c">${kh.length || ""}</span></div>
        <div class="card-b">${kh.length ? `<div class="list">${kh.map(k => khasItemHTML(k, { noDate: true, all: true })).join("")}</div>` : `<p class="muted">Tiada tugasan khas.</p>`}</div></section>` : ""}
      ${unitWeekHTML(ds)}
    </div>
    <aside class="col-side">
      ${unitLeaveCardHTML(ds)}
      ${unitTimeoffCardHTML(ds)}
      ${unitOncallCardHTML(ds)}
    </aside>
  </div>`;
}

/* Time off pada tarikh dipaparkan */
function unitTimeoffCardHTML(ds) {
  if (!timeoffOn() || (!S.timeoff && !S.toErr)) return "";
  const list = timeoffOnDay(ds);
  return `<section class="card"><div class="card-h"><h2>Time off</h2><span class="card-c">${list.length || ""}</span></div>
    ${list.length ? `<div class="card-b"><div class="list">${list.map(t => toRowHTML(t, { noDate: true })).join("")}</div></div>` : `<p class="muted pad">Tiada time off.</p>`}
    ${S.toErr ? `<div class="card-f txt-amber">Sambungan gagal: data time off mungkin tidak terkini.</div>` : ""}</section>`;
}

/* Jadual oncall akan datang (bermula tarikh dipaparkan) */
function unitOncallCardHTML(ds) {
  if (!oncallOn()) return "";
  if (!S.oncall) return `<section class="card"><div class="card-h"><h2>Jadual oncall</h2></div>
    <div class="card-b"><p class="muted">Tab ${esc(CONFIG.ONCALL.TAB)} tak dapat dibaca.</p></div></section>`;
  const up = oncallFrom(ds, 6);
  return `<section class="card"><div class="card-h"><h2>Jadual oncall</h2><a class="card-link" href="#/kalendar">Kalendar</a></div>
    ${oncallListHTML(up, { empty: S.oncall.list.length ? "Tiada oncall selepas tarikh ini." : "Nama petugas oncall belum diisi dalam tab " + esc(CONFIG.ONCALL.TAB) + "." })}</section>`;
}

/* Jadual minggu untuk Ketua Unit: aktiviti, bilangan bercuti, tugasan khas */
function unitWeekHTML(ds) {
  const days = weekDays(ds), t = todayStr(), n = activeCount();
  const rows = days.map(d => {
    const dd = parseYmd(d), hs = holsOn(d), es = eventsOn(d).filter(visible), lv = cutiOnDay(d), kh = khasOnDay(d), al = cutiAlert(d);
    const act = hs.length ? `<span class="txt-red">${esc(hs.map(h => h.nama).join(", "))}</span>`
      : es.length || cmehtaOnDay(d).length ? es.map(e => `<span class="uw-ev" style="--cc:${cv(e.cat)}">${esc(e.aktiviti)}</span>`).join("") + cmehtaOnDay(d).map(x => `<span class="uw-ev" style="--cc:var(--c-cmehta)">CME HTA · ${x.peserta.length} staf</span>`).join("") : `<span class="muted">—</span>`;
    return `<tr class="${d === ds ? "is-sel" : ""}${d === t ? " is-today" : ""}${d < t ? " is-past" : ""}" data-act="unit-go" data-d="${d}" tabindex="0">
      <th scope="row"><b>${dd.getDate()}</b> ${HARI3[dd.getDay()]}</th>
      <td><div class="uw-act">${act}</div></td>
      ${S.cuti ? `<td class="num${al ? " is-alert" : ""}">${hs.length ? "—" : lv.length}${al ? ` <span class="uw-pct">${al.pct}%</span>` : ""}</td>` : ""}
      ${S.khas ? `<td class="num">${kh.length || "—"}</td>` : ""}
      ${S.timeoff ? `<td class="num">${timeoffOnDay(d).length || "—"}</td>` : ""}
    </tr>`;
  }).join("");
  return `<section class="card"><div class="card-h"><h2>Minggu ini di unit</h2><span class="card-c">${weekTitle(days)}</span></div>
    <div class="tbl-wrap"><table class="uw">
      <thead><tr><th scope="col">Hari</th><th scope="col">Aktiviti</th>${S.cuti ? `<th scope="col" class="num">Bercuti${n ? ` <span class="muted">/ ${n}</span>` : ""}</th>` : ""}${S.khas ? `<th scope="col" class="num">Tugasan khas</th>` : ""}${S.timeoff ? `<th scope="col" class="num">Time off</th>` : ""}</tr></thead>
      <tbody>${rows}</tbody></table></div></section>`;
}
