/**
 * 把「网页版手机端」和「小程序预览」并排拼成一张对比图
 * 用法：node scripts/compare-web-mp.cjs home orders hall
 */
const { chromium } = require("playwright");
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const WEB = {
  home: "/mobile",
  orders: "/mobile/orders",
  hall: "/mobile/hall",
  publish: "/mobile/publish",
  login: "/mobile/login",
  mine: "/mobile/account",
};

(async () => {
  const names = process.argv.slice(2);
  const list = names.length ? names : Object.keys(WEB);

  const browser = await chromium.launch();

  for (const name of list) {
    const webPath = WEB[name];
    if (!webPath) continue;

    /* --- 网页版 --- */
    const wp = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    await wp.goto("http://localhost:3010" + webPath, { waitUntil: "networkidle" });
    await wp.waitForTimeout(1400);
    const webBuf = await wp.screenshot();
    await wp.close();

    /* --- 小程序预览 --- */
    const mpFile = path.resolve(
      __dirname,
      `../shots/mp-preview/${name === "home" ? "home" : name}.png`,
    );
    if (!fs.existsSync(mpFile)) {
      console.log("跳过（缺小程序预览）:", name);
      continue;
    }
    const mpBuf = fs.readFileSync(mpFile);

    const webMeta = await sharp(webBuf).metadata();
    const mpMeta = await sharp(mpBuf).metadata();
    const H = Math.max(webMeta.height, mpMeta.height);

    const out = await sharp({
      create: {
        width: webMeta.width + mpMeta.width + 30,
        height: H,
        channels: 3,
        background: "#dfe3e8",
      },
    })
      .composite([
        { input: webBuf, left: 0, top: 0 },
        { input: mpBuf, left: webMeta.width + 30, top: 0 },
      ])
      .png()
      .toBuffer();

    const outPath = path.resolve(__dirname, `../shots/compare-${name}.png`);
    fs.writeFileSync(outPath, out);
    console.log("saved shots/compare-" + name + ".png   (左=网页版 右=小程序)");
  }

  await browser.close();
})();
