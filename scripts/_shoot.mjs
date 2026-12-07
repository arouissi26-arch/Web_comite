import puppeteer from "puppeteer-core";
import chromium from "@sparticuz/chromium";
const base = process.env.BASE_URL ?? "http://127.0.0.1:4321";
const path = process.argv[2];
const name = process.argv[3];
const widths = (process.argv.slice(4).length ? process.argv.slice(4) : ["390","1440"]).map(Number);
const extra = process.argv.includes("--menu");
const browser = await puppeteer.launch({args:chromium.args,executablePath:await chromium.executablePath(),headless:true,defaultViewport:null});
for (const width of widths) {
  const page = await browser.newPage();
  await page.setViewport({width,height: width<768?844:900,deviceScaleFactor:1});
  await page.goto(base+path,{waitUntil:"networkidle0",timeout:60000});
  await page.evaluate(()=>document.fonts.ready);
  await new Promise(r=>setTimeout(r,300));
  if (extra) { await page.click("[data-menu-toggle]"); await new Promise(r=>setTimeout(r,400)); }
  const file=`screenshots/${name}-${width}.png`;
  await page.screenshot({path:file,fullPage:!extra});
  const info=await page.evaluate(()=>{const d=document.documentElement;return {overflowX:d.scrollWidth>innerWidth+1,h:d.scrollHeight,
    hero:document.querySelector("[data-hero-number]")?.textContent??null,band:!!document.querySelector("[data-hero-band]"),
    banner:!!document.querySelector("[data-banner]"),menu:!!document.querySelector("dialog[open]")};});
  console.log(width, name, JSON.stringify(info));
  await page.close();
}
await browser.close();
