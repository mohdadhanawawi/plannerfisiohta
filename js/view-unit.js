/* Paparan Unit (siapa bertugas / bercuti). Modul data disambung dalam fasa 3–5. */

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
    ${al ? `<div class="card-b">${alertHTML(al)}</div>` : ""}
    ${leaveListHTML(lv, { pad: true, empty: nonWork ? "Hari tidak bekerja." : "Tiada staf bercuti hari ini." })}
    ${S.cutiErr ? `<div class="card-f txt-amber">Sambungan gagal: data cuti mungkin tidak terkini.</div>` : ""}
  </section>`;
}

function renderUnit(el) {
  if (!S.ready) { el.innerHTML = loadingHTML(); return; }
  const t = todayStr();
  el.innerHTML = `
  <div class="page-head">
    <div class="ph-main">
      <p class="ph-eyebrow is-now">Hari ini di unit</p>
      <h1 class="ph-title">${fmtDay(t)} <span>${yOf(t)}</span></h1>
    </div>
  </div>
  <div class="cols">
    <div class="col-main">
      <section class="card">
        <div class="card-h"><h2>Bertugas mengikut kawasan</h2></div>
        <div class="area-grid">
          ${CONFIG.KAWASAN.map(k => `<div class="area"><h3>${esc(k)}</h3><p class="muted">—</p></div>`).join("")}
        </div>
        <div class="card-f muted">Jadual kawasan klinikal belum dihubungkan.</div>
      </section>
      ${(() => {
        if (!S.khas) return "";
        const kh = khasOnDay(t);
        return `<section class="card"><div class="card-h"><h2>Tugasan khas hari ini</h2><span class="card-c">${kh.length || ""}</span></div>
          <div class="card-b">${kh.length ? `<div class="list">${kh.map(k => khasItemHTML(k, { noDate: true, all: true })).join("")}</div>` : `<p class="muted">Tiada tugasan khas hari ini.</p>`}</div></section>`;
      })()}
    </div>
    <aside class="col-side">
      ${unitLeaveCardHTML(t)}
    </aside>
  </div>`;
}
