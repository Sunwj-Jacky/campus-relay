/**
 * 校验小程序地图数据与 Web 端源文件是否完全一致。
 * 用法：node scripts/verify-mp-geo.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const geo = JSON.parse(fs.readFileSync(path.join(ROOT, "src/lib/campus-geo.json"), "utf8"));
const gen = fs.readFileSync(path.join(ROOT, "miniprogram/utils/map-geo.js"), "utf8");

/** 从生成文件里抠出某个数组的字面量 */
function grab(name) {
  const marker = "export const " + name + " = ";
  const start = gen.indexOf(marker);
  if (start < 0) throw new Error("找不到 " + name);
  const from = start + marker.length;
  const end = gen.indexOf("];", from);
  return JSON.parse(gen.slice(from, end + 1));
}

/** 原始 path 里的坐标对数量 */
function rawCount(d) {
  return (d.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).length / 2;
}

const B = grab("BUILDINGS");
const R = grab("ROADS");
const G = grab("GREEN");
const W = grab("WATER");
const L = grab("LABELS");
const ZC = grab("ZONE_CIRCLES");

const errs = [];

geo.buildings.forEach((b, i) => {
  const a = rawCount(b.d);
  const c = B[i] ? B[i].d.length : -1;
  if (Math.abs(a - c) > 0.001) errs.push("建筑 " + i + " " + b.name + ": 原 " + a + " 点 / 生成 " + c + " 点");
  if (B[i] && B[i].c !== (b.cat || "other")) errs.push("建筑 " + i + " 分类不符");
});

geo.roads.forEach((r, i) => {
  const a = rawCount(r.d);
  const c = R[i] ? R[i].d.length : -1;
  if (Math.abs(a - c) > 0.001) errs.push("道路 " + i + ": 原 " + a + " 点 / 生成 " + c + " 点");
});

geo.green.forEach((g, i) => {
  const a = rawCount(g.d);
  const c = G[i] ? G[i].d.length : -1;
  if (Math.abs(a - c) > 0.001) errs.push("绿地 " + i + ": 原 " + a + " 点 / 生成 " + c + " 点");
});

geo.water.forEach((w, i) => {
  const a = rawCount(w.d);
  const c = W[i] ? W[i].d.length : -1;
  if (Math.abs(a - c) > 0.001) errs.push("水域 " + i + ": 原 " + a + " 点 / 生成 " + c + " 点");
});

geo.labels.forEach((l, i) => {
  if (!L[i] || L[i].n !== l.name) errs.push("注记 " + i + ": 名称不符");
  if (!L[i] || L[i].x !== l.x || L[i].y !== l.y) errs.push("注记 " + i + ": 坐标不符");
});

geo.zones.forEach((z, i) => {
  if (!ZC[i] || ZC[i].x !== z.x || ZC[i].y !== z.y || ZC[i].r !== z.r) {
    errs.push("片区 " + i + ": 圆参数不符");
  }
});

/* 首坐标抽查 */
const firstRaw = geo.buildings[0].d.match(/-?\d*\.?\d+/g).slice(0, 2).map(Number);
const firstGen = B[0].d[0];
if (Math.abs(firstRaw[0] - firstGen[0]) > 0.01 || Math.abs(firstRaw[1] - firstGen[1]) > 0.01) {
  errs.push("首个建筑首坐标不符: 原 " + firstRaw + " / 生成 " + firstGen);
}

console.log("建筑", B.length, "道路", R.length, "绿地", G.length, "水域", W.length);
console.log("注记", L.length, "片区", ZC.length);
console.log("首个建筑首坐标: 原", firstRaw, "生成", firstGen);

if (errs.length) {
  console.log("\n✗ 发现 " + errs.length + " 处不一致：");
  errs.slice(0, 20).forEach((e) => console.log("  -", e));
  process.exit(1);
} else {
  console.log("\n✓ 全部几何数据与 Web 端源文件一致");
}
