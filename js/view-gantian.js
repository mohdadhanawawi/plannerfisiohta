/* =====================================================================
   TUGASAN GANTIAN — panel admin (#/admin?t=gantian) dan paparan staf.
   Admin pilih tarikh, lihat staf bercuti yang ada jadual rutin, dan
   tentukan staf gantian bagi setiap slot. Disimpan serta-merta.
   ===================================================================== */
const GN = { ds: null, list: [], draft: {}, groups: [] };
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

/* Draf agihan setiap slot (belum disimpan). Kunci = tarikh|staf|rosterId */
const slotKey = (ds, n) => `${ds}|${n.p.key}|${n.x.id || n.x.aktiviti}`;
function draftOf(ds, n) {
  const k = slotKey(ds, n);
  if (!GN.draft[k]) GN.draft[k] = n.c.gs.length
    ? n.c.gs.map(g => g.none ? { key: "__none:" + g.sebab, nama: noneTxt(g.sebab), wards: [] } : ({ key: g.gantiS.key, nama: g.gantiS.nama, wards: n.c.all.length > 1 ? wardsOfGanti(g, n.x) : [] }))
    : [{ key: "", nama: "", wards: [] }];
  return GN.draft[k];
}
const isNone = a => /^__none:/.test(a.key || "");
const normDraft = (d, n) => JSON.stringify(d.filter(a => a.key).map(a => [a.key, n.c.all.length > 1 && !isNone(a) ? [...a.wards].sort() : []]).sort());
const savedDraft = n => normDraft(n.c.gs.map(g => g.none ? { key: "__none:" + g.sebab, wards: [] } : { key: g.gantiS.key, wards: wardsOfGanti(g, n.x) }), n);
const isDirty = (ds, n) => !!GN.draft[slotKey(ds, n)] && normDraft(GN.draft[slotKey(ds, n)], n) !== savedDraft(n);

/* Calon gantian bagi satu slot: staf aktif yang tidak bercuti pada slot tersebut */
function gnCandidates(ds, n) {
  const lvBy = {}; absentOn(ds).forEach(l => { (lvBy[l.key] = lvBy[l.key] || []).push(l); });
  const busy = {};   // staf yang juga ganti slot lain pada separuh hari yang sama
  gantiOnDay(ds).forEach(g => {
    if (!g.gantiS || g.none || sameSlot(g, n.p.key, n.x)) return;
    const rx = rosterById(g.rid), am = rx ? isAM(rx) : /pagi/i.test(g.slot);
    if (am === isAM(n.x)) (busy[g.gantiS.key] = busy[g.gantiS.key] || new Set()).add(g.cutiS ? g.cutiS.nama : g.cuti);
  });
  return S.staf.filter(s => s.aktif && s.key !== n.p.key).filter(s => {
    // tidak tersedia jika cuti / time off bertindih dengan slot ini
    return !(lvBy[s.key] || []).some(l => l.kind === "timeoff"
      ? (l.from == null || l.to == null || (n.x.from < l.to && n.x.to > l.from))
      : l.half === "pagi" ? isAM(n.x) : l.half === "petang" ? !isAM(n.x) : true);
  }).map(s => {
    const own = rosterOnDay(s.key, ds).filter(r => r.from < n.x.to && r.to > n.x.from);
    const rp = rosterStaff().find(p => p.key === s.key);
    return { s, own, busy: [...(busy[s.key] || [])], same: !!(rp && rp.kawasan && rp.kawasan === n.p.kawasan) };
  }).sort((a, b) => (b.same - a.same) || a.s.ringkas.localeCompare(b.s.ringkas));
}
const titleCase = t => t.toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase());

