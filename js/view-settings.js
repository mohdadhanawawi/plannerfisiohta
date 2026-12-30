/* Paparan Tetapan */

function meSettingsHTML() {
  let body;
  if (!S.ready) body = `<p class="muted">Memuatkan…</p>`;
  else if (!S.staf) body = `<p class="muted">Senarai staf belum tersedia. Tab <b>${esc(CONFIG.TAKWIM.TAB_STAF)}</b> perlu ditambah dalam Google Sheet takwim.</p>`;
  else if (!S.me) {
    const lost = store.get("staf");
    body = `${lost ? `<p class="txt-amber small">Nama yang dipilih sebelum ini tiada lagi dalam senarai staf.</p>` : ""}
      <p class="muted">Belum dipilih.</p>
      <div class="btn-row"><button type="button" class="btn btn-primary" data-act="pick-open">Pilih nama</button></div>`;
  } else {
    body = `<div class="me-row"><span class="pk-av" aria-hidden="true">${esc(initials(S.me.ringkas))}</span>
      <div><div class="me-n">${esc(S.me.ringkas)}</div>${S.me.jawatan ? `<div class="muted small">${esc(S.me.jawatan)}</div>` : ""}</div></div>
      <div class="btn-row"><button type="button" class="btn" data-act="pick-open">Tukar nama</button>
      <button type="button" class="btn btn-ghost" data-act="pick-clear">Buang pilihan</button></div>`;
  }
  return `<section class="card"><div class="card-h"><h2>Nama saya</h2></div><div class="card-b">${body}</div></section>`;
}

