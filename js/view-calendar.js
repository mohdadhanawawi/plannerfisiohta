/* Paparan Kalendar (grid bulanan + senarai) */

function renderCalendar(el) {
  if (!S.ready) { el.innerHTML = loadingHTML("Memuatkan takwim…"); return; }
  const all = eventsInMonth(S.year, S.month);
  const ev = all.filter(visible);
  const hl = holsInMonth(S.year, S.month);
  const t = today();
  const thisYear = t.getFullYear() === S.year;
  const sum = `${ev.length} aktiviti${hl.length ? ` · ${hl.length} cuti umum` : ""}${S.off.size ? ` · ${S.off.size} kategori disembunyikan` : ""}`;

  el.innerHTML = `
  <section class="cal-top">
    <div class="page-head">
      <div class="ph-main">
        <h1 class="ph-title">${BULAN[S.month]} <span>${S.year}</span></h1>
        <p class="ph-sub">${sum}</p>
      </div>
      <div class="ph-actions">
        <div class="btn-group">
          <button type="button" class="btn btn-icon" data-act="month-prev" aria-label="Bulan sebelum" ${S.month === 0 ? "disabled" : ""}>${ICO.left}</button>
          <button type="button" class="btn" data-act="month-now" ${thisYear && t.getMonth() !== S.month ? "" : "disabled"}>Bulan ini</button>
          <button type="button" class="btn btn-icon" data-act="month-next" aria-label="Bulan seterusnya" ${S.month === 11 ? "disabled" : ""}>${ICO.right}</button>
        </div>
        <div class="seg" role="group" aria-label="Jenis paparan">
          <button type="button" data-act="cal-view" data-v="cal" aria-pressed="${S.calView === "cal"}">Kalendar</button>
          <button type="button" data-act="cal-view" data-v="list" aria-pressed="${S.calView === "list"}">Senarai</button>
        </div>
        <button type="button" class="btn btn-icon only-lg" data-act="print" title="Cetak paparan bulan ini" aria-label="Cetak">${ICO.print}</button>
      </div>
    </div>
    <div class="mstrip" role="group" aria-label="Pilih bulan">${monthStripHTML()}</div>
    <div class="filters" role="group" aria-label="Penapis kategori">${filtersHTML()}</div>
  </section>
  <div class="print-head"><b>Takwim Unit Fisioterapi, Hospital Tunku Azizah</b><span>${BULAN[S.month]} ${S.year}</span></div>
  <div class="cal-layout">
    <div class="cal-main">${S.calView === "cal" ? gridHTML(ev, hl) : listViewHTML(ev, hl, all.length)}</div>
    <aside class="cal-side only-lg">${sideHTML(ev)}</aside>
  </div>`;

  requestAnimationFrame(fitCal);
  // pusatkan bulan terpilih dalam jalur (tanpa skrol halaman)
  const strip = $(".mstrip", el), on = $(".mstrip .is-on", el);
  if (strip && on && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
}

/* PC: muatkan grid kalendar dalam satu skrin (tanpa skrol halaman).
   Tinggi baris = ruang tinggal di bawah grid hingga bawah tetingkap. Phone tak terlibat. */
function fitCal() {
  const cal = $(".cal-layout .cal"), grid = cal && $(".grid", cal);
  const side = $(".cal-side");
  if (!grid || matchMedia("(max-width: 1020px)").matches) {
    if (grid) grid.style.gridAutoRows = "";
    if (side) side.style.maxHeight = "";
    return;
  }
  const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  // getBoundingClientRect (Chrome baharu) dalam px tetingkap; innerHeight juga — tukar ke px CSS
  const vh = innerHeight / z;
  const top = (grid.getBoundingClientRect().top + scrollY) / z;
  const rows = Math.ceil(grid.children.length / 7);
  const pad = 16;                                    // ruang bawah
  const h = Math.max(56, Math.floor((vh - top - pad) / rows));
  grid.style.gridAutoRows = h + "px";
  if (side) { side.style.maxHeight = Math.max(240, vh - (side.getBoundingClientRect().top + scrollY) / z - pad) + "px"; }
}
/* PC: Hari Ini & Unit — dua lajur muat satu skrin; setiap lajur skrol sendiri bila kandungan panjang */
function fitCols() {
  const cols = $("#view > .cols") || $("#view .cols");
  const wide = !matchMedia("(max-width: 1020px)").matches;
  document.documentElement.classList.toggle("fit-cols", !!(cols && wide));
  if (!cols) return;
  const parts = [...cols.children].filter(c => c.matches(".col-main, .col-side"));
  if (!wide) { parts.forEach(c => { c.style.maxHeight = ""; }); return; }
  const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
  const vh = innerHeight / z, pad = 16;
  parts.forEach(c => { c.style.maxHeight = Math.max(260, vh - (c.getBoundingClientRect().top + scrollY) / z - pad) + "px"; });
}
let _fc; addEventListener("resize", () => { clearTimeout(_fc); _fc = setTimeout(() => { fitCal(); fitCols(); }, 80); });

function monthStripHTML() {
  const t = today();
  return BULAN.map((b, i) => {
    const n = eventsInMonth(S.year, i).filter(visible).length;
    const now = t.getFullYear() === S.year && t.getMonth() === i;
    return `<button type="button" class="ms${i === S.month ? " is-on" : ""}${now ? " is-now" : ""}" data-act="month" data-m="${i}" aria-pressed="${i === S.month}" aria-label="${b}, ${n} aktiviti">
      <span class="ms-m">${BLN3[i]}</span><span class="ms-n">${n || "–"}</span></button>`;
  }).join("");
}

/* Staf: penapis jadi petunjuk warna sahaja (tak boleh dimatikan). Admin: boleh tapis. */
function filtersHTML() {
  const h = filtersHTML0();
  if (isAdmin()) return h;
  // staf: buang kategori yang disembunyikan admin, baki jadi petunjuk warna
  return h.replace(/<button type="button" class="fchip is-off"[\s\S]*?<\/button>/g, "")
    .replace(/<button type="button" class="fchip[^"]*" data-act="toggle-cat" data-c="[^"]*" aria-pressed="[^"]*"/g, '<span class="fchip is-legend"').replace(/<\/button>/g, "</span>");
}
function filtersHTML0() {
  if (!S.cats.length) return "";
  return `<span class="f-lbl">Kategori</span>` + S.cats.map(k => {
    const on = !S.off.has(k);
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="${k}" aria-pressed="${on}" style="--cc:${cv(k)}">
      <span class="fbox" aria-hidden="true"></span>${esc(catLabel(k))}</button>`;
  }).join("") + (S.khas && S.khas.length ? (() => {
    const on = !S.off.has("khas");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="khas" aria-pressed="${on}" style="--cc:var(--brand)">
      <span class="fbox" aria-hidden="true"></span>Tugasan khas</button>`;
  })() : "") + (S.oncall && S.oncall.list.length ? (() => {
    const on = !S.off.has("oncall");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="oncall" aria-pressed="${on}" style="--cc:var(--c-oncall)">
      <span class="fbox" aria-hidden="true"></span>Oncall</button>`;
  })() : "") + (S.timeoff && S.timeoff.length ? (() => {
    const on = !S.off.has("timeoff");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="timeoff" aria-pressed="${on}" style="--cc:var(--c-timeoff)">
      <span class="fbox" aria-hidden="true"></span>Time off</button>`;
  })() : "") + (S.kesel && S.kesel.length ? (() => {
    const on = !S.off.has("kesel");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="kesel" aria-pressed="${on}" style="--cc:var(--c-kesel)">
      <span class="fbox" aria-hidden="true"></span>Keselamatan</button>`;
  })() : "") + (S.despatch && S.despatch.length ? (() => {
    const on = !S.off.has("despatch");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="despatch" aria-pressed="${on}" style="--cc:var(--c-desp)">
      <span class="fbox" aria-hidden="true"></span>Despatch</button>`;
  })() : "") + (S.cmehta && S.cmehta.list.length ? (() => {
    const on = !S.off.has("cmehta");
    return `<button type="button" class="fchip${on ? "" : " is-off"}" data-act="toggle-cat" data-c="cmehta" aria-pressed="${on}" style="--cc:var(--c-cmehta)">
      <span class="fbox" aria-hidden="true"></span>CME HTA</button>`;
  })() : "");
}