function gnSelect(ds, n, i, j, a, taken) {
  const cs = gnCandidates(ds, n).filter(c => c.s.key === a.key || !taken.has(c.s.key));
  const opt = c => {
    const own = c.own[0] ? (c.own[0].lokasi && wardsOf(c.own[0].lokasi).length > 1 ? c.own[0].lokasi : titleCase(c.own[0].aktiviti)) : "";
    const t = [c.s.ringkas, own, c.busy.length ? `juga ganti ${c.busy.join(", ")}` : ""].filter(Boolean).join(" · ");
    return `<option value="${esc(c.s.key)}"${c.s.key === a.key ? " selected" : ""}>${esc(t)}</option>`;
  };
  const same = cs.filter(c => c.same), other = cs.filter(c => !c.same);
  const extra = a.key && !cs.some(c => c.s.key === a.key) ? `<option value="${esc(a.key)}" selected>${esc(a.nama || a.key)} (tidak tersedia)</option>` : "";
  const none = j === 0 ? `<optgroup label="Tiada penggantian">${GN_SEBAB.map(sb => `<option value="__none:${esc(sb)}"${a.key === "__none:" + sb ? " selected" : ""}>Tiada penggantian · ${esc(sb)}</option>`).join("")}</optgroup>` : "";
  return `<select class="inp gn-sel" data-i="${i}" data-j="${j}" aria-label="Staf gantian ${j + 1} untuk ${esc(n.p.ringkas)}, ${esc(n.x.aktiviti)}">
    <option value="">— Pilih staf gantian —</option>${extra}${none}
    ${same.length ? `<optgroup label="Kawasan sama${n.p.kawasan ? ` (${esc(n.p.kawasan)})` : ""}">${same.map(opt).join("")}</optgroup>` : ""}
    ${other.length ? `<optgroup label="${same.length ? "Kawasan lain" : "Staf"}">${other.map(opt).join("")}</optgroup>` : ""}
  </select>`;
}

function gnSlotHTML(ds, n, i) {
  const d = draftOf(ds, n), multi = n.c.all.length > 1, taken = new Set(d.map(a => a.key).filter(Boolean));
  const owner = {}; d.forEach((a, j) => a.wards.forEach(w => { owner[w] = j; }));
  const left = multi ? n.c.all.filter(w => owner[w] === undefined) : [];
  const anyKey = d.some(a => a.key), nn = d.find(isNone);
  const status = nn ? `<span class="gn-st is-none">Tiada penggantian · ${esc(nn.key.slice(7))}</span>`
    : !anyKey ? `<span class="gn-st is-open">Belum ada gantian</span>`
    : left.length ? `<span class="gn-st is-open">Belum diagih: ${esc(left.join(", "))}</span>` : `<span class="gn-st is-ok">Lengkap</span>`;
  const rows = d.map((a, j) => `<div class="gn-a">
      ${gnSelect(ds, n, i, j, a, taken)}
      ${multi && !isNone(a) ? `<div class="gn-chips" role="group" aria-label="Wad untuk staf gantian ${j + 1}">${n.c.all.map(w => {
        const on = owner[w] === j, other = owner[w] !== undefined && !on;
        return `<button type="button" class="gn-chip${on ? " is-on" : other ? " is-other" : ""}" data-act="gn-ward" data-i="${i}" data-j="${j}" data-w="${esc(w)}" aria-pressed="${on}"${other ? ` title="Kini: ${esc(d[owner[w]].nama || "")}"` : ""}>${esc(w)}</button>`;
      }).join("")}</div>` : ""}
      ${d.length > 1 || a.key ? `<button type="button" class="btn btn-ghost btn-sm gn-del" data-act="gn-del" data-i="${i}" data-j="${j}" aria-label="Buang staf gantian ${j + 1}">Buang</button>` : ""}
    </div>`).join("");
  return `<li class="gn-slot ${jdTone(n.x.aktiviti)}${n.c.full && !isDirty(ds, n) ? " is-done" : " is-open"}">
    <div class="gn-sh">
      <span class="rt-t">${esc(slotOf(n.x))}<small>${spanTxt(n.x, ds)}</small></span>
      <span class="rt-a"><b>${esc(n.x.aktiviti)}</b>${n.x.lokasi || n.x.pasti === null ? `<small>${esc([n.x.lokasi, n.x.pasti === null ? n.x.kekerapan : ""].filter(Boolean).join(" · "))}</small>` : ""}</span>
      ${status}
    </div>
    <div class="gn-asg">${rows}
      ${nn ? "" : `<button type="button" class="btn btn-ghost btn-sm gn-add" data-act="gn-add" data-i="${i}">+ Tambah staf gantian${multi ? " (pecah wad)" : ""}</button>`}
    </div></li>`;
}

