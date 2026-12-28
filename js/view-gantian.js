/* =====================================================================
   TUGASAN GANTIAN — panel admin (#/admin?t=gantian) dan paparan staf.
   Admin pilih tarikh, lihat staf bercuti yang ada jadual rutin, dan
   tentukan staf gantian bagi setiap slot. Disimpan serta-merta.
   ===================================================================== */
const GN = { ds: null, list: [] };
const isWorkday = ds => !isWeekend(ds) && !holsOn(ds).length;
function gnStep(ds, dir) { let d = addDays(ds, dir); for (let i = 0; i < 14 && !isWorkday(d); i++) d = addDays(d, dir); return d; }
function gnDefault() { const t = todayStr(); return isWorkday(t) ? t : gnStep(t, 1); }

// Julat masa slot selepas ditolak waktu rehat hari tersebut
function slotSpan(x, ds) {
  const sg = typeof splitBreaks === "function" ? splitBreaks(x.from, x.to, parseYmd(ds).getDay() || 7) : [];
  return sg.length ? [sg[0][0], sg[sg.length - 1][1]] : [x.from, x.to];
}
const spanTxt = (x, ds) => { const [a, b] = slotSpan(x, ds); return `${hm12(a)}–${hm12(b)}`; };
const isAM = x => x.from < 780;

/* Calon gantian bagi satu slot: staf aktif yang tidak bercuti pada slot tersebut */
function gnCandidates(ds, n) {
  const lvBy = {}; cutiOnDay(ds).forEach(l => { lvBy[l.key] = l; });
  const busy = {};   // staf yang sudah ditetapkan sebagai gantian slot lain pada separuh hari yang sama
  gantiOnDay(ds).forEach(g => {
    if (!g.gantiS || (g.cutiS && g.cutiS.key === n.p.key && (g.rid ? g.rid === n.x.id : g.aktiviti === n.x.aktiviti))) return;
    const rx = S.roster.find(r => r.id === g.rid), am = rx ? isAM(rx) : /pagi/i.test(g.slot);
    if (am === isAM(n.x)) (busy[g.gantiS.key] = busy[g.gantiS.key] || []).push(g.cutiS ? g.cutiS.nama : g.cuti);
  });
  return S.staf.filter(s => s.aktif && s.key !== n.p.key).filter(s => {
    const l = lvBy[s.key];
    return !l || (l.half === "pagi" && !isAM(n.x)) || (l.half === "petang" && isAM(n.x));
  }).map(s => {
    const own = rosterOnDay(s.key, ds).filter(r => r.from < n.x.to && r.to > n.x.from && r.pasti !== false).map(r => r.aktiviti);
    const rp = rosterStaff().find(p => p.key === s.key);
    return { s, own, busy: busy[s.key] || [], same: !!(rp && rp.kawasan && rp.kawasan === n.p.kawasan) };
  }).sort((a, b) => (b.same - a.same) || (a.busy.length - b.busy.length) || a.s.ringkas.localeCompare(b.s.ringkas));
}

function gnOptions(ds, n, i) {
  const cs = gnCandidates(ds, n), cur = n.g ? n.g.gantiS.key : "";
  const opt = c => {
    const t = [c.s.ringkas, c.busy.length ? `sudah ganti ${c.busy.join(", ")}` : c.own.length ? c.own[0].toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase()) : ""].filter(Boolean).join(" · ");
    return `<option value="${esc(c.s.key)}"${c.s.key === cur ? " selected" : ""}>${esc(t)}</option>`;
  };
  const same = cs.filter(c => c.same), other = cs.filter(c => !c.same);
  // gantian yang telah disimpan tetapi bukan calon (cth. kini bercuti) kekal dipaparkan
  const extra = cur && !cs.some(c => c.s.key === cur) ? `<option value="${esc(cur)}" selected>${esc(n.g.gantiS.nama)} (tidak tersedia)</option>` : "";
  return `<select class="inp gn-sel" data-i="${i}" aria-label="Staf gantian untuk ${esc(n.p.ringkas)}, ${esc(n.x.aktiviti)}">
    <option value="">— Belum ditetapkan —</option>${extra}
    ${same.length ? `<optgroup label="Kawasan sama${n.p.kawasan ? ` (${esc(n.p.kawasan)})` : ""}">${same.map(opt).join("")}</optgroup>` : ""}
    ${other.length ? `<optgroup label="${same.length ? "Kawasan lain" : "Staf"}">${other.map(opt).join("")}</optgroup>` : ""}
  </select>`;
}

