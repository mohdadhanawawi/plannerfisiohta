// Ujian aliran admin tugasan khas (mod demo, PIN 1234)
//   python3 -m http.server 8765 &   node _dev/test-admin.js [outDir]
const { chromium } = require("playwright");
const OUT = process.argv[2] || "_dev/shots";
const BASE = "http://localhost:8765/index.html";
const path = require("path");
(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const [sz, w, h] of [["phone", 390, 844], ["desktop", 1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: sz === "phone" });
    const page = await ctx.newPage();
    page.on("pageerror", e => problems.push(`[${sz}] pageerror: ${e.message}`));
    page.on("console", m => { if (m.type() === "error") problems.push(`[${sz}] console.error: ${m.text()}`); });
    page.on("dialog", d => d.accept());
    // pilih nama dulu
    await page.goto(`${BASE}?demo=1&today=2027-02-17`);
    await page.waitForSelector("#pickList"); await page.fill("#pickQ", "siti");
    await page.click("#pickList li:not([hidden]) button"); await page.waitForTimeout(400);
    if (!(await page.$(".card .item-khas"))) problems.push(`[${sz}] Hari Ini: tugasan khas sendiri tak dipaparkan`);
    await page.screenshot({ path: `${OUT}/${sz}-hari-ini-khas.png`, fullPage: true });
    await page.click(".card .item-khas"); await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${sz}-modal-khas.png` });
    await page.keyboard.press("Escape");
    // admin: PIN salah kemudian betul
    await page.goto(`${BASE}?demo=1&today=2027-02-17#/admin`); await page.waitForSelector("#pinIn");
    await page.screenshot({ path: `${OUT}/${sz}-admin-pin.png` });
    await page.fill("#pinIn", "0000"); await page.click("#pinBtn"); await page.waitForTimeout(700);
    if (await page.$eval("#pinErr", e => e.hidden)) problems.push(`[${sz}] PIN salah tiada mesej`);
    await page.fill("#pinIn", "1234"); await page.click("#pinBtn"); await page.waitForSelector("#admForm", { timeout: 4000 });
    // hantar kosong -> ralat validasi
    await page.click("#fSubmit"); await page.waitForTimeout(150);
    if (await page.$eval("#fErr", e => e.hidden)) problems.push(`[${sz}] validasi borang tak berfungsi`);
    await page.fill("#fTajuk", "Mesyuarat Jawatankuasa Keselamatan Pesakit");
    await page.fill("#fTarikh", "2027-02-26");
    await page.fill("#fMasa", "2.30 - 4.30 ptg");
    await page.fill("#fTempat", "Bilik Mesyuarat Pengarah");
    await page.fill("#stfQ", "irdina"); await page.click("#stfList li:not([hidden]) .stf-it");
    await page.fill("#stfQ", "adha"); await page.click("#stfList li:not([hidden]) .stf-it");
    await page.fill("#stfQ", "");
    await page.setInputFiles("#fFail", path.resolve("mock/jemputan-contoh.pdf"));
    await page.screenshot({ path: `${OUT}/${sz}-admin-form.png`, fullPage: true });
    await page.click("#fSubmit"); await page.waitForTimeout(1200);
    const listTxt = await page.$eval("#admList", e => e.textContent);
    if (!/Keselamatan Pesakit/.test(listTxt)) problems.push(`[${sz}] tugasan baharu tiada dalam senarai`);
    if (!(await page.$eval("#fErr", e => e.hidden))) problems.push(`[${sz}] ralat selepas hantar: ` + await page.$eval("#fErr", e => e.textContent));
    await page.waitForTimeout(2600); // tunggu muat semula automatik
    if (!/Keselamatan Pesakit/.test(await page.$eval("#admList", e => e.textContent))) problems.push(`[${sz}] tugasan hilang selepas muat semula`);
    await page.screenshot({ path: `${OUT}/${sz}-admin-selepas.png`, fullPage: true });
    // padam
    const n0 = await page.$$eval(".adm-list li", l => l.length);
    await page.click(".adm-list li:last-child .adm-del"); await page.waitForTimeout(900);
    const n1 = await page.$$eval(".adm-list li", l => l.length);
    if (n1 !== n0 - 1) problems.push(`[${sz}] padam tak berfungsi (${n0} -> ${n1})`);
    await ctx.close();
  }
  for (const sc of ["noadmin", "nokhas", "apifail"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on("pageerror", e => problems.push(`[${sc}] pageerror: ${e.message}`));
    await page.goto(`${BASE}?demo=1&scenario=${sc}#/admin`); await page.waitForTimeout(800);
    if (sc === "apifail") { await page.fill("#pinIn", "1234"); await page.click("#pinBtn"); await page.waitForTimeout(800); }
    await page.screenshot({ path: `${OUT}/admin-${sc}.png` });
    await ctx.close();
  }
  await browser.close();
  console.log(problems.length ? "MASALAH:\n" + problems.join("\n") : "Ujian admin lulus.");
})();