function renderGantianAdmin(el, head) {
  const msg = t => { el.innerHTML = head + `<div class="card"><div class="card-b"><p class="muted">${t}</p></div></div>`; };
  if (!rosterOn() || !S.roster) return msg("Jadual kawasan klinikal (roster) belum bersambung. Tugasan gantian dijana daripada roster.");
  if (!S.cuti) return msg("Sheet cuti staf belum bersambung. Tugasan gantian dijana daripada rekod cuti.");
  GN.ds = GN.ds || gnDefault();
  const ds = GN.ds;
  GN.list = isWorkday(ds) ? gantiNeeds(ds) : [];
  const done = GN.list.filter(n => n.c.full).length;

  const groups = [];
  GN.list.forEach((n, i) => {
    let g = groups.find(x => x.p.key === n.p.key);
    if (!g) groups.push(g = { p: n.p, lv: n.lv, rows: [] });
    g.rows.push({ n, i });
  });
  const lvTxt = lv => lv.kind === "timeoff" ? `Time off ${lv.range}` : `${lv.label || (lv.kind === "kursus" ? "Kursus / tugas luar" : "Cuti")}${lv.half && lv.half !== "separuh" ? ` (${lv.half})` : ""}`;
  const body = !isWorkday(ds)
    ? `<p class="muted pad">${isWeekend(ds) ? "Hujung minggu." : "Cuti umum."} Tiada jadual rutin.</p>`
    : !groups.length ? `<p class="muted pad">Tiada staf bercuti atau time off yang ada jadual rutin pada hari ini.</p>`
    : groups.map((g, gi) => {
        const dirty = g.rows.filter(({ n }) => isDirty(ds, n)).length;
        const am = g.rows.find(({ n }) => isAM(n.x)), pm = g.rows.filter(({ n }) => !isAM(n.x));
        const canCopy = am && pm.length && pm.some(({ n }) => n.x.lokasi === am.n.x.lokasi && n.x.aktiviti === am.n.x.aktiviti) && draftOf(ds, am.n).some(a => a.key);
        return `<div class="gn-p">
        <div class="gn-ph"><b>${esc(g.p.ringkas)}</b>${g.p.kawasan ? `<span class="muted">${esc(g.p.kawasan)}</span>` : ""}<span class="lv-tag">${esc(lvTxt(g.lv))}</span></div>
        <ul class="gn-rows">${g.rows.map(({ n, i }) => gnSlotHTML(ds, n, i)).join("")}</ul>
        <div class="gn-pf">
          ${canCopy ? `<button type="button" class="btn btn-ghost btn-sm" data-act="gn-copy" data-i="${am.i}">Guna agihan pagi untuk petang</button>` : "<span></span>"}
          <span class="gn-pf-r">${dirty ? `<span class="gn-dirty">${dirty} slot belum disimpan</span><button type="button" class="btn btn-ghost btn-sm" data-act="gn-reset" data-g="${gi}">Batal</button>` : ""}
          <button type="button" class="btn btn-primary btn-sm" data-act="gn-save" data-g="${gi}"${dirty ? "" : " disabled"}>Simpan gantian ${esc(g.p.ringkas)}</button></span>
        </div></div>`;
      }).join("");
  GN.groups = groups;

  let d = isWorkday(todayStr()) ? todayStr() : gnStep(todayStr(), 1);
  const up = [];
  for (let k = 0; k < 20; k++, d = gnStep(d, 1)) {
    const l = gantiNeeds(d); if (l.length) up.push({ d, n: l.length, ok: l.filter(x => x.c.full).length, who: [...new Set(l.map(x => x.p.ringkas))] });
  }

  el.innerHTML = head + `<div class="adm">
    <section class="card gn-card">
      <div class="card-h gn-h"><h2>Tugasan perlu diganti</h2>
        <div class="gn-nav">
          <button type="button" class="btn btn-icon" data-act="gn-step" data-dir="-1" aria-label="Hari bekerja sebelum">${ICO.left}</button>
          <input type="date" class="inp gn-date" id="gnDate" value="${ds}" aria-label="Tarikh">
          <button type="button" class="btn btn-icon" data-act="gn-step" data-dir="1" aria-label="Hari bekerja seterusnya">${ICO.right}</button>
        </div></div>
      <div class="gn-sub"><span>${esc(fmtLong(ds))}</span>${GN.list.length ? `<span class="gn-count${done < GN.list.length ? " is-open" : ""}">${done} daripada ${GN.list.length} slot lengkap</span>` : ""}</div>
      <div class="gn-tools"><span class="muted">Rekod audit (PDF):</span>
        <button type="button" class="btn btn-sm" data-act="gn-print" data-scope="day"${isWorkday(ds) ? "" : " disabled"}>${ICO.print}Rekod hari ini</button>
        <button type="button" class="btn btn-sm" data-act="gn-print" data-scope="month">${ICO.print}Rekod ${esc(BULAN[parseYmd(ds).getMonth()])} ${parseYmd(ds).getFullYear()}</button></div>
      <div class="gn-body">${body}</div>
      <p class="hint pad">${ICO.alert}<span>Satu slot boleh dipecah kepada beberapa staf: tambah staf gantian, kemudian tekan wad untuk setiap staf. Staf gantian akan nampak tugasan ini (berserta wad) dalam Hari Ini, di samping tugasan hakiki mereka.</span></p>
    </section>
    <section class="card adm-listcard">
      <div class="card-h"><h2>20 hari bekerja akan datang</h2></div>
      ${up.length ? `<ul class="adm-list">${up.map(u => `<li class="${u.d === ds ? "is-editing" : ""}">
        <button type="button" class="adm-it" data-act="gn-go" data-ds="${u.d}">
          <span class="adm-d">${esc(fmtDay(u.d))}</span>
          <span class="adm-t">${esc(u.who.join(", "))}</span>
          <span class="adm-s ${u.ok < u.n ? "txt-amber" : ""}">${u.ok < u.n ? `${u.n - u.ok} slot belum lengkap` : "Semua slot ada gantian"}</span>
        </button></li>`).join("")}</ul>` : `<p class="muted pad">Tiada staf bercuti yang ada jadual rutin dalam tempoh ini.</p>`}
    </section></div>`;

  $("#gnDate").addEventListener("change", e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) { GN.ds = e.target.value; render(); } });
  $$(".gn-sel", el).forEach(s => s.addEventListener("change", () => gnPick(s)));
}

