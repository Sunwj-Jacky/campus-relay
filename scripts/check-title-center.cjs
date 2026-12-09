/**
 * 顶栏标题居中回归检查
 * ------------------------------------------------------------
 * 验证所有带顶栏标题的小程序页面，标题是否真的落在屏幕中线上。
 * 微信小程序右上角有胶囊按钮，标题若用 padding / margin 补偿很容易偏，
 * 这里用无头浏览器渲染静态预览，量出标题中心与屏幕中心的偏差。
 *
 * 用法：node scripts/check-title-center.cjs
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const PAGES = [
  "messages", "login", "publish", "order-detail", "wallet", "settings",
  "rules", "service", "profile", "credit", "contact", "appeal",
  "home", "hall", "orders", "mine",
];

const TITLE_SELECTORS = [
  ".m-topbar-title",
  ".home-nav-title",
  ".hall-nav-title",
  ".ord-nav-title",
  ".mine-nav-title",
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  let failed = 0;
  for (const name of PAGES) {
    const file = path.resolve(__dirname, `../shots/mp-preview/${name}.html`);
    if (!fs.existsSync(file)) {
      console.log(`!! ${name.padEnd(13)} 缺少静态预览，跳过`);
      failed++;
      continue;
    }
    await page.goto("file:///" + file.replace(/\\/g, "/"), { waitUntil: "networkidle" });
    const r = await page.evaluate((sels) => {
      for (const s of sels) {
        const el = document.querySelector(s);
        if (el) {
          const rc = el.getBoundingClientRect();
          return { c: Math.round((rc.left + rc.right) / 2), text: el.textContent.trim(), sel: s };
        }
      }
      return null;
    }, TITLE_SELECTORS);
    if (!r) {
      console.log(`!! ${name.padEnd(13)} 没有找到标题元素`);
      failed++;
      continue;
    }
    const delta = r.c - 195;
    const ok = Math.abs(delta) <= 2;
    if (!ok) failed++;
    console.log(
      `${ok ? "OK" : "!!"} ${name.padEnd(13)} ${r.sel.padEnd(18)} center=${String(r.c).padStart(4)} delta=${String(delta).padStart(4)}  "${r.text}"`,
    );
  }
  await browser.close();

  if (failed > 0) {
    console.error(`\n标题居中检查未通过：${failed} 个页面异常`);
    process.exit(1);
  }
  console.log(`\n标题居中检查通过：${PAGES.length} 个页面全部居中`);
})();
