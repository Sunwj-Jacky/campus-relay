/**
 * 给小程序静态预览页截图
 * 用法：node scripts/shot-mp-preview.cjs index orders publish
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

(async () => {
  const names = process.argv.slice(2);
  const list = names.length
    ? names
    : fs
        .readdirSync(path.resolve(__dirname, "../shots/mp-preview"))
        .filter((f) => f.endsWith(".html") && f !== "index.html")
        .map((f) => f.replace(/\.html$/, ""));

  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
  });

  for (const name of list) {
    const file =
      "file:///" +
      path.resolve(__dirname, `../shots/mp-preview/${name}.html`).replace(/\\/g, "/");
    await page.goto(file, { waitUntil: "networkidle" });
    await page.waitForTimeout(350);
    /* 只截手机可视区（844px 高），和真机一致；
       fullPage 会把固定定位的底部操作栏留在原处，看不出来 */
    await page.screenshot({ path: `shots/mp-preview/${name}.png` });
    console.log("saved shots/mp-preview/" + name + ".png");
  }
  await browser.close();
})();