/* ---------- Ubah draf ---------- */
function gnPick(sel) {
  const n = GN.list[+sel.dataset.i], d = draftOf(GN.ds, n), a = d[+sel.dataset.j];
  if (/^__none:/.test(sel.value)) {   // tiada penggantian: ganti semua agihan slot ini
    GN.draft[slotKey(GN.ds, n)] = [{ key: sel.value, nama: noneTxt(sel.value.slice(7)), wards: [] }];
    return render();
  }
  const st = S.staf.find(s => s.key === sel.value);
  a.key = sel.value; a.nama = st ? st.ringkas : "";
  // staf pertama dalam slot berbilang wad: ambil semua wad yang belum diagih
  if (a.key && n.c.all.length > 1 && !a.wards.length) {
    const used = new Set(d.flatMap(x => x.wards));
    a.wards = n.c.all.filter(w => !used.has(w));
  }
  render();
}
function gnWard(el) {
  const n = GN.list[+el.dataset.i], d = draftOf(GN.ds, n), j = +el.dataset.j, w = el.dataset.w;
  if (d[j].wards.includes(w)) d[j].wards = d[j].wards.filter(x => x !== w);
  else { d.forEach(a => { a.wards = a.wards.filter(x => x !== w); }); d[j].wards.push(w); }
  render();
}
function gnAdd(el) { draftOf(GN.ds, GN.list[+el.dataset.i]).push({ key: "", nama: "", wards: [] }); render(); }
function gnDel(el) {
  const d = draftOf(GN.ds, GN.list[+el.dataset.i]);
  d.splice(+el.dataset.j, 1);
  if (!d.length) d.push({ key: "", nama: "", wards: [] });
  render();
}
function gnCopy(el) {
  const src = GN.list[+el.dataset.i], d = draftOf(GN.ds, src);
  GN.list.forEach(n => {
    if (n.p.key !== src.p.key || isAM(n.x) || n.x.lokasi !== src.x.lokasi || n.x.aktiviti !== src.x.aktiviti) return;
    GN.draft[slotKey(GN.ds, n)] = d.map(a => ({ key: a.key, nama: a.nama, wards: [...a.wards] }));
  });
  render();
}
function gnReset(el) { GN.groups[+el.dataset.g].rows.forEach(({ n }) => { delete GN.draft[slotKey(GN.ds, n)]; }); render(); }