function renderGantianAdmin(el, head) {
  const msg = t => { el.innerHTML = head + `<div class="card"><div class="card-b"><p class="muted">${t}</p></div></div>`; };
  if (!rosterOn() || !S.roster) return msg("Jadual kawasan klinikal (roster) belum bersambung. Tugasan gantian dijana daripada roster.");
  if (!S.cuti) return msg("Sheet cuti staf belum bersambung. Tugasan gantian dijana daripada rekod cuti.");
  GN.ds = GN.ds || gnDefault();
  const ds = GN.ds;
  GN.list = isWorkday(ds) ? gantiNeeds(ds) : [];
  const done = GN.list.filter(n => n.g).length;

  // kumpul ikut staf bercuti
  const groups = [];
  GN.list.forEach((n, i) => {
    let g = groups.find(x => x.p.key === n.p.key);
    if (!g) groups.push(g = { p: n.p, lv: n.lv, rows: [] });
    g.rows.push({ n, i });
  });
  const lvTxt = lv => `${lv.label || (lv.kind === "kursus" ? "Kursus / tugas luar" : "Cuti")}${lv.half && lv.half !== "separuh" ? ` (${lv.half})` : ""}`;
  const body = !isWorkday(ds)
    ? `<p class="muted pad">${isWeekend(ds) ? "Hujung minggu." : "Cuti umum."} Tiada jadual rutin.</p>`
    : !groups.length ? `<p class="muted pad">Tiada staf bercuti yang ada jadual rutin pada hari ini.</p>`
    : groups.map(g => `<div class="gn-p">
        <div class="gn-ph"><b>${esc(g.p.ringkas)}</b>${g.p.kawasan ? `<span class="muted">${esc(g.p.kawasan)}</span>` : ""}<span class="lv-tag">${esc(lvTxt(g.lv))}</span></div>
        <ul class="gn-rows">${g.rows.map(({ n, i }) => `<li class="${jdTone(n.x.aktiviti)}${n.g ? " is-done" : " is-open"}">
          <span class="rt-t">${esc(slotName(n.x.from))}<small>${spanTxt(n.x, ds)}</small></span>
          <span class="rt-a"><b>${esc(n.x.aktiviti)}</b>${n.x.lokasi || n.x.pasti === null ? `<small>${esc([n.x.lokasi, n.x.pasti === null ? n.x.kekerapan : ""].filter(Boolean).join(" · "))}</small>` : ""}</span>
          ${gnOptions(ds, n, i)}</li>`).join("")}</ul></div>`).join("");

  // ringkasan hari bekerja akan datang
  let d = isWorkday(todayStr()) ? todayStr() : gnStep(todayStr(), 1);
  const up = [];
  for (let k = 0; k < 20; k++, d = gnStep(d, 1)) {
    const l = gantiNeeds(d); if (l.length) up.push({ d, n: l.length, ok: l.filter(x => x.g).length, who: [...new Set(l.map(x => x.p.ringkas))] });
  }

  el.innerHTML = head + `<div class="adm">
    <section class="card gn-card">
      <div class="card-h gn-h"><h2>Tugasan perlu diganti</h2>
        <div class="gn-nav">
          <button type="button" class="btn btn-icon" data-act="gn-step" data-dir="-1" aria-label="Hari bekerja sebelum">${ICO.left}</button>
          <input type="date" class="inp gn-date" id="gnDate" value="${ds}" aria-label="Tarikh">
          <button type="button" class="btn btn-icon" data-act="gn-step" data-dir="1" aria-label="Hari bekerja seterusnya">${ICO.right}</button>
        </div></div>
      <div class="gn-sub"><span>${esc(fmtLong(ds))}</span>${GN.list.length ? `<span class="gn-count${done < GN.list.length ? " is-open" : ""}">${done} daripada ${GN.list.length} slot ada gantian</span>` : ""}</div>
      <div class="gn-body">${body}</div>
      <p class="hint pad">${ICO.alert}<span>Pilihan disimpan serta-merta ke tab <b>${esc(CONFIG.GANTIAN.TAB)}</b>. Staf gantian akan nampak tugasan ini dalam Hari Ini.</span></p>
    </section>
    <section class="card adm-listcard">
      <div class="card-h"><h2>20 hari bekerja akan datang</h2></div>
      ${up.length ? `<ul class="adm-list">${up.map(u => `<li class="${u.d === ds ? "is-editing" : ""}">
        <button type="button" class="adm-it" data-act="gn-go" data-ds="${u.d}">
          <span class="adm-d">${esc(fmtDay(u.d))}</span>
          <span class="adm-t">${esc(u.who.join(", "))}</span>
          <span class="adm-s ${u.ok < u.n ? "txt-amber" : ""}">${u.ok < u.n ? `${u.n - u.ok} slot belum ada gantian` : "Semua slot ada gantian"}</span>
        </button></li>`).join("")}</ul>` : `<p class="muted pad">Tiada staf bercuti yang ada jadual rutin dalam tempoh ini.</p>`}
    </section></div>`;

  $("#gnDate").addEventListener("change", e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { GN.ds = e.target.value; render(); } });
  $$(".gn-sel", el).forEach(s => s.addEventListener("change", () => saveGanti(s)));
}

