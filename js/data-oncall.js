/* =====================================================================
   JADUAL ONCALL: tab ONCALL dalam sheet takwim (header baris 4, lajur A-E).
   Lajur: BULAN, TARIKH, HARI, NAMA PETUGAS ONCALL, CATATAN.
   CATATAN = nama staf pengganti jika ada pertukaran; jika diisi, dia petugas sebenar.
   ===================================================================== */
const oncallOn = () => !!(CONFIG.ONCALL && CONFIG.ONCALL.TAB);

function parseOncall(res) {
  const tab = CONFIG.ONCALL.TAB;
  requireCols(res, tab, ["tarikh", "nama petugas"]);
  const hdr = +((CONFIG.ONCALL.RANGE || "").match(/^[A-Z]+(\d+)/i) || [0, 1])[1];
  const list = []; let slots = 0;
  rowsOf(res).forEach((r, i) => {
    const tc = pick(r, "tarikh"), d = dateOf(tc);
    if (!d) { if (rawTxt(tc)) warn(tab, `baris ${i + hdr + 1}: tarikh tak sah "${rawTxt(tc)}"`); return; }
    slots++;
    const asal = txt(pick(r, "nama petugas oncall", "nama petugas", "petugas"));
    const ganti = txt(pick(r, "catatan", "pengganti"));
    const nama = ganti || asal;
    if (!nama) return;                       // tarikh belum diisi petugas
    list.push({ date: ymd(d), nama, asal: ganti && asal && normName(ganti) !== normName(asal) ? asal : "" });
  });
  list.sort((a, b) => a.date.localeCompare(b.date));
  return { list, slots };
}

/* Padankan nama dengan tab Staf. Dipanggil semula setiap kali data berubah. */
function indexOncall() {
  S.oncallBy = {};
  if (!S.oncall) return;
  const tab = CONFIG.ONCALL.TAB;
  S.oncall.list.forEach(o => {
    const st = matchStaf(o.nama, tab), a = o.asal ? matchStaf(o.asal, tab) : null;
    o.key = st ? st.key : "?" + normName(o.nama);
    o.ringkas = st ? st.ringkas : shortName(o.nama);
    o.asalR = o.asal ? (a ? a.ringkas : shortName(o.asal)) : "";
    (S.oncallBy[o.date] = S.oncallBy[o.date] || []).push(o);
  });
}

const oncallShown = () => !!(S.oncall && S.oncall.list.length && !S.off.has("oncall"));
const oncallOnDay = ds => (S.oncallBy && S.oncallBy[ds]) || [];
const isMyOncall = o => !!(S.me && o.key === S.me.key);
const myOncallOn = ds => oncallOnDay(ds).filter(isMyOncall);
const oncallFrom = (from, n, mineOnly) => (S.oncall ? S.oncall.list : []).filter(o => o.date >= from && (!mineOnly || isMyOncall(o))).slice(0, n);
const oncallName = o => o.ringkas + (o.asalR ? ` (ganti ${o.asalR})` : "");

/* Senarai oncall (kad) */
function oncallListHTML(list, opt = {}) {
  if (!list.length) return `<p class="muted pad">${opt.empty || "Tiada jadual oncall."}</p>`;
  return `<ul class="uplist">${list.map(o => {
    const d = parseYmd(o.date), hol = holsOn(o.date);
    return `<li><div class="up${isMyOncall(o) ? " is-mine" : ""}" style="--cc:var(--c-oncall)">
      <span class="up-date"><b>${d.getDate()}</b><span>${BLN3[d.getMonth()]}</span></span>
      <span class="up-body"><span class="up-when">${relDay(o.date)} · ${HARI[d.getDay()]}${hol.length ? ` · ${esc(hol[0].nama)}` : ""}</span>
      <span class="up-t">${opt.mine ? "Oncall" : esc(o.ringkas)}${isMyOncall(o) && !opt.mine ? ` <span class="muted">(anda)</span>` : ""}</span>
      ${o.asalR ? `<span class="up-s">Menggantikan ${esc(o.asalR)}</span>` : ""}</span>
    </div></li>`;
  }).join("")}</ul>`;
}