async function gnSave(el) {
  const g = GN.groups[+el.dataset.g], ds = GN.ds;
  const todo = g.rows.map(r => r.n).filter(n => isDirty(ds, n));
  for (const n of todo) {   // semak dahulu
    const d = draftOf(ds, n).filter(a => a.key && !isNone(a));
    if (n.c.all.length > 1 && d.length > 1 && d.some(a => !a.wards.length)) {
      return toast(`${slotOf(n.x)}: pilih wad untuk ${d.find(a => !a.wards.length).nama}.`, true);
    }
  }
  el.disabled = true; el.textContent = "Menyimpan…";
  try {
    for (const n of todo) {
      const d = draftOf(ds, n).filter(a => a.key);
      const items = d.map(a => isNone(a) ? { ganti: a.nama, lokasi: "" } : ({ ganti: a.nama, lokasi: n.c.all.length > 1 ? (a.wards.length ? n.c.all.filter(w => a.wards.includes(w)) : n.c.all).join(", ") : n.x.lokasi || "" }));
      const data = { tarikh: ds, cuti: n.p.ringkas, slot: slotOf(n.x), masa: spanTxt(n.x, ds), aktiviti: n.x.aktiviti,
        rid: n.x.id || "", items, oleh: S.me ? S.me.ringkas : "" };
      const r = await khasApi("gantian", { pin: admPin.get(), data });
      S.gantian = (S.gantian || []).filter(x => !(x.tarikh === ds && sameSlot(x, n.p.key, n.x)));
      items.forEach((it, k) => S.gantian.push({ id: (r.ids && r.ids[k]) || "G" + Date.now() + k, tarikh: ds, cuti: data.cuti, ganti: it.ganti,
        slot: data.slot, masa: data.masa, aktiviti: data.aktiviti, lokasi: it.lokasi, rid: data.rid, catatan: "" }));
      indexGantian();
      delete GN.draft[slotKey(ds, n)];
    }
    toast(`Gantian ${g.p.ringkas} disimpan.`);
    setTimeout(load, 2500);
  } catch (e) {
    if (/PIN/.test(e.message)) { admPin.set(""); ADM.keep = false; }
    toast(/Tindakan tidak sah|items/.test(e.message) ? "Apps Script perlu dikemas kini (deploy versi baharu) sebelum gantian boleh disimpan." : e.message, true);
  }
  render();
}

