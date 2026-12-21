// Ujian visual + console. Jalankan dari root projek:
//   python3 -m http.server 8765 &   node _dev/screenshot.js [outDir]
const { chromium } = require("playwright");
const OUT = process.argv[2] || "_dev/shots";
const BASE = "http://localhost:8765/index.html";
const fs = require("fs"); fs.mkdirSync(OUT, { recursive: true });

const PAGES = [
  ["hari-ini", "#/hari-ini"], ["kalendar", "#/kalendar"], ["unit", "#/unit"], ["tetapan", "#/tetapan"]
];
const SIZES = [["phone", 390, 844], ["desktop", 1280, 860]];

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const [sz, w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: sz === "phone" });
    const page = await ctx.newPage();
    page.on("console", m => { if (m.type() === "error") problems.push(`[${sz}] console.error: ${m.text()}`); });
    page.on("pageerror", e => problems.push(`[${sz}] pageerror: ${e.message}`));
    // kali pertama: pilih nama
    await page.goto(`${BASE}?demo=1&today=2027-02-17`);
    await page.waitForSelector("#pickList", { timeout: 5000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/${sz}-pilih-nama.png` });
    await page.fill("#pickQ", "siti");
    await page.waitForTimeout(100);
    const shown = await page.$$eval("#pickList li:not([hidden])", l => l.length);
    if (shown !== 1) problems.push(`[${sz}] carian 'siti' papar ${shown} nama (jangka 1)`);
    await page.click("#pickList li:not([hidden]) button");
    await page.waitForTimeout(300);
    if (!(await page.url()).includes("#/hari-ini")) problems.push(`[${sz}] tak beralih ke Hari Ini selepas pilih nama`);
    for (const [name, hash] of PAGES) {
      await page.goto(`${BASE}?demo=1&today=2027-02-17${hash}`);
      await page.waitForSelector(".page-head", { timeout: 5000 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${sz}-${name}.png`, fullPage: true });
    }
    // kalendar paparan lain
    await page.goto(`${BASE}?demo=1&today=2027-02-17#/kalendar`);
    await page.waitForSelector(".page-head"); await page.waitForTimeout(400);
    await page.click('[data-act="cal-view"][aria-pressed="false"]'); await page.waitForTimeout(200);
    await page.screenshot({ path: `${OUT}/${sz}-kalendar-alt.png`, fullPage: true });
    // modal
    const target = sz === "phone" ? ".item" : ".ev";
    await page.click('[data-act="cal-view"][data-v="cal"]'); await page.waitForTimeout(150);
    const el = await page.$(target) || await page.$(".item");
    if (el) { await el.click(); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${sz}-modal.png` }); }
    await ctx.close();
  }
  // senario kes tepi
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  for (const sc of ["empty", "fail", "notab", "badcols", "nostaf"]) {
    const page = await ctx.newPage();
    const warns = [];
    page.on("console", m => warns.push(`${m.type()}: ${m.text()}`));
    page.on("pageerror", e => problems.push(`[${sc}] pageerror: ${e.message}`));
    await page.goto(`${BASE}?demo=1&scenario=${sc}#/kalendar`);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/scenario-${sc}.png` });
    console.log(`--- ${sc}:`, warns.filter(w => /Planner/.test(w)).slice(0, 4).join(" | ") || "(tiada log)");
    await page.evaluate(() => localStorage.clear());
    await page.close();
  }
  await browser.close();
  console.log(problems.length ? "MASALAH:\n" + problems.join("\n") : "Tiada error console.");
})();