function renderSettings(el) {
  const last = S.last ? new Date(S.last) : null;
  const when = last ? `${last.toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" })}, ${last.toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit" })}` : "—";
  const mod = (name, on, note) => `<li><span>${name}</span><span class="status ${on ? "is-on" : ""}">${on ? "Bersambung" : "Belum dihubungkan"}</span>${note ? `<small>${note}</small>` : ""}</li>`;
  const cats = (S.cats.length ? S.cats : CAT_ORDER).concat(S.khas && S.khas.length ? ["khas"] : [], S.oncall && S.oncall.list.length ? ["oncall"] : [], S.timeoff && S.timeoff.length ? ["timeoff"] : [], S.cmehta && S.cmehta.list.length ? ["cmehta"] : []);

  el.innerHTML = `
  <div class="page-head"><div class="ph-main"><h1 class="ph-title">Tetapan</h1><p class="ph-sub">Tetapan disimpan dalam peranti ini sahaja.</p></div></div>
  <div class="settings">
    <div class="set-col">
    ${meSettingsHTML()}
    <section class="card">
      <div class="card-h"><h2>Paparan kalendar lalai</h2></div>
      <div class="card-b">
        <div class="seg" role="group" aria-label="Paparan kalendar lalai">
          <button type="button" data-act="cal-view" data-v="cal" aria-pressed="${S.calView === "cal"}">Kalendar</button>
          <button type="button" data-act="cal-view" data-v="list" aria-pressed="${S.calView === "list"}">Senarai</button>
        </div>
      </div>
    </section>

    </div>
    ${isAdmin() ? `<section class="card">
      <div class="card-h"><h2>Kategori dipaparkan</h2><span class="card-c">Admin · semua staf</span></div>
      <div class="card-b">
        <p class="muted small">Kategori yang dimatikan disembunyikan dalam kalendar dan senarai untuk <b>semua staf</b>. Perubahan disimpan dalam tab ${esc(CONFIG.TETAPAN.TAB)} dan sampai ke peranti staf dalam masa kira-kira 3 minit.</p>
        <ul class="toggles">${cats.map(k => {
          const on = !S.off.has(k);
          return `<li><label class="tg" style="--cc:${cv(k)}"><span class="sw" style="background:${cv(k)}"></span><span class="tg-l">${esc(catLabel(k))}</span>
            <input type="checkbox" data-act="toggle-cat" data-c="${k}" ${on ? "checked" : ""}><span class="tg-ui" aria-hidden="true"></span></label></li>`;
        }).join("")}</ul>
      </div>
    </section>` : ""}

    <section class="card">
      <div class="card-h"><h2>Sumber data</h2></div>
      <div class="card-b">
        <dl class="kv">
          <div><dt>Status</dt><dd>${S.ready ? (S.online ? `<span class="status is-on">Disegerakkan</span>` : `<span class="status is-warn">Luar talian (data simpanan)</span>`) : "Memuatkan…"}</dd></div>
          <div><dt>Dikemas kini</dt><dd>${when}</dd></div>
          <div><dt>Auto-refresh</dt><dd>Setiap ${CONFIG.REFRESH_MIN} minit</dd></div>
          ${S.demo ? `<div><dt>Mod</dt><dd><span class="status is-warn">Demo (data contoh)</span></dd></div>` : ""}
        </dl>
        <ul class="modlist">
          ${mod("Takwim, CME & cuti umum", !!CONFIG.TAKWIM.SHEET_ID)}
          ${mod("Senarai staf", !!S.staf, S.staf ? `${S.staf.filter(s => s.aktif).length} staf aktif` : `Tab "${esc(CONFIG.TAKWIM.TAB_STAF)}" tiada dalam Google Sheet takwim`)}
          ${mod("Cuti staf", !!S.cuti && !S.cutiErr, !cutiOn() ? "" : S.cutiErr ? "Sambungan gagal — paparan guna data terakhir" : S.cuti ? `${S.cuti.length} rekod` : "")}
          ${mod("Tugasan khas", !!S.khas, S.khas ? `${S.khas.length} rekod${khasApiOn() ? "" : " · panel admin belum disediakan"}` : `Tab "${esc(CONFIG.TUGASAN_KHAS.TAB)}" belum wujud`)}
          ${mod("CME HTA", !!S.cmehta, !cmehtaOn() ? "" : S.cmehta ? (S.cmehta.list.length ? `${S.cmehta.list.length} sesi, ${S.cmehta.list.reduce((n, s) => n + s.names.length, 0)} penyertaan` : "Nama peserta belum diisi") : `Tab "${esc(CONFIG.CME_HTA.TAB)}" tiada atau header tidak sepadan`)}
          ${latihanOn() ? mod("Rekod latihan", !!S.latihan, S.latihan ? `${S.latihan.length} rekod` : `Tab "${esc(CONFIG.LATIHAN.TAB)}" akan dicipta bila rekod pertama dihantar`) : ""}
          ${keselOn() ? mod("Tugasan keselamatan", !!S.kesel, S.kesel ? `${new Set(S.kesel.map(x => x.date)).size} hari, ${S.kesel.length} petugas` : `Tab "${esc(CONFIG.KESELAMATAN.TAB)}" tiada atau susun atur tidak sepadan`) : ""}
          ${mod("Jadual oncall", !!S.oncall, !oncallOn() ? "" : S.oncall ? (S.oncall.list.length ? `${S.oncall.list.length} daripada ${S.oncall.slots} tarikh diisi` : `${S.oncall.slots} tarikh, nama petugas belum diisi`) : `Tab "${esc(CONFIG.ONCALL.TAB)}" tiada atau header tidak sepadan`)}
          ${mod("Rekod time off", !!S.timeoff && !S.toErr, !timeoffOn() ? "" : S.toErr ? "Sambungan gagal — paparan guna data terakhir" : S.timeoff ? `${S.timeoff.length} rekod` : "")}
          ${gantianOn() ? mod("Tugasan gantian", !!S.gantian, S.gantian ? `${S.gantian.length} rekod` : `Tab "${esc(CONFIG.GANTIAN.TAB)}" akan dicipta automatik selepas gantian pertama disimpan`) : ""}
          ${mod("Jadual kawasan klinikal (roster)", !!S.roster && !S.rosterErr, !rosterOn() ? "" : S.rosterErr ? "Sambungan gagal — paparan guna data terakhir" : S.roster ? `${S.roster.length} rekod, ${rosterStaff().length} staf${S.roster[0] && S.roster[0].sesi ? ` · Sesi ${esc(S.roster[0].sesi)}` : ""}${S.despatch ? ` · despatch ${S.despatch.length} minggu` : ""}` : "")}
        </ul>
        <div class="btn-row">
          <button type="button" class="btn" data-act="refresh">${ICO.refresh}Muat semula data</button>
          <a class="btn" href="https://docs.google.com/spreadsheets/d/${CONFIG.TAKWIM.SHEET_ID}/edit" target="_blank" rel="noopener">${ICO.ext}Buka Google Sheet</a>
          <button type="button" class="btn btn-ghost" data-act="clear-cache">Kosongkan data simpanan</button>
        </div>
        <p class="adm-link"><a href="#/admin">Panel admin (tugasan khas${gantianOn() ? " &amp; gantian" : ""})</a></p>
      </div>
    </section>
  </div>`;
}