/* ---------- Paparan staf ---------- */
// Tugasan gantian saya pada tarikh, dalam bentuk item jadual rutin
function myGantiItems(ds) {
  return myGantiOn(ds).map(g => {
    const rx = rosterById(g.rid);
    const base = rx || { from: /petang/i.test(g.slot) ? 840 : 480, to: /petang/i.test(g.slot) ? 1020 : 780 };
    const [a, b] = rx ? slotSpan(rx, ds) : [base.from, base.to];
    return { ganti: true, from: a, to: b, aktiviti: g.aktiviti, lokasi: g.lokasi, untuk: g.cutiS ? g.cutiS.nama : g.cuti };
  });
}
// Teks agihan: "Irdina (8A, 8B, 8C), Amirah (AICU, OHR)"
function coverTxt(c, x) {
  return c.gs.map(g => {
    if (g.none) return `<span class="gn-nr">Tiada penggantian${g.sebab ? ` (${esc(g.sebab)})` : ""}</span>`;
    const w = c.all.length > 1 ? wardsOfGanti(g, x) : [];
    return esc(g.gantiS.nama) + (w.length && w.length < c.all.length ? ` <small>(${esc(w.join(", "))})</small>` : "");
  }).join(", ");
}
// Siapa ganti tugasan saya (bila saya bercuti)
function myCoverHTML(ds) {
  if (!S.me || !gantianOn()) return "";
  const l = gantiNeeds(ds).filter(n => n.p.key === S.me.key);
  if (!l.length) return "";
  return `<ul class="gn-cover">${l.map(n => `<li><span>${n.lv.kind === "timeoff" ? `Time off ${esc(n.lv.range)} · ` : ""}${esc(slotOf(n.x))} · ${esc(n.x.aktiviti)}</span>
    <span class="gn-cv">${n.c.gs.length ? `${n.c.gs[0].none ? "" : "Diganti oleh "}${coverTxt(n.c, n.x)}` : `<span class="muted">Belum ada gantian</span>`}${n.c.gs.length && n.c.left.length ? `<br><span class="gn-none">Belum diagih: ${esc(n.c.left.join(", "))}</span>` : ""}</span></li>`).join("")}</ul>`;
}
// Staf time off (tidak bercuti): nama gantian di bawah aktiviti yang diganti
function unitToCover(ds, key, am) {
  return gantiNeeds(ds).filter(n => n.p.key === key && n.lv.kind === "timeoff" && isAM(n.x) === am).map(n =>
    `<br><span class="gn-plus">Time off ${esc(n.lv.range.split(" · ")[0])}: ${n.c.gs.length ? `${n.c.gs[0].none ? "" : "→ "}${coverTxt(n.c, n.x)}` : `<span class="gn-none">Belum ada gantian</span>`}</span>`).join("");
}
// Tugasan gantian staf (selain tugasan hakiki) dalam sel Pagi/Petang Unit
function unitGantiExtra(ds, key, am) {
  const l = gantiOnDay(ds).filter(g => !g.none && g.gantiS && g.gantiS.key === key).filter(g => {
    const rx = rosterById(g.rid);
    return (rx ? isAM(rx) : /pagi/i.test(g.slot)) === am;
  });
  return l.map(g => `<br><span class="gn-plus"><span class="gn-badge">Gantian</span> ${esc(g.cutiS ? g.cutiS.nama : g.cuti)}${g.lokasi ? `: ${esc(g.lokasi)}` : ""}</span>`).join("");
}
// Sel Pagi/Petang dalam Unit untuk staf bercuti: aktiviti -> staf gantian
function unitCoverCell(ds, key, list) {
  if (!list.length) return `<span class="muted">—</span>`;
  return list.map(x => {
    const c = coverOf(ds, key, x);
    return `<span class="gn-x">${esc(x.aktiviti)}</span> ${c.gs.length ? `<span class="gn-to">${c.gs[0].none ? "" : "→ "}${coverTxt(c, x)}</span>` : `<span class="gn-none">Belum ada gantian</span>`}${c.gs.length && c.left.length ? `<br><span class="gn-none">Belum diagih: ${esc(c.left.join(", "))}</span>` : ""}`;
  }).join("<br>");
}

/* ---------- Rekod PDF (audit MSQH) ----------
   Cetak melalui pelayar (Save as PDF). A4 potret, satu hari satu halaman.
   Bulanan: halaman ringkasan + butiran setiap hari yang ada staf bercuti. */
