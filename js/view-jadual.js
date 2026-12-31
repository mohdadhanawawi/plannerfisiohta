/* =====================================================================
   JADUAL: Carta Penggunaan Masa setiap staf (dijana daripada sheet roster)
   #/jadual            -> staf sendiri (atau staf pertama)
   #/jadual?staf=<key> -> staf tertentu
   ===================================================================== */
const JD = { key: null, all: false };

function renderJadual(el) {
  const head = sub => `<div class="page-head"><div class="ph-main"><p class="ph-eyebrow">Jadual rutin</p>
    <h1 class="ph-title">Carta penggunaan masa</h1>${sub ? `<p class="ph-sub">${sub}</p>` : ""}</div>`;
  if (!rosterOn()) {
    el.innerHTML = head() + `</div><div class="card"><div class="card-b"><p class="muted">Jadual roster belum dihubungkan. Isi <code>CONFIG.ROSTER.SHEET_ID</code> dalam <b>js/config.js</b>.</p></div></div>`;
    return;
  }
  if (!S.ready) { el.innerHTML = head() + `</div>` + loadingHTML(); return; }
  if (!S.roster) {
    el.innerHTML = head() + `</div><div class="card"><div class="card-b"><p class="muted">${S.rosterErr ? "Sheet roster tak dapat dibaca buat masa ini. Cuba muat semula sebentar lagi." : "Tiada rekod dalam sheet roster."}</p></div></div>`;
    return;
  }
  const list = rosterStaff();
  if (!list.length) { el.innerHTML = head() + `</div><div class="card"><div class="card-b"><p class="muted">Tiada rekod dalam sheet roster.</p></div></div>`; return; }

  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  if (q.get("staf")) JD.key = q.get("staf");
  let p = list.find(x => x.key === JD.key) || (S.me && list.find(x => x.key === S.me.key)) || list[0];
  JD.key = p.key;

  const groups = {};
  list.forEach(x => (groups[x.kawasan || "LAIN-LAIN"] = groups[x.kawasan || "LAIN-LAIN"] || []).push(x));
  const sesi = (p.rows[0] && p.rows[0].sesi) || "";

  el.innerHTML = head(`Dijana daripada jadual roster${sesi ? ` Sesi ${esc(sesi)}` : ""}. ${list.length} staf.`) + `
    <div class="ph-actions jd-actions">
      <label class="jd-pick"><span class="sr-only">Pilih staf</span>
        <select id="jdSel" class="inp">${Object.keys(groups).map(g => `<optgroup label="${esc(g)}">${groups[g].map(x =>
          `<option value="${esc(x.key)}"${x.key === p.key ? " selected" : ""}>${esc(x.ringkas)}${S.me && x.key === S.me.key ? " (saya)" : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <button type="button" class="btn" data-act="jd-print">${ICO.print || ""}Cetak</button>
      <button type="button" class="btn btn-ghost" data-act="jd-print-all">Cetak semua (${list.length})</button>
    </div></div>
    <p class="jd-hint muted small">Leret ke kanan untuk melihat carta penuh.</p>
    <div class="jd-scroll" id="jdOne">${cartaHTML(p)}</div>
    <div class="jd-all" id="jdAll" hidden></div>`;
  $("#jdSel").addEventListener("change", e => { JD.key = e.target.value; history.replaceState(null, "", "#/jadual?staf=" + encodeURIComponent(JD.key)); render(); });
}

function printJadual(all) {
  const box = $("#jdAll");
  if (all && box) { box.innerHTML = rosterStaff().map(cartaHTML).join(""); box.hidden = false; document.documentElement.classList.add("jd-print-all"); }
  const done = () => { document.documentElement.classList.remove("jd-print-all"); if (box) { box.hidden = true; box.innerHTML = ""; } window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}

/* Warna ikut jenis aktiviti (lembut, kekal jelas bila dicetak) */
function jdTone(a) {
  const s = (a || "").toUpperCase();
  if (/MESYUARAT|CME/.test(s)) return "t-mesy";
  if (/PENGURUSAN|BUKAN KLINIKAL|PENTADBIRAN/.test(s)) return "t-urus";
  if (/PEMANTAUAN/.test(s)) return "t-pantau";
  if (/DOKUMENTASI|LOGING|SMRP/.test(s)) return "t-dok";
  if (/HIDRO/.test(s)) return "t-hidro";
  if (/PENYELENGGARAAN|PEMBERSIHAN|LINEN|STOR/.test(s)) return "t-selia";
  if (/KLINIK|CLINIC|KELAS/.test(s)) return "t-klinik";
  return "t-rawat";
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => a / gcd(a, b) * b;

/* Susun aktiviti satu hari: kelompok bertindih dibahagi lorong menegak */
function layoutDay(rows) {
  const items = rows.slice().sort((a, b) => a.from - b.from || a.to - b.to);
  const clusters = [];
  items.forEach(it => {
    const c = clusters[clusters.length - 1];
    if (c && it.from < c.end) { c.items.push(it); c.end = Math.max(c.end, it.to); }
    else clusters.push({ items: [it], end: it.to });
  });
  clusters.forEach(c => {
    const lanes = [];
    c.items.forEach(it => {
      let i = lanes.findIndex(e => e <= it.from);
      if (i < 0) { i = lanes.length; lanes.push(0); }
      lanes[i] = it.to; it.lane = i;
    });
    c.k = lanes.length;
    c.items.forEach(it => { it.k = c.k; });
  });
  const L = clusters.reduce((m, c) => lcm(m, c.k), 1);
  return { items, L };
}

/* Waktu rehat / minum: CONFIG.ROSTER.REHAT = [label, mula, tamat, [hari 1-7]?] */
function rosterBreaks() {
  return ((CONFIG.ROSTER && CONFIG.ROSTER.REHAT) || []).map(b => ({ label: b[0], from: toMin(b[1]), to: toMin(b[2]), days: Array.isArray(b[3]) && b[3].length ? b[3] : [1, 2, 3, 4, 5, 6, 7] }))
    .filter(b => b.from != null && b.to > b.from);
}
const breaksOn = dow => rosterBreaks().filter(b => b.days.includes(dow));
// Buang waktu rehat daripada julat aktiviti -> senarai segmen
function splitBreaks(from, to, dow) {
  let segs = [[from, to]];
  breaksOn(dow).forEach(b => { segs = segs.flatMap(([a, z]) => (b.to <= a || b.from >= z) ? [[a, z]] : [[a, b.from], [b.to, z]].filter(([x, y]) => y > x)); });
  return segs;
}

const JD_STEP = 5;   // resolusi grid (minit)
function cartaHTML(p) {
  const C = CONFIG.ROSTER, rows = p.rows, brk = rosterBreaks();
  const start = Math.min(480, ...rows.map(r => Math.floor(r.from / 30) * 30));
  const end = Math.max(1020, ...rows.map(r => Math.ceil(r.to / 30) * 30));
  const Q = (end - start) / JD_STEP, col = m => Math.round((m - start) / JD_STEP) + 2;
  const days = [[1, "Isnin"], [2, "Selasa"], [3, "Rabu"], [4, "Khamis"], [5, "Jumaat"]];
  const hasSat = rows.some(r => r.dow === 6); if (hasSat) days.push([6, "Sabtu"]);

  const notes = [];
  const noteOf = r => {
    if (!r.catatan) return "";
    let i = notes.findIndex(n => n.t === r.catatan && n.a === r.aktiviti);
    if (i < 0) { notes.push({ a: r.aktiviti, t: r.catatan }); i = notes.length - 1; }
    return "*".repeat(i + 1);
  };

  let rowLine = 2, cells = "", tpl = ["auto"];
  const dayRows = {};
  days.forEach(([dow, nm]) => {
    const { items, L } = layoutDay(rows.filter(r => r.dow === dow));
    const r0 = rowLine, h = Math.max(22, Math.round(88 / L));
    for (let i = 0; i < L; i++) tpl.push(`minmax(${h}px, auto)`);
    cells += `<div class="jd-day" style="grid-row:${r0} / span ${L}">${esc(nm.toUpperCase())}</div>`;
    cells += `<div class="jd-bg" style="grid-row:${r0} / span ${L};grid-column:2 / span ${Q}"></div>`;
    items.forEach(it => {
      const span = L / it.k, rr = r0 + it.lane * span;
      // pecah di sekitar waktu rehat / minum
      const segs = splitBreaks(it.from, it.to, dow);
      const star = noteOf(it);
      const freq = /setiap/i.test(it.kekerapan) ? "" : it.kekerapan;
      const lok = it.lokasi && !/^klinik$/i.test(it.lokasi) && !new RegExp(it.lokasi.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(it.aktiviti) ? it.lokasi : "";
      segs.forEach(([a, z]) => {
        const w = (z - a) / JD_STEP, mins = z - a;
        cells += `<div class="jd-b ${jdTone(it.aktiviti)}${mins <= 30 ? " is-narrow" : ""}" style="grid-column:${col(a)} / span ${w};grid-row:${rr} / span ${span}" title="${esc(`${hm12(a)}–${hm12(z)} · ${it.aktiviti}${lok ? " · " + lok : ""}${freq ? " · " + freq : ""}`)}">
          <b>${esc(it.aktiviti)}${star}</b>${lok && mins > 60 ? `<small>${esc(lok)}</small>` : ""}${freq ? `<small class="jd-f">(${esc(freq)})</small>` : ""}</div>`;
      });
    });
    dayRows[dow] = [r0, r0 + L];
    rowLine += L;
  });
  // jalur rehat: digabung untuk hari berturutan yang sama waktunya
  brk.forEach(b => {
    if (b.from < start || b.to > end) return;
    const w = (b.to - b.from) / JD_STEP, runs = [];
    days.forEach(([dow]) => {
      if (!b.days.includes(dow)) return;
      const last = runs[runs.length - 1];
      if (last && last.end === dayRows[dow][0]) last.end = dayRows[dow][1]; else runs.push({ start: dayRows[dow][0], end: dayRows[dow][1] });
    });
    runs.forEach(r => {
      cells += `<div class="jd-brk${b.to - b.from <= 30 ? " is-tea" : ""}" style="grid-column:${col(b.from)} / span ${w};grid-row:${r.start} / ${r.end}" title="${esc(`${b.label} ${hm12(b.from)}–${hm12(b.to)}`)}"><span>${esc(b.label)}</span>${b.to - b.from > 30 ? `<small>${hm12(b.from)} – ${hm12(b.to)}</small>` : ""}</div>`;
    });
  });
  // kepala masa: setiap 30 minit
  let hdr = `<div class="jd-h0">Jam</div>`;
  for (let m = start; m < end; m += 30) {
    hdr += `<div class="jd-h${m % 60 ? " is-half" : ""}" style="grid-column:${col(m)} / span ${30 / JD_STEP}">${hm12(m)}${m + 30 >= end ? `<i>${hm12(end)}</i>` : ""}</div>`;
  }

  const r = rows[0], mula = r.mula ? parseYmd(r.mula) : null, tamat = r.tamat ? parseYmd(r.tamat) : null;
  const nBln = mula && tamat ? (tamat.getFullYear() - mula.getFullYear()) * 12 + tamat.getMonth() - mula.getMonth() + 1 : 0;
  const tempoh = mula && tamat ? `${nBln} BULAN (${BULAN[mula.getMonth()].toUpperCase()}${mula.getFullYear() !== tamat.getFullYear() ? " " + mula.getFullYear() : ""} - ${BULAN[tamat.getMonth()].toUpperCase()} ${tamat.getFullYear()})` : "—";
  const minF = Math.min(...rows.map(x => x.from)), maxT = Math.max(...rows.map(x => x.to));
  const waktu = `${hm12(minF)} ${minF < 720 ? "PAGI" : "PETANG"} - ${hm12(maxT)} ${maxT < 720 ? "PAGI" : "PETANG"}`;
  const pny = penyeliaOf(p);
  const meta = (k, v) => `<div class="jd-m"><span>${k}</span><b>${esc(v || "—")}</b></div>`;

  return `<section class="carta">
    <h2 class="jd-title">${esc(C.TAJUK || "CARTA PENGGUNAAN MASA KAKITANGAN UNIT FISIOTERAPI, HOSPITAL TUNKU AZIZAH")}</h2>
    <div class="jd-meta">
      ${meta("Nama", (p.penuh || p.ringkas).toUpperCase())}
      ${meta("Kawasan", p.kawasan)}
      ${meta("Jawatan", (p.jawatan || "").toUpperCase())}
      ${meta("Penyelia", pny.toUpperCase())}
      ${meta("Tempoh", tempoh + (r.sesi ? ` · SESI ${r.sesi}` : ""))}
      ${meta("Waktu", waktu)}
    </div>
    <div class="jd-grid" style="grid-template-columns:minmax(78px,.9fr) repeat(${Q}, minmax(3px,1fr));grid-template-rows:${tpl.join(" ")}">
      ${hdr}${cells}
    </div>
    ${despNote(p, r)}
    ${notes.length || rows.some(x => !/setiap/i.test(x.kekerapan)) ? `<div class="jd-notes">
      ${notes.map((n, i) => `<p>${"*".repeat(i + 1)} ${esc(n.a)}: ${esc(n.t)}</p>`).join("")}
      ${rows.some(x => !/setiap/i.test(x.kekerapan)) ? `<p>Aktiviti bertanda (Minggu …) atau (1 kali sebulan) dijalankan mengikut kekerapan tersebut sahaja.</p>` : ""}
    </div>` : ""}
  </section>`;
}

/* Nota despatch PPK dalam carta: minggu bertugas dalam tempoh sesi */
function despNote(p, r) {
  const l = ((S.despBy && S.despBy[p.key]) || []).filter(x => (!r.tamat || x.mula <= r.tamat) && (!r.mula || x.tamat >= r.mula));
  if (!l.length) return "";
  return `<div class="jd-desp"><b>${esc(l[0].aktiviti)}</b> · sepanjang hari (8.00 pagi – 5.00 petang) pada minggu bertugas, di samping tugasan hakiki di atas:
    <span>${l.map(x => esc(`${fmtShort(x.mula)} – ${fmtShort(x.tamat)}`)).join(" · ")}</span></div>`;
}

/* ---------- Kad "Jadual rutin" untuk Hari Ini ---------- */
function myRosterHTML(ds) {
  if (!rosterOn() || !S.me || !S.roster) return "";
  const own = (S.rosterBy[S.me.key] || []).concat((S.despBy && S.despBy[S.me.key]) || []);
  const gi = gantianOn() ? myGantiItems(ds) : [];
  if (!own.length && !gi.length) return "";
  const d = parseYmd(ds), wk = d.getDay() === 0 || d.getDay() === 6;
  const link = `<a class="card-link" href="#/jadual?staf=${encodeURIComponent(S.me.key)}">Carta penuh</a>`;
  let body;
  if (wk) body = `<p class="muted">Tiada jadual rutin pada hujung minggu.</p>`;
  else if (holsOn(ds).length) body = `<p class="muted">Cuti umum. Tiada jadual rutin.</p>`;
  else if (myCuti(ds) && !(myCuti(ds).half && myCuti(ds).half !== "separuh")) body = `<p class="muted">Anda ${myCuti(ds).kind === "kursus" ? "berkursus / bertugas luar" : "bercuti"} pada hari ini.</p>${myCoverHTML(ds)}`;
  else {
    const dw = d.getDay() || 7, lv = myCuti(ds);
    const list = myRosterOn(ds).filter(x => !lv || (lv.half === "pagi" ? x.from >= 780 : x.from < 780))
      .map(x => { const sg = splitBreaks(x.from, x.to, dw); return sg.length ? { ...x, from: sg[0][0], to: sg[sg.length - 1][1] } : x; })
      .concat(gi).sort((a, b) => a.from - b.from || (a.ganti ? 1 : 0) - (b.ganti ? 1 : 0));
    body = list.length ? `<ul class="rt-list">${list.map(x => `<li class="${jdTone(x.aktiviti)}${x.ganti ? " is-ganti" : ""}">
        <span class="rt-t">${esc(slotOf(x))}<small>${hm12(x.from)}–${hm12(x.to)}</small></span>
        <span class="rt-a"><b>${x.ganti ? `<span class="gn-badge">Gantian</span> ` : ""}${esc(x.aktiviti)}</b>${x.ganti
          ? `<small>${esc([`Menggantikan ${x.untuk}`, x.lokasi].filter(Boolean).join(" · "))}</small>${x.catatan ? `<small class="gp-note">Catatan: ${esc(x.catatan)}</small>` : ""}`
          : x.lokasi || x.pasti === null ? `<small>${esc([x.lokasi, x.pasti === null ? x.kekerapan : ""].filter(Boolean).join(" · "))}</small>` : ""}</span></li>`).join("")}</ul>${lv || (typeof myTimeoffOn === "function" && myTimeoffOn(ds).length) ? myCoverHTML(ds) : ""}`
      : own.length ? rosterOutside(own, ds) : `<p class="muted">Tiada jadual rutin pada hari ini.</p>`;
  }
  return `<section class="card"><div class="card-h"><h2>Jadual rutin</h2>${link}</div><div class="card-b">${body}</div></section>`;
}

/* Mesej bila tarikh di luar tempoh sesi roster */
function rosterOutside(rows, ds) {
  const mula = rows.map(x => x.mula).filter(Boolean).sort()[0], tamat = rows.map(x => x.tamat).filter(Boolean).sort().pop();
  const sesi = rows[0].sesi ? `Sesi ${esc(rows[0].sesi)} ` : "";
  if (mula && ds < mula) return `<p class="muted">Jadual rutin ${sesi}bermula ${esc(fmtLong(mula))}.</p>`;
  if (tamat && ds > tamat) return `<p class="muted">Jadual rutin ${sesi}tamat pada ${esc(fmtLong(tamat))}. Jadual sesi baharu belum dimasukkan.</p>`;
  return `<p class="muted">Tiada jadual rutin pada hari ini.</p>`;
}

/* ---------- Kad "Jadual rutin ikut kawasan" untuk Unit ---------- */
function unitRosterHTML(ds) {
  if (!rosterOn() || !S.roster) return "";
  const d = parseYmd(ds);
  if (d.getDay() === 0 || d.getDay() === 6 || holsOn(ds).length) return "";
  const groups = {};
  rosterStaff().forEach(p => {
    const lv = cutiOnDay(ds).find(x => x.key === p.key) || null;
    const list = rosterOnDay(p.key, ds);
    if (!list.length && !lv) return;
    (groups[p.kawasan] = groups[p.kawasan] || []).push({ p, lv, am: list.filter(x => x.from < 780), pm: list.filter(x => x.from >= 780) });
  });
  const ks = Object.keys(groups);
  if (!ks.length) return "";
  const act = l => l.length ? l.map(x => esc(x.aktiviti) + (x.allDay ? ` <small>(sepanjang hari)</small>` : x.pasti === null ? ` <small>(${esc(x.kekerapan)})</small>` : "")).join("<br>") : `<span class="muted">—</span>`;
  return `<section class="card"><div class="card-h"><h2>Jadual rutin ikut kawasan</h2><a class="card-link" href="#/jadual">Carta</a></div>
    <div class="rt-areas">${ks.map(k => `<div class="rt-area"><h3>${esc(k)}</h3>
      <table class="rt-tbl"><thead><tr><th>Staf</th><th>Pagi</th><th>Petang</th></tr></thead><tbody>
      ${groups[k].map(g => `<tr${g.lv ? ` class="is-off"` : ""}><th><a href="#/jadual?staf=${encodeURIComponent(g.p.key)}">${esc(g.p.ringkas)}</a>${g.lv && gantianOn() ? `<br><span class="lv-tag">${g.lv.kind === "kursus" ? "Tugas luar" : "Bercuti"}${g.lv.half && g.lv.half !== "separuh" ? ` (${esc(g.lv.half)})` : ""}</span>` : ""}</th>
        ${g.lv && gantianOn() ? `<td>${g.lv.half === "petang" ? act(g.am) : unitCoverCell(ds, g.p.key, g.am)}</td><td>${g.lv.half === "pagi" ? act(g.pm) : unitCoverCell(ds, g.p.key, g.pm)}</td>`
          : g.lv ? `<td colspan="2"><span class="lv-tag">${g.lv.kind === "kursus" ? "Berkursus / tugas luar" : "Bercuti"}</span></td>`
          : `<td>${act(g.am)}${gantianOn() ? unitToCover(ds, g.p.key, true) + unitGantiExtra(ds, g.p.key, true) : ""}</td><td>${act(g.pm)}${gantianOn() ? unitToCover(ds, g.p.key, false) + unitGantiExtra(ds, g.p.key, false) : ""}</td>`}</tr>`).join("")}
      </tbody></table></div>`).join("")}</div></section>`;
}