function gridHTML(ev, hl) {
  const first = new Date(S.year, S.month, 1);
  const days = new Date(S.year, S.month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // minggu bermula Isnin
  const t = todayStr();
  let cells = "";
  for (let i = 0; i < lead; i++) cells += `<div class="day is-pad" aria-hidden="true"></div>`;
  for (let d = 1; d <= days; d++) {
    const ds = ymd(new Date(S.year, S.month, d));
    const es = ev.filter(e => e.date === ds), hs = holsOn(ds), kh = calKhasOn(ds), oc = oncallShown() ? oncallOnDay(ds) : [];
    const to = timeoffShown() ? [...timeoffOnDay(ds)].sort((a, b) => isMyTo(b) - isMyTo(a)) : [];
    const ch = cmehtaShown() ? [...cmehtaOnDay(ds)].sort((a, b) => isMyCh(b) - isMyCh(a)) : [];
    const lv = cutiOnDay(ds), al = lv.length ? cutiAlert(ds) : null;
    const ks = keselShown() ? myKeselOn(ds) : [];
    const dp = despOnDay(ds).filter(isMyDesp);   // grid: despatch saya sahaja   // grid: tugasan keselamatan saya sahaja (semua petugas dalam panel hari)
    const cls = ["day", al ? "is-alert" : "",
      isWeekend(ds) ? "is-we" : "", ds === t ? "is-today" : "", ds < t ? "is-past" : "",
      hs.length ? "is-hol" : "", hs.some(h => h.tentative) ? "is-tent" : "", S.sel === ds ? "is-sel" : ""
    ].filter(Boolean).join(" ");
    const lbl = `${d} ${BULAN[S.month]}${hs.length ? ", cuti umum " + hs.map(h => h.nama).join(", ") : ""}${es.length ? `, ${es.length} aktiviti` : ""}${kh.length ? `, ${kh.length} tugasan khas` : ""}${oc.length ? `, oncall ${oc.map(o => o.ringkas).join(", ")}` : ""}${to.length ? `, ${to.length} time off` : ""}${ch.length ? `, CME HTA` : ""}${lv.length ? `, ${lv.length} staf bercuti` : ""}`;
    cells += `<button type="button" class="${cls}" data-act="day" data-d="${ds}" aria-label="${esc(lbl)}">
      <span class="d-top"><span class="dn">${d}</span>${lv.length ? `<span class="lv-b${al ? " is-alert" : ""}" title="${lv.length} staf bercuti / berkursus${al ? ` (${al.pct}%)` : ""}">${ICO.person}${lv.length}</span>` : ""}</span>
      ${hs.map(h => `<span class="hol-tag" title="${esc(h.nama)}${h.tentative ? " (belum disahkan)" : ""}">${esc(h.nama)}</span>`).join("")}
      ${ch.map(s => `<span class="ev ev-ch${isMyCh(s) ? " is-mine" : ""}" title="CME HTA${s.masa ? " · " + esc(s.masa) : ""}: ${esc(chTitle(s))} — ${esc(s.peserta.map(p => p.nama).join(", "))}">CME HTA · ${s.peserta.length} staf</span>`).join("")}
      ${oc.map(o => `<span class="oc-tag${isMyOncall(o) ? " is-mine" : ""}" title="Oncall: ${esc(oncallName(o))}">${ICO.phone}${esc(o.ringkas)}</span>`).join("")}
      ${dp.map(() => `<span class="ksl-tag dsp-tag" title="Despatch PPK anda (sepanjang hari, pigeon hole)">${ICO.mail}Despatch</span>`).join("")}
      ${ks.map(x => `<span class="ksl-tag" title="Tugasan keselamatan anda: ${x.slot} · ${esc(x.kawasan)}">${ICO.shield}${x.slot === "pagi" ? "Pagi" : "Ptg"} ${esc(x.kawasan)}</span>`).join("")}
      ${to.slice(0, 2).map(t => `<span class="to-tag${isMyTo(t) ? " is-mine" : ""}" title="Time off: ${esc(t.ringkas)} ${esc(toWhen(t))}">${ICO.clock}${esc(t.ringkas)}</span>`).join("")}${to.length > 2 ? `<span class="to-tag is-more">+${to.length - 2} time off</span>` : ""}
      ${kh.map(k => `<span class="ev ev-khas${isMine(k) ? " is-mine" : ""}" data-act="open-khas" data-id="${esc(k.id)}" title="${isMine(k) ? "Tugasan anda" : "Tugasan khas"}: ${esc(k.tajuk)} (${esc((k.staf || []).map(x => x.nama).join(", "))})">${esc(k.tajuk)}</span>`).join("")}
      ${es.map((e, i) => `<span class="ev${i >= 3 ? " ev-x" : ""}" data-act="open" data-id="${e.id}" style="--cc:${cv(e.cat)};--ccbg:${cbg(e.cat)}" title="${esc(e.aktiviti)}">${esc(e.aktiviti)}</span>`).join("")}
      ${es.length > 3 ? `<span class="ev-more">+${es.length - 3} lagi</span>` : ""}
      ${mobileLabelsHTML(hs, es, kh, oc, to, ch, ks, dp)}
      <span class="dots" aria-hidden="true">${oc.map(o => `<i class="dot-oc${isMyOncall(o) ? " is-mine" : ""}"></i>`).join("")}${to.length ? `<i class="dot-to${to.some(isMyTo) ? " is-mine" : ""}"></i>` : ""}${kh.map(() => `<i class="dot-khas"></i>`).join("")}${es.map(e => `<i style="background:${cv(e.cat)}"></i>`).join("")}</span>
    </button>`;
  }
  const tail = (7 - (lead + days) % 7) % 7;
  for (let i = 0; i < tail; i++) cells += `<div class="day is-pad" aria-hidden="true"></div>`;
  const dow = ["Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu", "Ahad"]
    .map((x, i) => `<div class="${i > 4 ? "is-we" : ""}"><span class="dw-l">${x}</span><span class="dw-s">${x.slice(0, 3)}</span></div>`).join("");

  // panel bawah grid (phone sahaja)
  let panel;
  if (S.sel && yOf(S.sel) === S.year && mOf(S.sel) === S.month) {
    panel = `<div class="daypanel only-sm" id="daypanel"><h2 class="sec-t">${fmtDay(S.sel)}</h2>${dayListHTML(S.sel, ev)}</div>`;
  } else {
    panel = `<div class="daypanel only-sm"><h2 class="sec-t">Semua aktiviti bulan ini</h2>
      <div class="list">${mergedHTML(ev, hl, khasInMonth(S.year, S.month), ocInMonth(), toInMonth(), cmehtaInMonth(), kslInMonth(), dspInMonth()) || emptyHTML("Tiada aktiviti bulan ini.")}</div></div>`;
  }
  return `<div class="cal"><div class="dow">${dow}</div><div class="grid">${cells}</div></div>${panel}`;
}

/* Label ringkas dalam kotak kalendar phone (desktop guna cip penuh di atas).
   Keutamaan: cuti umum, aktiviti unit, tugasan khas, oncall, time off. Maksimum 3 baris. */
function mobileLabelsHTML(hs, es, kh, oc, to, ch = [], ks = [], dp = []) {
  const it = [
    ...hs.map(h => ({ t: h.nama, c: "m-hol" })),
    ...es.map(e => ({ t: e.aktiviti, s: `--cc:${cv(e.cat)};--ccbg:${cbg(e.cat)}` })),
    ...ch.map(s => ({ t: "CME HTA", c: "m-ch" + (isMyCh(s) ? " is-mine" : "") })),
    ...kh.map(k => ({ t: k.tajuk, c: "m-khas" + (isMine(k) ? " is-mine" : "") })),
    ...oc.map(o => ({ t: o.ringkas, c: "m-oc" + (isMyOncall(o) ? " is-mine" : "") })),
    ...(ks.length ? [{ t: "Kslmtn", c: "m-ksl is-mine" }] : []),
    ...(dp.length ? [{ t: "Despatch", c: "m-ksl m-dsp is-mine" }] : []),
    ...(to.length ? [{ t: to.length > 1 ? `${to.length} time off` : to[0].ringkas, c: "m-to" + (to.some(isMyTo) ? " is-mine" : "") }] : [])
  ];
  if (!it.length) return "";
  // ringkaskan perkataan panjang yang kerap (ruang kotak phone ~50px); tajuk penuh dalam panel hari
  const short = t => t.replace(/\bMesyuarat\b/gi, "Mesy.").replace(/\bJawatankuasa\b/gi, "JK");
  it.forEach(x => { x.t = short(x.t); });
  const show = it.length > 3 ? it.slice(0, 2) : it;
  return `<span class="mlabels" aria-hidden="true">${show.map(x => `<span class="ml ${x.c || ""}"${x.s ? ` style="${x.s}"` : ""}>${esc(x.t)}</span>`).join("")}${it.length > 3 ? `<span class="ml-more">+${it.length - 2}</span>` : ""}</span>`;
}

function dayListHTML(ds, ev) {
  const es = ev.filter(e => e.date === ds), hs = holsOn(ds);
  const kh = calKhasOn(ds);
  const body = hs.map(h => holHTML(h, { noDate: true })).join("") + es.map(e => itemHTML(e, { noDate: true })).join("");
  const khh = kh.length ? `<h3 class="sub-t">Tugasan khas <span class="muted">${kh.length}</span></h3><div class="list">${kh.map(k => khasItemHTML(k, { noDate: true, all: true })).join("")}</div>` : "";
  let lvh = "";
  if (S.cuti) {
    const lv = cutiOnDay(ds), al = cutiAlert(ds);
    lvh = `${al ? alertHTML(al) : ""}<h3 class="sub-t">Bercuti / berkursus${lv.length ? ` <span class="muted">${lv.length}</span>` : ""}</h3>
      ${leaveListHTML(lv, { empty: isWeekend(ds) || hs.length ? "Hari tidak bekerja." : "Tiada staf bercuti." })}`;
  }
  const oc = oncallShown() ? oncallOnDay(ds) : [];
  const tos = timeoffShown() ? timeoffOnDay(ds) : [];
  const toh = tos.length ? `<h3 class="sub-t">Time off <span class="muted">${tos.length}</span></h3><div class="list">${tos.map(t => toRowHTML(t, { noDate: true })).join("")}</div>` : "";
  const chs = cmehtaShown() ? cmehtaOnDay(ds) : [];
  const chh = chs.length ? `<h3 class="sub-t">CME HTA</h3><div class="list">${chs.map(s => chRowHTML(s, { noDate: true })).join("")}</div>` : "";
  const och = oc.length ? `<h3 class="sub-t">Oncall</h3><div class="list">${oc.map(o => ocRowHTML(o, { noDate: true })).join("")}</div>` : "";
  return `<div class="list">${body || `<p class="muted">Tiada aktiviti unit pada hari ini.</p>`}</div>${chh}${och}${keselDayHTML(ds)}${despDayHTML(ds)}${khh}${lvh}${toh}`;
}

function toInMonth() {
  return timeoffShown() ? S.timeoff.filter(t => yOf(t.date) === S.year && mOf(t.date) === S.month) : [];
}
function dspInMonth() {   // senarai: despatch saya, satu baris setiap minggu
  if (!despShown() || !S.me) return [];
  const m0 = ymd(new Date(S.year, S.month, 1)), m1 = ymd(new Date(S.year, S.month + 1, 0));
  return S.despatch.filter(x => isMyDesp(x) && x.tamat >= m0 && x.mula <= m1).map(x => ({ ...x, date: x.mula < m0 ? m0 : x.mula }));
}
function kslInMonth() {   // senarai: tugasan keselamatan staf sendiri sahaja
  return keselShown() && S.me ? S.kesel.filter(x => isMyKsl(x) && yOf(x.date) === S.year && mOf(x.date) === S.month && !holsOn(x.date).length) : [];
}
function ocInMonth() {
  return oncallShown() ? S.oncall.list.filter(o => yOf(o.date) === S.year && mOf(o.date) === S.month) : [];
}

function listViewHTML(ev, hl, total) {
  const kh = khasInMonth(S.year, S.month), oc = ocInMonth(), to = toInMonth(), ch = cmehtaInMonth(), ks = kslInMonth(), dp = dspInMonth();
  if (!ev.length && !hl.length && !kh.length && !oc.length && !to.length && !ch.length && !ks.length && !dp.length) {
    return total
      ? emptyHTML("Tiada aktiviti untuk kategori dipilih.", "Aktifkan semula penapis kategori di atas.")
      : emptyHTML("Tiada aktiviti dirancang.", `Takwim untuk bulan ${BULAN[S.month]} masih kosong.`);
  }
  return `<div class="list">${mergedHTML(ev, hl, kh, oc, to, ch, ks, dp)}</div>`;
}

function sideHTML(ev) {
  if (S.sel && yOf(S.sel) === S.year && mOf(S.sel) === S.month && S.calView === "cal") {
    return `<div class="card"><div class="card-h"><h2>${fmtDay(S.sel)}</h2>
      <button type="button" class="btn btn-ghost btn-sm" data-act="day-clear">Tutup</button></div>
      <div class="card-b">${dayListHTML(S.sel, ev)}</div></div>`;
  }
  return `${alertsCardHTML()}<div class="card"><div class="card-h"><h2>Akan datang</h2></div>${upcomingHTML(4)}</div>
    ${catSummaryHTML(ev)}`;
}

/* Hari yang ramai staf bercuti pada hari CME / mesyuarat (bulan dipaparkan) */
function alertsCardHTML() {
  if (!S.cuti) return "";
  const days = [...new Set(eventsInMonth(S.year, S.month).map(e => e.date))].sort()
    .map(ds => ({ ds, al: cutiAlert(ds) })).filter(x => x.al);
  if (!days.length) return "";
  return `<div class="card card-amber"><div class="card-h"><h2>${ICO.alert}Perlu perhatian</h2></div>
    <ul class="uplist">${days.map(({ ds, al }) => `<li><button type="button" class="up" data-act="day" data-d="${ds}" style="--cc:var(--amber)">
      <span class="up-date"><b>${parseYmd(ds).getDate()}</b><span>${BLN3[mOf(ds)]}</span></span>
      <span class="up-body"><span class="up-t">${esc(al.ev.map(e => e.aktiviti).join(", "))}</span>
      <span class="up-s">${al.out} staf bercuti (${al.pct}%)</span></span></button></li>`).join("")}</ul></div>`;
}

function catSummaryHTML(ev) {
  if (!ev.length) return "";
  const by = {}; ev.forEach(e => by[e.cat] = (by[e.cat] || 0) + 1);
  return `<div class="card"><div class="card-h"><h2>Ringkasan ${BULAN[S.month]}</h2></div>
    <ul class="sumlist">${CAT_ORDER.filter(k => by[k]).map(k => `<li><span class="sw" style="background:${cv(k)}"></span>${esc(catLabel(k))}<b>${by[k]}</b></li>`).join("")}</ul></div>`;
}

/* tindakan */
function setMonth(m) {
  const nm = Math.max(0, Math.min(11, m));
  if (nm === S.month) return;
  S.month = nm; S.sel = null; store.set("month", S.month);
  render();
}
function clickDay(ds) {
  if (isWide()) {
    const es = eventsOn(ds).filter(visible);
    if (es.length === 1 && !holsOn(ds).length && !cutiOnDay(ds).length && !calKhasOn(ds).length && !(oncallShown() && oncallOnDay(ds).length) && !(timeoffShown() && timeoffOnDay(ds).length) && !(cmehtaShown() && cmehtaOnDay(ds).length)) { openEvent(es[0].id); return; }
  }
  S.sel = S.sel === ds ? null : ds;
  render();
  if (S.sel && !isWide()) { const p = $("#daypanel"); p && p.scrollIntoView({ behavior: "smooth", block: "start" }); }
}