const PRINTED_AT = () => { const d = new Date(); return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const lvLabel = lv => lv.kind === "timeoff" ? "Time off" : `${lv.label || (lv.kind === "kursus" ? "Kursus / tugas luar" : "Cuti")}${lv.half && lv.half !== "separuh" ? ` (${lv.half})` : ""}`;
const gdHead = (t, sub) => `<header class="gd-h"><div class="gd-t">${t}</div><div class="gd-s">UNIT FISIOTERAPI, HOSPITAL TUNKU AZIZAH, KUALA LUMPUR</div>${sub ? `<div class="gd-sub">${sub}</div>` : ""}</header>`;
const gdFoot = () => `<footer class="gd-f"><b>Rekod ini dijana secara automatik oleh Planner Unit Fisioterapi HTA pada ${PRINTED_AT()}. Tiada tandatangan diperlukan.</b><br>Sumber: jadual roster (${esc(CONFIG.ROSTER.TAB)}), rekod cuti staf dan tab ${esc(CONFIG.GANTIAN.TAB)}.</footer>`;

function gdDayHTML(ds) {
  const needs = gantiNeeds(ds), lvs = absentOn(ds).filter(l => l.known);
  const sesi = (S.roster.find(r => (!r.mula || ds >= r.mula) && (!r.tamat || ds <= r.tamat)) || {}).sesi || "";
  const full = needs.filter(n => n.c.full).length;
  let bil = 0;
  const rows = needs.flatMap(n => {
    const base = `<td>${esc(n.p.ringkas)}</td><td>${esc(slotOf(n.x))}<br><small>${spanTxt(n.x, ds)}</small></td><td>${esc(n.x.aktiviti)}${n.x.lokasi ? `<br><small>${esc(n.x.lokasi)}</small>` : ""}</td>`;
    if (!n.c.gs.length) return [`<tr class="gd-none"><td>${++bil}</td>${base}<td colspan="2"><b>BELUM DITETAPKAN</b></td></tr>`];
    const out = n.c.gs.map(g => {
      if (g.none) return `<tr class="gd-nr"><td>${++bil}</td>${base}<td colspan="2"><b>TIADA PENGGANTIAN</b>${g.sebab ? `<br><small>Sebab: ${esc(g.sebab)}</small>` : ""}</td></tr>`;
      const w = n.c.all.length > 1 ? wardsOfGanti(g, n.x) : [];
      return `<tr><td>${++bil}</td>${base}<td>${esc((S.staf.find(s => s.key === g.gantiS.key) || {}).penuh || g.gantiS.nama)}</td><td>${w.length ? esc(w.join(", ")) : "Semua"}</td></tr>`;
    });
    if (n.c.left.length) out.push(`<tr class="gd-none"><td>${++bil}</td>${base}<td><b>BELUM DIAGIH</b></td><td>${esc(n.c.left.join(", "))}</td></tr>`);
    return out;
  });
  return `<section class="gn-doc">
    ${gdHead("REKOD TUGASAN GANTIAN HARIAN")}
    <table class="gd-meta"><tr><th>Tarikh</th><td>${esc(fmtLong(ds))}</td><th>No. rujukan</th><td>RTG/${ds.replace(/-/g, "")}</td></tr>
      <tr><th>Sesi roster</th><td>${esc(sesi || "—")}</td><th>Status</th><td>${needs.length ? `${full} daripada ${needs.length} slot lengkap${(nn => nn ? ` (${nn} tiada penggantian)` : "")(needs.filter(n => n.c.gs.some(g => g.none)).length)}` : "Tiada gantian diperlukan"}</td></tr></table>
    <h3>A. Staf tidak hadir</h3>
    ${lvs.length ? `<table class="gd-tbl"><thead><tr><th>Bil</th><th>Nama staf</th><th>Kawasan</th><th>Jenis</th><th>Tempoh</th></tr></thead><tbody>
      ${lvs.map((l, i) => { const p = rosterStaff().find(s => s.key === l.key); const st = S.staf && S.staf.find(s => s.key === l.key);
        return `<tr><td>${i + 1}</td><td>${esc((st && st.penuh) || l.nama)}</td><td>${esc((p && p.kawasan) || "—")}</td><td>${esc(lvLabel(l))}</td><td>${esc(l.range)}</td></tr>`; }).join("")}
      </tbody></table>` : `<p class="gd-empty">Tiada staf bercuti, bertugas luar atau time off.</p>`}
    <h3>B. Agihan tugasan gantian</h3>
    ${rows.length ? `<table class="gd-tbl gd-main"><thead><tr><th>Bil</th><th>Staf tidak hadir</th><th>Slot</th><th>Tugasan hakiki / lokasi</th><th>Staf gantian</th><th>Wad diagih</th></tr></thead>
      <tbody>${rows.join("")}</tbody></table>` : `<p class="gd-empty">Tiada tugasan gantian diperlukan pada hari ini.</p>`}
    ${gdFoot()}</section>`;
}

function gdMonthHTML(ds) {
  const d0 = parseYmd(ds), y = d0.getFullYear(), m = d0.getMonth();
  const days = [];
  for (let d = new Date(y, m, 1); d.getMonth() === m; d.setDate(d.getDate() + 1)) { const s = ymd(d); if (isWorkday(s)) days.push(s); }
  const info = days.map(s => { const l = gantiNeeds(s); return { s, l, ok: l.filter(n => n.c.full).length, who: [...new Set(l.map(n => n.p.ringkas))] }; });
  const tot = info.reduce((a, i) => a + i.l.length, 0), totOk = info.reduce((a, i) => a + i.ok, 0);
  const sum = `<section class="gn-doc">
    ${gdHead("REKOD TUGASAN GANTIAN BULANAN", `${BULAN[m].toUpperCase()} ${y}`)}
    <table class="gd-meta"><tr><th>Hari bekerja</th><td>${days.length}</td><th>Hari ada gantian</th><td>${info.filter(i => i.l.length).length}</td></tr>
      <tr><th>Jumlah slot</th><td>${tot}</td><th>Slot lengkap</th><td>${totOk} daripada ${tot}</td></tr></table>
    <h3>Ringkasan harian</h3>
    <table class="gd-tbl"><thead><tr><th>Bil</th><th>Tarikh</th><th>Staf tidak hadir (ada jadual rutin)</th><th>Slot</th><th>Status</th></tr></thead><tbody>
    ${info.map((i, k) => `<tr${i.l.length && i.ok < i.l.length ? ` class="gd-none"` : ""}><td>${k + 1}</td><td>${esc(fmtDay(i.s))}</td><td>${i.who.length ? esc(i.who.join(", ")) : "—"}</td>
      <td>${i.l.length || "—"}</td><td>${!i.l.length ? "Tiada gantian diperlukan" : i.ok === i.l.length ? "Lengkap" : `${i.l.length - i.ok} slot belum lengkap`}</td></tr>`).join("")}
    </tbody></table>
    <p class="gd-note">Butiran agihan bagi setiap hari yang ada staf tidak hadir dilampirkan pada halaman berikutnya (RTG/tarikh).</p>
    ${gdFoot()}</section>`;
  return sum + info.filter(i => i.l.length).map(i => gdDayHTML(i.s)).join("");
}

function printGantian(scope) {
  const ds = GN.ds || gnDefault();
  if (GN.list.some(n => isDirty(ds, n))) return toast("Ada agihan belum disimpan. Simpan atau batal dahulu sebelum cetak rekod.", true);
  let box = document.getElementById("gnPrint");
  if (!box) { box = document.createElement("div"); box.id = "gnPrint"; box.className = "gn-printbox"; document.body.appendChild(box); }
  box.innerHTML = scope === "month" ? gdMonthHTML(ds) : gdDayHTML(ds);
  const old = document.title;
  document.title = scope === "month" ? `Rekod Tugasan Gantian ${BULAN[parseYmd(ds).getMonth()]} ${parseYmd(ds).getFullYear()}` : `Rekod Tugasan Gantian ${ds}`;
  document.documentElement.classList.add("gn-printing");
  const done = () => { document.documentElement.classList.remove("gn-printing"); box.innerHTML = ""; document.title = old; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  window.print();
}
