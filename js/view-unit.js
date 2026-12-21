/* Paparan Unit (siapa bertugas / bercuti). Modul data disambung dalam fasa 3–5. */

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
        <div class="card-f muted">Jadual tugasan belum dihubungkan.</div>
      </section>
    </div>
    <aside class="col-side">
      <section class="card">
        <div class="card-h"><h2>Bercuti / berkursus</h2></div>
        <div class="card-b"><p class="muted">Rekod cuti staf belum dihubungkan.</p></div>
      </section>
    </aside>
  </div>`;
}