async function saveGanti(sel) {
  const n = GN.list[+sel.dataset.i], ds = GN.ds; if (!n) return;
  const st = sel.value ? S.staf.find(s => s.key === sel.value) : null;
  const ganti = st ? st.ringkas : (sel.value && n.g ? n.g.ganti : "");
  const data = { tarikh: ds, cuti: n.p.ringkas, slot: slotName(n.x.from), masa: spanTxt(n.x, ds), aktiviti: n.x.aktiviti,
    lokasi: n.x.lokasi || "", rid: n.x.id || "", ganti, oleh: S.me ? S.me.ringkas : "" };
  $$(".gn-sel").forEach(s => { s.disabled = true; });
  try {
    const r = await khasApi("gantian", { pin: admPin.get(), data });
    S.gantian = (S.gantian || []).filter(g => !(g.tarikh === ds && g.cutiS && g.cutiS.key === n.p.key && (g.rid && n.x.id ? g.rid === n.x.id : g.aktiviti === n.x.aktiviti)));
    if (ganti) S.gantian.push({ id: r.id || "G" + Date.now(), tarikh: ds, cuti: data.cuti, ganti, slot: data.slot, masa: data.masa, aktiviti: data.aktiviti, lokasi: data.lokasi, rid: data.rid, catatan: "" });
    indexGantian();
    toast(ganti ? `Gantian disimpan: ${ganti} untuk ${n.p.ringkas} (${data.slot.toLowerCase()}).` : "Gantian dibuang.");
    render();
    setTimeout(load, 2500);
  } catch (e) {
    if (/PIN/.test(e.message)) { admPin.set(""); ADM.keep = false; }
    toast(/Tindakan tidak sah/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu) sebelum gantian boleh disimpan." : e.message, true);
    render();
  }
}

/* ---------- Paparan staf ---------- */
// Tugasan gantian saya pada tarikh, dalam bentuk item jadual rutin
function myGantiItems(ds) {
  return myGantiOn(ds).map(g => {
    const rx = S.roster && S.roster.find(r => r.id === g.rid);
    const base = rx || { from: /petang/i.test(g.slot) ? 840 : 480, to: /petang/i.test(g.slot) ? 1020 : 780 };
    const [a, b] = rx ? slotSpan(rx, ds) : [base.from, base.to];
    return { ganti: true, from: a, to: b, aktiviti: g.aktiviti, lokasi: g.lokasi, untuk: g.cutiS ? g.cutiS.nama : g.cuti };
  });
}
// Siapa ganti tugasan saya (bila saya bercuti)
function myCoverHTML(ds) {
  if (!S.me || !gantianOn()) return "";
  const l = gantiNeeds(ds).filter(n => n.p.key === S.me.key);
  if (!l.length) return "";
  return `<ul class="gn-cover">${l.map(n => `<li><span>${esc(slotName(n.x.from))} · ${esc(n.x.aktiviti)}</span>
    <b>${n.g ? `Diganti oleh ${esc(n.g.gantiS.nama)}` : `<span class="muted">Belum ada gantian</span>`}</b></li>`).join("")}</ul>`;
}
// Sel Pagi/Petang dalam Unit untuk staf bercuti: aktiviti -> staf gantian
function unitCoverCell(ds, key, list) {
  if (!list.length) return `<span class="muted">—</span>`;
  return list.map(x => {
    const g = gantiFor(ds, key, x);
    return `<span class="gn-x">${esc(x.aktiviti)}</span> ${g ? `<span class="gn-to">→ ${esc(g.gantiS.nama)}</span>` : `<span class="gn-none">Tiada gantian</span>`}`;
  }).join("<br>");
}
