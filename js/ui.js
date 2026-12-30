/* Komponen UI yang dikongsi antara paparan */

const visible = e => !S.off.has(e.cat);
const eventsOn = ds => S.events.filter(e => e.date === ds);
const holsOn = ds => S.hols.filter(h => h.date === ds);
const eventsInMonth = (y, m) => S.events.filter(e => yOf(e.date) === y && mOf(e.date) === m);
const holsInMonth = (y, m) => S.hols.filter(h => yOf(h.date) === y && mOf(h.date) === m);

function loadingHTML(msg) {
  return `<div class="state"><div class="spinner" aria-hidden="true"></div><p>${esc(msg || "Memuatkan data…")}</p></div>`;
}
function emptyHTML(title, sub) {
  return `<div class="state state-empty"><p class="state-t">${esc(title)}</p>${sub ? `<p>${sub}</p>` : ""}</div>`;
}

function itemHTML(e, opt = {}) {
  const t = todayStr();
  const past = e.date < t, isToday = e.date === t;
  const masa = niceMasa(e.masa);
  let cme = "";
  if (e.cme) {
    cme = `<span class="it-cme">
      <span class="ic-row"><span class="ic-k">Tajuk</span><span class="ic-v">${e.cme.tajuk ? esc(e.cme.tajuk) : `<span class="muted-i">Belum diisi</span>`}</span></span>
      ${e.cme.penceramah ? `<span class="ic-row"><span class="ic-k">Penceramah</span><span class="ic-v">${esc(spkName(e.cme.penceramah))}</span></span>` : ""}
    </span>`;
  }
  const d = parseYmd(e.date);
  return `<button type="button" class="item${past ? " is-past" : ""}${isToday && !opt.noDate ? " is-today" : ""}" data-act="open" data-id="${e.id}" style="--cc:${cv(e.cat)};--ccbg:${cbg(e.cat)}">
    ${opt.noDate ? "" : `<span class="it-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="it-body">
      <span class="it-meta"><span class="cat-tag">${esc(e.kategori)}</span>${masa ? `<span class="it-time">${ICO.clock}${esc(masa)}</span>` : ""}${isToday && !opt.noDate ? `<span class="today-tag">Hari ini</span>` : ""}</span>
      <span class="it-title">${esc(e.aktiviti)}</span>
      ${e.catatan ? `<span class="it-note">${esc(e.catatan)}</span>` : ""}
      ${cme}
    </span>
  </button>`;
}

function holHTML(h, opt = {}) {
  const d = parseYmd(h.date);
  return `<div class="holrow${h.tentative ? " is-tentative" : ""}">
    ${opt.noDate ? "" : `<span class="hr-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="hr-body"><span class="hr-name">${esc(h.nama)}</span><span class="hr-lbl">Cuti umum${h.tentative ? " · belum disahkan" : ""}</span></span>
  </div>`;
}

/* Baris oncall (senarai) */
function ocRowHTML(o, opt = {}) {
  const d = parseYmd(o.date);
  return `<div class="ocrow${isMyOncall(o) ? " is-mine" : ""}">
    ${opt.noDate ? "" : `<span class="hr-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="hr-body"><span class="hr-name">${ICO.phone}${esc(o.ringkas)}${isMyOncall(o) ? ` <span class="muted">(anda)</span>` : ""}</span>
    <span class="hr-lbl">Oncall${o.asalR ? ` · menggantikan ${esc(o.asalR)}` : ""}</span></span>
  </div>`;
}

function kslRowHTML(x, opt = {}) {
  const d = parseYmd(x.date);
  return `<div class="ocrow ksl-row is-mine">
    ${opt.noDate ? "" : `<span class="hr-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="hr-body"><span class="hr-name">Tugasan keselamatan · ${x.slot === "pagi" ? "Pagi" : "Petang"} ${esc(x.kawasan)}</span>
    <span class="hr-lbl">${x.slot === "pagi" ? "8.00 – 1.00" : "2.00 – 5.00"}${x.catatan ? " · " + esc(x.catatan) : ""}</span></span>
  </div>`;
}
function mergedHTML(ev, hl, kh, oc, to, ch, ks, dp) {
  const rows = [...ev.map(e => ({ d: e.date, h: itemHTML(e) })), ...hl.map(h => ({ d: h.date, h: holHTML(h), hol: 1 })),
    ...(kh || []).map(x => ({ d: x.d, h: khasItemHTML(x.k, { all: true, dateOf: x.d }) })),
    ...(oc || []).map(o => ({ d: o.date, h: ocRowHTML(o), oc: 1 })),
    ...(to || []).map(t => ({ d: t.date, h: toRowHTML(t) })),
    ...(ch || []).map(s => ({ d: s.date, h: chRowHTML(s) })),
    ...(ks || []).map(x => ({ d: x.date, h: kslRowHTML(x) })),
    ...(dp || []).map(x => ({ d: x.date, h: `<div class="ocrow dsp-row is-mine"><span class="hr-date"><b>${parseYmd(x.date).getDate()}</b><span>${HARI3[parseYmd(x.date).getDay()]}</span></span>
      <span class="hr-body"><span class="hr-name">${ICO.mail}Despatch PPK</span><span class="hr-lbl">Minggu ${esc(fmtShort(x.mula))} – ${esc(fmtShort(x.tamat))} · sepanjang hari · pigeon hole</span></span></div>` }))];
  rows.sort((a, b) => a.d.localeCompare(b.d) || (b.hol || 0) - (a.hol || 0) || (b.oc || 0) - (a.oc || 0));
  return rows.map(x => x.h).join("");
}

function upcomingHTML(n) {
  const t = todayStr();
  const up = S.events.filter(e => e.date >= t).slice(0, n);
  if (!up.length) return `<p class="muted pad">Tiada aktiviti akan datang.</p>`;
  return `<ul class="uplist">${up.map(e => {
    const d = parseYmd(e.date);
    return `<li><button type="button" class="up" data-act="open" data-id="${e.id}" style="--cc:${cv(e.cat)}">
      <span class="up-date"><b>${d.getDate()}</b><span>${BLN3[d.getMonth()]}</span></span>
      <span class="up-body"><span class="up-when">${relDay(e.date)} · ${HARI[d.getDay()]}</span><span class="up-t">${esc(e.aktiviti)}</span>
      ${(e.masa && !isTBC(e.masa)) || (e.cme && e.cme.penceramah) ? `<span class="up-s">${esc([e.masa && !isTBC(e.masa) ? e.masa : "", e.cme && e.cme.penceramah ? "Penceramah: " + spkName(e.cme.penceramah) : ""].filter(Boolean).join(" · "))}</span>` : ""}</span>
    </button></li>`;
  }).join("")}</ul>`;
}

/* ---------- Tugasan khas ---------- */
function khasItemHTML(k, opt = {}) {
  const t = todayStr(), others = (k.staf || []).filter(x => !(S.me && x.key === S.me.key));
  const d = parseYmd(opt.dateOf || k.mula);
  return `<button type="button" class="item item-khas${isMine(k) ? " is-mine" : ""}${k.tamat < t ? " is-past" : ""}" data-act="open-khas" data-id="${esc(k.id)}">
    ${opt.noDate ? "" : `<span class="it-date"><b>${d.getDate()}</b><span>${HARI3[d.getDay()]}</span></span>`}
    <span class="it-body">
      <span class="it-meta"><span class="khas-tag">${ICO.task}Tugasan khas</span>${k.masa ? `<span class="it-time">${ICO.clock}${esc(k.masa)}</span>` : ""}${k.mula !== k.tamat ? `<span class="it-time">${esc(fmtShort(k.mula))} – ${esc(fmtShort(k.tamat))}</span>` : ""}</span>
      <span class="it-title">${esc(k.tajuk)}</span>
      ${k.tempat ? `<span class="it-note it-place">${ICO.pin}${esc(k.tempat)}</span>` : ""}
      ${opt.all ? `<span class="it-note">${esc((k.staf || []).map(x => x.nama).join(", "))}</span>` : others.length && isMine(k) ? `<span class="it-note">Bersama ${esc(others.map(x => x.nama).join(", "))}</span>` : ""}
      ${k.lampiran ? `<span class="att-tag">${ICO.clip}Lampiran</span>` : ""}
    </span>
  </button>`;
}

function openKhas(id) {
  const k = (S.khas || []).find(x => x.id === id); if (!k) return;
  const row = (ic, l, v) => `<div class="sh-row">${ic}<div><div class="sh-lbl">${l}</div><div class="sh-val">${v}</div></div></div>`;
  const when = k.mula === k.tamat ? fmtLong(k.mula) : `${fmtLong(k.mula)} hingga ${fmtLong(k.tamat)}`;
  const mine = isMine(k);
  const ev = { aktiviti: k.tajuk, date: k.mula, masa: k.masa, catatan: [k.tempat ? "Tempat: " + k.tempat : "", k.catatan, k.lampiran ? "Lampiran: " + k.lampiran : ""].filter(Boolean).join("\n") };
  $("#sheet").innerHTML = `
    <div class="sh-head">
      <span class="khas-tag">${ICO.task}Tugasan khas${mine ? " · anda terlibat" : ""}</span>
      <button type="button" class="btn btn-icon btn-ghost" data-act="close" aria-label="Tutup">${ICO.close}</button>
    </div>
    <h2 class="sh-title" id="shTitle">${esc(k.tajuk)}</h2>
    ${row(ICO.cal, "Tarikh", `${when} <span class="muted">· ${relDay(k.mula)}</span>`)}
    ${k.masa ? row(ICO.clock, "Masa", esc(k.masa)) : ""}
    ${k.tempat ? row(ICO.pin, "Tempat", esc(k.tempat)) : ""}
    ${row(ICO.users, `Staf terlibat (${(k.staf || k.names).length})`, esc((k.staf || []).map(x => x.nama).join(", ") || k.names.join(", ")))}
    ${k.catatan ? row(ICO.note, "Catatan", esc(k.catatan)) : ""}
    ${k.lampiran ? row(ICO.clip, "Lampiran", `<a href="${esc(k.lampiran)}" target="_blank" rel="noopener">${esc(k.fail || "Buka lampiran")}</a>`) : ""}
    <div class="sh-actions">
      ${k.lampiran ? `<a class="btn" href="${esc(k.lampiran)}" target="_blank" rel="noopener">${ICO.ext}Buka lampiran</a>` : `<button type="button" class="btn" data-act="close">Tutup</button>`}
      <a class="btn btn-primary" href="${gcalLink(ev)}" target="_blank" rel="noopener">Tambah ke Google Calendar</a>
    </div>
    ${S.route === "admin" && khasApiOn() && admPin.get() ? `<div class="sh-admin"><button type="button" class="btn btn-sm" data-act="adm-edit" data-id="${esc(k.id)}">Edit tugasan ini</button><button type="button" class="btn btn-ghost btn-sm txt-red" data-act="adm-del" data-id="${esc(k.id)}">Padam tugasan ini</button></div>` : ""}`;
  showSheet("event");
}

/* ---------- Cuti staf ---------- */
function leaveListHTML(list, opt = {}) {
  if (!list.length) return `<p class="muted${opt.pad ? " pad" : ""}">${opt.empty || "Tiada staf bercuti."}</p>`;
  return `<ul class="lvlist">${list.map(x => `<li class="${x.key === (S.me && S.me.key) ? "is-me" : ""}">
    <span class="pk-av sm${x.kind === "kursus" ? " is-k" : ""}" aria-hidden="true">${esc(initials(x.nama))}</span>
    <span class="lv-n">${esc(x.nama)}${x.key === (S.me && S.me.key) ? ` <span class="muted">(anda)</span>` : ""}</span>
    <span class="lv-t${x.kind === "kursus" ? " is-k" : ""}">${esc(x.label)}</span>
    ${opt.range === false ? "" : `<span class="lv-r">${esc(cutiRange(x))}${x.kawasan ? ` · ${esc(x.kawasan)}` : ""}</span>`}
  </li>`).join("")}</ul>`;
}
function alertHTML(al) {
  return `<div class="notice notice-amber">${ICO.alert}<span><b>${al.out} daripada ${al.total} staf (${al.pct}%) bercuti</b> pada hari ${esc(al.ev.map(e => e.aktiviti).join(", "))}.</span></div>`;
}

/* ---------- Google Calendar ---------- */
function gcalLink(e) {
  const d = parseYmd(e.date);
  const base = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
  let dates;
  const m = (e.masa || "").match(/(\d{1,2})(?:[:.](\d{2}))?\s*(pg|pagi|am|ptg|petang|pm)?\s*[-–]\s*(\d{1,2})(?:[:.](\d{2}))?\s*(pg|pagi|am|ptg|petang|pm)?/i);
  if (m) {
    let h1 = +m[1], m1 = +(m[2] || 0), h2 = +m[4], m2 = +(m[5] || 0);
    const pm2 = /ptg|petang|pm/i.test(m[6] || ""), pm1 = m[3] ? /ptg|petang|pm/i.test(m[3]) : null;
    if (pm2 && h2 < 12) h2 += 12;
    if (pm1 === true && h1 < 12) h1 += 12;
    else if (pm1 === null && pm2 && h1 + 12 <= h2) h1 += 12;
    dates = `${base}T${pad2(h1)}${pad2(m1)}00/${base}T${pad2(h2)}${pad2(m2)}00`;
  } else {
    const n = new Date(d); n.setDate(n.getDate() + 1);
    dates = `${base}/${n.getFullYear()}${pad2(n.getMonth() + 1)}${pad2(n.getDate())}`;
  }
  const details = [e.catatan, e.cme && e.cme.tajuk ? "Tajuk: " + e.cme.tajuk : "", e.cme && e.cme.penceramah ? "Penceramah: " + spkName(e.cme.penceramah) : ""].filter(Boolean).join("\n");
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.aktiviti + " – Unit Fisioterapi HTA")}&dates=${dates}&ctz=Asia/Kuala_Lumpur&details=${encodeURIComponent(details)}`;
}

/* ---------- Modal butiran ---------- */
let _lastFocus = null;
function openEvent(id) {
  const e = S.events.find(x => x.id == id); if (!e) return;
  const masa = e.masa ? (isTBC(e.masa) ? "Akan dimaklumkan (TBC)" : e.masa) : "—";
  const row = (ic, l, v) => `<div class="sh-row">${ic}<div><div class="sh-lbl">${l}</div><div class="sh-val">${v}</div></div></div>`;
  const hs = holsOn(e.date);
  $("#sheet").innerHTML = `
    <div class="sh-head">
      <span class="cat-tag" style="--cc:${cv(e.cat)};--ccbg:${cbg(e.cat)}">${esc(e.kategori)}</span>
      <button type="button" class="btn btn-icon btn-ghost" data-act="close" aria-label="Tutup">${ICO.close}</button>
    </div>
    <h2 class="sh-title" id="shTitle">${esc(e.aktiviti)}</h2>
    ${row(ICO.cal, "Tarikh", `${fmtLong(e.date)} <span class="muted">· ${relDay(e.date)}</span>${hs.length ? `<br><span class="txt-red">Cuti umum: ${esc(hs[0].nama)}</span>` : ""}`)}
    ${row(ICO.clock, "Masa", esc(masa))}
    ${e.cme ? row(ICO.book, "Tajuk CME", e.cme.tajuk ? esc(e.cme.tajuk) : `<span class="muted-i">Belum diisi</span>`) : ""}
    ${e.cme ? row(ICO.mic, "Penceramah", e.cme.penceramah ? esc(spkName(e.cme.penceramah)) : `<span class="muted-i">Belum diisi</span>`) : ""}
    ${e.catatan ? row(ICO.note, "Catatan", esc(e.catatan)) : ""}
    ${S.cuti && cutiOnDay(e.date).length ? (() => {
      const lv = cutiOnDay(e.date), al = cutiAlert(e.date);
      return row(ICO.users, "Staf bercuti / berkursus", `${al ? `<span class="txt-amber-b">${lv.length} orang (${al.pct}%)</span>` : `${lv.length} orang`}<br><span class="muted">${esc(lv.map(x => x.nama).join(", "))}</span>`);
    })() : ""}
    <div class="sh-actions">
      <button type="button" class="btn" data-act="close">Tutup</button>
      <a class="btn btn-primary" href="${gcalLink(e)}" target="_blank" rel="noopener">Tambah ke Google Calendar</a>
    </div>`;
  showSheet("event");
}

/* Papar modal. kind: "event" | "picker" */
function showSheet(kind, focusSel) {
  const ov = $("#ov");
  if (ov.hidden) _lastFocus = document.activeElement;
  ov.dataset.kind = kind;
  ov.hidden = false;
  requestAnimationFrame(() => ov.classList.add("show"));
  document.body.classList.add("no-scroll");
  const f = $(focusSel || "#sheet [data-act=close]"); f && f.focus({ preventScroll: true });
}
const sheetKind = () => $("#ov").hidden ? null : $("#ov").dataset.kind;
function closeSheet() {
  const ov = $("#ov"); if (ov.hidden) return;
  if (ov.dataset.kind === "picker") S.pickerDismissed = true;
  ov.classList.remove("show"); ov.hidden = true;
  document.body.classList.remove("no-scroll");
  if (_lastFocus && _lastFocus.focus) _lastFocus.focus({ preventScroll: true });
}
const sheetOpen = () => !$("#ov").hidden;

/* ---------- Pilih nama staf ---------- */
function openPicker(firstTime) {
  const list = (S.staf || []).filter(s => s.aktif).sort((a, b) => a.key.localeCompare(b.key));
  const cur = S.me && S.me.key;
  $("#sheet").innerHTML = `
    <div class="sh-head">
      <span class="sh-kicker">${firstTime ? "Selamat datang" : "Nama saya"}</span>
      <button type="button" class="btn btn-icon btn-ghost" data-act="close" aria-label="Tutup">${ICO.close}</button>
    </div>
    <h2 class="sh-title" id="shTitle">Pilih nama anda</h2>
    <p class="muted small pick-intro">Planner akan memaparkan tugasan dan status cuti anda di tab Hari Ini. Pilihan ini disimpan dalam peranti ini sahaja dan boleh ditukar di Tetapan.</p>
    <label class="search">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>
      <input type="search" id="pickQ" placeholder="Cari nama" autocomplete="off" aria-label="Cari nama">
    </label>
    <ul class="pick-list" id="pickList">${list.map(s => `
      <li data-q="${esc((s.key + " " + normName(s.penuh)).trim())}"><button type="button" class="pick${s.key === cur ? " is-cur" : ""}" data-act="pick-staf" data-k="${esc(s.key)}">
        <span class="pk-av" aria-hidden="true">${esc(initials(s.ringkas))}</span>
        <span class="pk-body"><span class="pk-n">${esc(s.ringkas)}</span>${s.jawatan ? `<span class="pk-s">${esc(s.jawatan)}</span>` : ""}</span>
        ${s.key === cur ? `<span class="pk-cur">Dipilih</span>` : ""}
      </button></li>`).join("")}
    </ul>
    <p class="muted small pick-none" id="pickNone" hidden>Tiada nama sepadan. Jika nama anda tiada, maklumkan kepada Ketua Unit.</p>
    <div class="sh-actions">
      <button type="button" class="btn" data-act="${firstTime ? "pick-skip" : "close"}">${firstTime ? "Langkau dahulu" : "Batal"}</button>
    </div>`;
  const q = $("#pickQ");
  q.addEventListener("input", () => {
    const v = normName(q.value);
    let n = 0;
    $$("#pickList li").forEach(li => { const show = !v || li.dataset.q.includes(v); li.hidden = !show; if (show) n++; });
    $("#pickNone").hidden = n > 0;
  });
  // fokus pada carian di desktop sahaja (di phone papan kekunci akan menutup senarai)
  showSheet("picker", isWide() ? "#pickQ" : "#sheet");
}
function initials(n) {
  const w = normName(n).split(" ").filter(x => !/^(bin|binti|bt|a\/l|a\/p)$/.test(x));
  return ((w[0] || "?")[0] + (w[1] ? w[1][0] : "")).toUpperCase();
}
