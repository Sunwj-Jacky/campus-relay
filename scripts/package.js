/**
 * 打包脚本 —— 生成可以发给同学的交付包。
 *
 * 产出两个 zip：
 *
 *   1. campus-relay-source.zip
 *      完整源码 + 数据 + package.json。
 *      同学解压后 npm install && npm run dev 即可运行。
 *
 *   2. campus-relay-runtime.zip
 *      预构建好的 .next + 生产依赖 + 源码。
 *      同学解压后 npm start 即可运行，无需 npm install、无需联网。
 *
 * 用法：node scripts/package.js
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const STAGE = path.join(DIST, "_stage");
const NAME = "campus-relay";

/* ---------- 工具 ---------- */

function rimraf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(from, to, filter) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      copyDir(s, d, filter);
    } else if (entry.isFile()) {
      if (filter && !filter(s)) continue;
      fs.copyFileSync(s, d);
    }
  }
}

function zip(srcDir, outFile) {
  if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  if (process.platform === "win32") {
    execFileSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        `Compress-Archive -Path '${srcDir}\\*' -DestinationPath '${outFile}' -Force`,
      ],
      { stdio: "inherit" },
    );
  } else {
    execFileSync("zip", ["-rq", outFile, "."], { cwd: srcDir, stdio: "inherit" });
  }
}

function dirSize(p) {
  let total = 0;
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const f = path.join(p, e.name);
    total += e.isDirectory() ? dirSize(f) : fs.statSync(f).size;
  }
  return total;
}

function mb(bytes) {
  return (bytes / 1024 / 1024).toFixed(1);
}

/* ---------- 源码包 ---------- */

function buildSourcePackage() {
  const stage = path.join(STAGE, `${NAME}-source`);
  rimraf(stage);
  fs.mkdirSync(stage, { recursive: true });

  const include = [
    "src",
    "public",
    "scripts",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "next.config.ts",
    "eslint.config.mjs",
    "next-env.d.ts",
    "README.md",
    "AGENTS.md",
  ];

  for (const item of include) {
    const s = path.join(ROOT, item);
    if (!fs.existsSync(s)) continue;
    if (fs.statSync(s).isDirectory()) {
      copyDir(s, path.join(stage, item));
    } else {
      fs.copyFileSync(s, path.join(stage, item));
    }
  }

  const out = path.join(DIST, `${NAME}-source.zip`);
  zip(stage, out);
  return { out, size: fs.statSync(out).size };
}

/* ---------- 运行包（预构建，免安装） ---------- */

function buildRuntimePackage() {
  const stage = path.join(STAGE, `${NAME}-runtime`);
  rimraf(stage);
  fs.mkdirSync(stage, { recursive: true });

  /* 源码（运行时仍需要 src 里的路由与静态资源清单） */
  for (const item of ["src", "public", "package.json", "next.config.ts", "tsconfig.json"]) {
    const s = path.join(ROOT, item);
    if (!fs.existsSync(s)) continue;
    if (fs.statSync(s).isDirectory()) {
      copyDir(s, path.join(stage, item));
    } else {
      fs.copyFileSync(s, path.join(stage, item));
    }
  }

  /* 预构建产物 */
  const nextDir = path.join(ROOT, ".next");
  if (!fs.existsSync(nextDir)) {
    throw new Error("没有 .next 目录，请先执行 npm run build");
  }
  copyDir(nextDir, path.join(stage, ".next"));

  /* 生产依赖 */
  console.log("  正在复制生产依赖（npm install --omit=dev）…");
  const prodStage = path.join(stage, "node_modules");
  fs.mkdirSync(prodStage, { recursive: true });
  execFileSync("npm", ["install", "--omit=dev", "--no-audit", "--no-fund"], {
    cwd: stage,
    stdio: "ignore",
    shell: process.platform === "win32",
  });

  const out = path.join(DIST, `${NAME}-runtime.zip`);
  zip(stage, out);
  return { out, size: fs.statSync(out).size };
}

/* ---------- 主流程 ---------- */

console.log("正在准备打包…");
rimraf(STAGE);
fs.mkdirSync(DIST, { recursive: true });

console.log("\n[1/2] 生成源码包…");
const src = buildSourcePackage();
console.log(`  ✓ ${path.basename(src.out)}  (${mb(src.size)} MB)`);

console.log("\n[2/2] 生成运行包（免安装）…");
const run = buildRuntimePackage();
console.log(`  ✓ ${path.basename(run.out)}  (${mb(run.size)} MB)`);

rimraf(STAGE);

console.log("\n打包完成，产物在 dist/ 目录：");
console.log(`  · ${path.basename(src.out)} —— 源码版，同学执行 npm install && npm run dev`);
console.log(`  · ${path.basename(run.out)} —— 运行版，同学直接 npm start`);
