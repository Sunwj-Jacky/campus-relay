/**
 * 手机端视觉自检工具
 * 用法：
 *   node scripts/shot.cjs <path> <outName>
 *   node scripts/pages.cjs <outName> <path1> <path2> ...
 *   node scripts/pages-auth.cjs <outName> <id:pwd> <path1> ...
 */
const { chromium } = require("playwright");
const sharp = require("sharp");

const BASE = "http://localhost:3010";

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: opts.scale ?? 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR:", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("CONSOLE:", m.text());
  });
  return page;
}

async function login(page, id, pwd) {
  await page.goto(BASE + "/mobile/login", { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await page.locator('input[placeholder="S000001"]').first().fill(id);
  await page.locator('input[type="password"]').first().fill(pwd);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForTimeout(1900);
}

async function sheet(browser, shots, outName) {
  const W = 390;
  const H = 844;
  const cols = Math.min(shots.length, 4);
  const rows = Math.ceil(shots.length / cols);
  const canvas = sharp({
    create: {
      width: W * cols + (cols + 1) * 10,
      height: H * rows + (rows + 1) * 10,
      channels: 3,
      background: { r: 205, g: 205, b: 205 },
    },
  });
  const composites = shots.map((s, i) => ({
    input: s.buf,
    left: 10 + (i % cols) * (W + 10),
    top: 10 + Math.floor(i / cols) * (H + 10),
  }));
  await canvas.composite(composites).png().toFile("shots/" + outName + ".png");
  console.log("saved shots/" + outName + ".png");
}

async function main() {
  const [, , cmd = "shot", ...args] = process.argv;

  if (cmd === "shot") {
    const targetPath = args[0] ?? "/mobile";
    const outName = args[1] ?? "shot";
    const browser = await chromium.launch();
    const page = await newPage(browser, { scale: 2 });
    await page.goto(BASE + targetPath, { waitUntil: "networkidle" });
    await page.waitForTimeout(1600);
    await page.screenshot({ path: "shots/" + outName + ".png" });
    console.log("saved shots/" + outName + ".png");
    await browser.close();
    return;
  }

  if (cmd === "pages") {
    const [, , outName = "sheet", ...paths] = args;
    const browser = await chromium.launch();
    const page = await newPage(browser);
    const shots = [];
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: "networkidle" });
      await page.waitForTimeout(1600);
      shots.push({ p, buf: await page.screenshot() });
      console.log("shot", p);
    }
    await sheet(browser, shots, outName);
    await browser.close();
    return;
  }

  if (cmd === "auth") {
    const [, , outName = "sheet", cred = "S000199:RucDemo!2026", ...paths] = args;
    const browser = await chromium.launch();
    const page = await newPage(browser);
    const [id, pwd] = cred.split(":");
    await login(page, id, pwd);
    const shots = [];
    for (const p of paths) {
      await page.goto(BASE + p, { waitUntil: "networkidle" });
      await page.waitForTimeout(1600);
      shots.push({ p, buf: await page.screenshot() });
      console.log("shot", p);
    }
    await sheet(browser, shots, outName);
    await browser.close();
    return;
  }

  /* 测量某个区块的盒子，用于排查重叠 */
  if (cmd === "measure") {
    const [, , targetPath = "/mobile", expr = ""] = args;
    const browser = await chromium.launch();
    const page = await newPage(browser, { scale: 2 });
    await page.goto(BASE + targetPath, { waitUntil: "networkidle" });
    await page.waitForTimeout(1600);
    const out = await page.evaluate((e) => {
      const fn = new Function("return (" + e + ")")();
      return fn();
    }, expr);
    console.log(JSON.stringify(out, null, 2));
    await browser.close();
    return;
  }
}

main();
