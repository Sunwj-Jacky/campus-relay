/**
 * 网页版手机端 ↔ 小程序：逐页结构化对比
 * ------------------------------------------------------------
 * 对每个页面抽取「可见文字块 + 位置 + 字号」，按顺序比对，
 * 输出网页有而小程序没有 / 小程序有而网页没有的差异。
 *
 * 用法：node scripts/diff-web-mp.cjs [页面...]
 */
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(__dirname, "..");
const SHOTS = path.join(ROOT, "shots", "mp-preview");

const WEB = {
  home: "/mobile",
  orders: "/mobile/orders",
  hall: "/mobile/hall",
  publish: "/mobile/publish",
  login: "/mobile/login",
  mine: "/mobile/account",
  messages: "/mobile/messages",
};

/** 抽页面上所有可见的文字块 */
async function extract(page) {
  return page.evaluate(() => {
    const out = [];
    const walk = (el) => {
      for (const c of el.children) {
        const tag = c.tagName.toLowerCase();
        if (tag === "script" || tag === "style") continue;
        const own = [...c.childNodes]
          .filter((n) => n.nodeType === 3)
          .map((n) => n.textContent.trim())
          .join("")
          .trim();
        const r = c.getBoundingClientRect();
        const cs = getComputedStyle(c);
        const visible =
          cs.display !== "none" &&
          cs.visibility !== "hidden" &&
          Number(cs.opacity) > 0.05 &&
          r.width > 0 &&
          r.height > 0;
        if (own && visible) {
          out.push({
            text: own.replace(/\s+/g, " ").slice(0, 40),
            x: Math.round(r.left),
            y: Math.round(r.top + window.scrollY),
            w: Math.round(r.width),
            h: Math.round(r.height),
            fs: Math.round(parseFloat(cs.fontSize)),
          });
        }
        walk(c);
      }
    };
    walk(document.body);
    return out;
  });
}

/** 文字归一化：去掉空白差异，方便比对 */
const norm = (s) =>
  s
    .replace(/[\s\u3000]/g, "")
    .replace(/[（(]/g, "(")
    .replace(/[）)]/g, ")")
    .replace(/[：:]/g, ":")
    .replace(/[，,]/g, ",")
    .replace(/[、]/g, ",")
    .replace(/[。.]/g, ".")
    .replace(/[？?]/g, "?")
    .replace(/[！!]/g, "!")
    .replace(/[「」【】《》"'"']/g, "")
    .toLowerCase();

async function main() {
  const wanted = process.argv.slice(2);
  const list = wanted.length ? wanted : Object.keys(WEB);
  const browser = await chromium.launch();
  const web = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mp = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  let totalDiff = 0;
  for (const name of list) {
    const webPath = WEB[name];
    if (!webPath) continue;
    const mpFile = path.join(SHOTS, `${name}.html`);
    if (!fs.existsSync(mpFile)) {
      console.log(`\n=== ${name} ===  缺少小程序预览`);
      continue;
    }

    await web.goto("http://localhost:3010" + webPath, { waitUntil: "networkidle" });
    await web.waitForTimeout(900);
    const webItems = await extract(web);

    await mp.goto("file:///" + mpFile.replace(/\\/g, "/"), { waitUntil: "networkidle" });
    await mp.waitForTimeout(300);
    const mpItems = await extract(mp);

    const webSet = new Map();
    for (const it of webItems) {
      const k = norm(it.text);
      if (!webSet.has(k)) webSet.set(k, it);
    }
    const mpSet = new Map();
    for (const it of mpItems) {
      const k = norm(it.text);
      if (!mpSet.has(k)) mpSet.set(k, it);
    }

    const onlyWeb = [...webSet.keys()].filter((k) => !mpSet.has(k));
    const onlyMp = [...mpSet.keys()].filter((k) => !webSet.has(k));
    /* 字号差异（同一个文字，网页 12px、小程序 11px 之类） */
    const fsDiff = [];
    for (const [k, wi] of webSet) {
      const mi = mpSet.get(k);
      if (mi && Math.abs(mi.fs - wi.fs) >= 1) fsDiff.push(`${wi.text}：网页 ${wi.fs}px / 小程序 ${mi.fs}px`);
    }

    if (!onlyWeb.length && !onlyMp.length && !fsDiff.length) {
      console.log(`\n=== ${name} ===  ✅ 完全一致（${webItems.length} 个文字块）`);
      continue;
    }
    totalDiff += onlyWeb.length + onlyMp.length + fsDiff.length;
    console.log(`\n=== ${name} ===  差异 ${onlyWeb.length + onlyMp.length + fsDiff.length} 处`);
    if (onlyWeb.length) {
      console.log("  只有网页版有：");
      for (const k of onlyWeb) console.log("    · " + webSet.get(k).text);
    }
    if (onlyMp.length) {
      console.log("  只有小程序有：");
      for (const k of onlyMp) console.log("    · " + mpSet.get(k).text);
    }
    if (fsDiff.length) {
      console.log("  字号不一致：");
      for (const d of fsDiff) console.log("    · " + d);
    }
  }

  await browser.close();
  console.log(totalDiff ? `\n合计 ${totalDiff} 处差异` : "\n全部页面一致");
}

main();
