/**
 * 从 Web 端 policy-content.ts 生成小程序用的 policy.js
 * ------------------------------------------------------------
 * 目的：规则文案在小程序与网页端**保持完全一致**，
 *       避免两边说法不一（这是上线前审核的重点）。
 *
 * 用法：node scripts/build-mp-policy.js
 */

const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src/lib/policy-content.ts");
const DEST = path.join(ROOT, "miniprogram/utils/policy.js");

/** 用 TypeScript 编译器把 TS 转成 CommonJS */
function transpile(file) {
  const source = fs.readFileSync(file, "utf8");
  const out = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2019,
    },
    fileName: file,
  });
  return out.outputText;
}

const js = transpile(SRC);

/* 在沙箱里执行，取出需要的导出 */
const sandbox = { exports: {} };
const fn = new Function("module", "exports", "require", js);
fn(sandbox, sandbox.exports, require);
const doc = sandbox.exports;

/* 只保留小程序需要的文档，减少包体积 */
const WANTED = ["SCORING", "APPEALS", "REPUTATION", "PRIVACY", "TERMS", "HOME_RULES_DOC"];
const picked = {};
WANTED.forEach((k) => {
  if (doc[k]) picked[k] = doc[k];
});

const out = `/**
 * 平台规则文案 —— 由 scripts/build-mp-policy.cjs 从 src/lib/policy-content.ts 生成
 * ------------------------------------------------------------
 * 请勿手工编辑；改动源文件后重新运行该脚本。
 * 这样小程序与网页端的规则表述始终一致。
 * 模块格式：CommonJS（微信小程序规范）
 */

const POLICY_DOCS = ${JSON.stringify(picked, null, 1)};

/** 规则文档的目录 */
const POLICY_LIST = [
  { key: "HOME_RULES_DOC", label: "平台规则", en: "Guidelines" },
  { key: "SCORING", label: "计分标准", en: "Scoring" },
  { key: "APPEALS", label: "申诉流程", en: "Appeals" },
  { key: "REPUTATION", label: "信誉分说明", en: "Reputation" },
  { key: "TERMS", label: "使用条款", en: "Terms" },
  { key: "PRIVACY", label: "隐私政策", en: "Privacy" },
];

/** 首页展示的核心规则 */
const HOME_RULES = ${JSON.stringify(doc.HOME_RULES || [])};

/** 首页规则摘要 */
const HOME_RULES_SUMMARY = ${JSON.stringify(doc.HOME_RULES_SUMMARY || [])};

/** 使用条款摘要 */
const TERMS_SUMMARY = ${JSON.stringify(doc.TERMS_SUMMARY || [])};

module.exports = {
  POLICY_DOCS: POLICY_DOCS,
  POLICY_LIST: POLICY_LIST,
  HOME_RULES: HOME_RULES,
  HOME_RULES_SUMMARY: HOME_RULES_SUMMARY,
  TERMS_SUMMARY: TERMS_SUMMARY,
};
`;

fs.writeFileSync(DEST, out, "utf8");
console.log("生成:", path.relative(ROOT, DEST), (out.length / 1024).toFixed(1) + "KB");
console.log("  文档:", WANTED.filter((k) => picked[k]).join(", "));
console.log("  首页规则:", (doc.HOME_RULES || []).length, "条");
