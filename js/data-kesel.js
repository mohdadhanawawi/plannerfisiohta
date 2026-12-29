/* =====================================================================
   TUGASAN KESELAMATAN — tab KESELAMATAN dalam sheet takwim.
   Susun atur: header dua baris (baris 4-5), data bermula baris 6.
   Lajur: A Bulan | B Tarikh | C Hari | D Pagi CDRC | E Pagi WHU | F Catatan pagi
          | G Petang CDRC | H Petang WHU | I Catatan petang
   Dibaca ikut kedudukan lajur (nama header berulang: CDRC/WHU/CATATAN).
   ===================================================================== */
const keselOn = () => !!(CONFIG.KESELAMATAN && CONFIG.KESELAMATAN.TAB);
const KSL_SLOT = { pagi: [480, 780], petang: [840, 1020] };

function parseKesel(res) {
  const tab = CONFIG.KESELAMATAN.TAB;
  if (!res || !res.table || res.table.cols.length < 8) throw new Error("susun atur lajur tidak sepadan (perlu A–I)");
  const lbl = res.table.cols.map(c => (c.label || "").trim().toUpperCase());
  if (lbl[3] !== "CDRC" && lbl[4] !== "WHU") throw new Error("header baris 5 tidak sepadan (CDRC / WHU)");
  const out = [], cell = (r, i) => (r.c && r.c[i]) || null;
  (res.table.rows || []).forEach((r, i) => {
    const d = dateOf(cell(r, 1));
    if (!d) { if (rawTxt(cell(r, 1))) warn(tab, `baris ${i + 6}: tarikh tak sah "${rawTxt(cell(r, 1))}"`); return; }
    const ds = ymd(d);
    [["pagi", 3, 4, 5], ["petang", 6, 7, 8]].forEach(([slot, a, b, c]) => {
      const cat = txt(cell(r, c));
      [["CDRC", a], ["WHU", b]].forEach(([kaw, k]) => {
        const nama = txt(cell(r, k));
        if (nama) out.push({ date: ds, slot, kawasan: kaw, nama, catatan: cat });
      });
    });
  });
  return out;
}

function indexKesel() {
  S.kselBy = {}; S.kselKey = {};
  if (!S.kesel) return;
  const tab = CONFIG.KESELAMATAN.TAB;
  S.kesel.forEach(x => {
    const st = matchStaf(x.nama, tab);
    x.key = st ? st.key : "?" + normName(x.nama);
    x.ringkas = st ? st.ringkas : shortName(x.nama);
    (S.kselBy[x.date] = S.kselBy[x.date] || []).push(x);
    (S.kselKey[x.key] = S.kselKey[x.key] || []).push(x);
  });
}
const keselShown = () => !!(S.kesel && S.kesel.length && !S.off.has("kesel"));
// Cuti umum: tiada tugasan keselamatan walaupun sheet ada nama
const keselOnDay = ds => holsOn(ds).length ? [] : (S.kselBy && S.kselBy[ds]) || [];
const isMyKsl = x => !!(S.me && x.key === S.me.key);
const myKeselOn = ds => keselOnDay(ds).filter(isMyKsl);

// Item jadual rutin (disuntik ke rosterOnDay): Hari Ini, Unit dan tugasan gantian
function keselRosterOnDay(key, ds) {
  if (!S.kselKey || !S.kselKey[key] || holsOn(ds).length) return [];
  return S.kselKey[key].filter(x => x.date === ds).map(x => ({
    id: `KSL-${ds}-${x.slot}-${x.kawasan}`, aktiviti: "TUGASAN KESELAMATAN", lokasi: x.kawasan, kawasan: x.kawasan,
    slot: x.slot === "pagi" ? "AM" : "PM", from: KSL_SLOT[x.slot][0], to: KSL_SLOT[x.slot][1],
    kesel: true, pasti: true, kekerapan: "", catatan: x.catatan, ringkas: x.ringkas, key
  }));
}

// Jadual empat petugas satu hari (panel hari kalendar)
function keselDayHTML(ds) {
  const l = keselShown() ? keselOnDay(ds) : [];
  if (!l.length) return "";
  const nm = (slot, kaw) => l.filter(x => x.slot === slot && x.kawasan === kaw).map(x => `<span class="${isMyKsl(x) ? "ksl-me" : ""}">${esc(x.ringkas)}</span>`).join(", ") || `<span class="muted">—</span>`;
  const cat = slot => (l.find(x => x.slot === slot && x.catatan) || {}).catatan;
  return `<h3 class="sub-t">Tugasan keselamatan</h3><table class="ksl-tbl"><thead><tr><th></th><th>CDRC</th><th>WHU</th></tr></thead><tbody>
    ${["pagi", "petang"].map(s => `<tr><th>${s === "pagi" ? "Pagi" : "Petang"}</th><td>${nm(s, "CDRC")}</td><td>${nm(s, "WHU")}</td></tr>${cat(s) ? `<tr class="ksl-cat"><td></td><td colspan="2">${esc(cat(s))}</td></tr>` : ""}`).join("")}</tbody></table>`;
}
