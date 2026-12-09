/**
 * 生成缺失的 filter-red.png（筛选激活态的红色漏斗）
 *
 * 现状：hall 页在有筛选时引用 /images/icons/filter-red.png，
 *      但 icons 目录里只有 filter / filter-dark / filter-gray /
 *      filter-mid / filter-white，导致漏斗图标加载失败。
 *
 * 做法：把 filter.png（真正的红色版）另存为 filter-red.png。
 * 注意：filter-mid / filter-gray 都是灰色，不能用。
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ICONS = path.resolve(__dirname, "../miniprogram/images/icons");

(async () => {
  const src = path.join(ICONS, "filter.png");
  const dst = path.join(ICONS, "filter-red.png");

  /* 始终重新生成 —— 旧版本曾错误地从灰色 filter-mid 生成 */
  await sharp(src).png().toFile(dst);
  console.log("已生成 miniprogram/images/icons/filter-red.png");
})();
