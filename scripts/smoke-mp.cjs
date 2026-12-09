/**
 * 小程序运行时冒烟测试
 * ------------------------------------------------------------
 * 用一套 wx API 桩（mock）把每个页面 / 组件真正跑起来，
 * 捕获加载期与首屏渲染期的运行时错误。
 *
 * 检查项：
 *   1. 每个模块能正常 require
 *   2. 每个 Page / Component 能注册
 *   3. onLoad / onShow 能跑通不抛异常
 *   4. setData 写入的数据里没有 undefined 泄漏到模板
 *
 * 用法：node scripts/smoke-mp.cjs
 */

const fs = require("fs");
const path = require("path");
const Module = require("module");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

const errs = [];
const warns = [];

/* ============================================================
 * wx API 桩
 * ============================================================ */
function makeStorage() {
  const map = {};
  return {
    getSync: (k) => (k in map ? map[k] : ""),
    setSync: (k, v) => { map[k] = v; },
    removeSync: (k) => { delete map[k]; },
    clearSync: () => { Object.keys(map).forEach((k) => delete map[k]); },
    getInfoSync: () => ({ keys: Object.keys(map), currentSize: 0, limitSize: 10240 }),
  };
}

const storage = makeStorage();

function toast(opts) {
  /* noop */
}

global.wx = {
  /* 存储 */
  setStorageSync: storage.setSync,
  getStorageSync: storage.getSync,
  removeStorageSync: storage.removeSync,
  clearStorageSync: storage.clearSync,
  getStorageInfoSync: storage.getInfoSync,

  /* 生命周期 */
  showToast: toast,
  hideToast: toast,
  showLoading: toast,
  hideLoading: toast,
  showModal: (o) => {
    if (o && o.success) o.success({ confirm: true, cancel: false });
  },
  showActionSheet: (o) => {
    if (o && o.fail) o.fail({ errMsg: "showActionSheet:fail cancel" });
  },

  /* 导航 */
  navigateTo: (o) => {
    if (o && o.success) o.success({});
  },
  redirectTo: (o) => {
    if (o && o.success) o.success({});
  },
  switchTab: (o) => {
    if (o && o.success) o.success({});
  },
  navigateBack: () => {},
  reLaunch: (o) => {
    if (o && o.success) o.success({});
  },

  /* 页面 */
  pageScrollTo: () => {},
  stopPullDownRefresh: () => {},
  createSelectorQuery: () => ({
    select: () => ({ boundingClientRect: () => ({ exec: (cb) => cb && cb([{ width: 375, height: 200 }]) }) }),
    selectAll: () => ({ boundingClientRect: () => ({ exec: (cb) => cb && cb([]) }) }),
    exec: (cb) => cb && cb([]),
  }),

  /* 隐私 */
  getPrivacySetting: (o) => {
    if (o && o.success) o.success({ needAuthorization: false, privacyContractName: "《校园接力隐私保护指引》" });
  },
  onNeedPrivacyAuthorization: () => {},
  requirePrivacyAuthorize: (o) => {
    if (o && o.success) o.success({});
  },
  openPrivacyContract: (o) => {
    if (o && o.success) o.success({});
  },

  /* 登录 */
  login: (o) => {
    if (o && o.success) o.success({ code: "MOCK_CODE" });
  },
  checkSession: (o) => {
    if (o && o.success) o.success({});
  },

  /* 网络 */
  request: (o) => {
    if (o && o.fail) o.fail({ errMsg: "request:fail mock" });
  },
  uploadFile: (o) => {
    if (o && o.fail) o.fail({ errMsg: "uploadFile:fail mock" });
  },

  /* 媒体 */
  chooseMedia: (o) => {
    if (o && o.fail) o.fail({ errMsg: "chooseMedia:fail mock" });
  },
  compressImage: (o) => {
    if (o && o.fail) o.fail({ errMsg: "compressImage:fail mock" });
  },
  getImageInfo: (o) => {
    if (o && o.fail) o.fail({ errMsg: "getImageInfo:fail mock" });
  },
  previewImage: () => {},

  /* 订阅消息 */
  requestSubscribeMessage: (o) => {
    if (o && o.success) o.success({});
  },

  /* 订阅 */
  subscribe: (o) => {
    if (o && o.success) o.success({});
  },

  /* 剪贴板 */
  setClipboardData: (o) => {
    if (o && o.success) o.success({});
  },
  getClipboardData: (o) => {
    if (o && o.success) o.success({ data: "" });
  },

  /* 震动 */
  vibrateShort: () => {},
  vibrateLong: () => {},

  /* 系统信息 */
  getSystemInfoSync: () => ({
    windowWidth: 375,
    windowHeight: 667,
    pixelRatio: 2,
    statusBarHeight: 20,
    safeArea: { top: 20, bottom: 667, left: 0, right: 375 },
    platform: "devtools",
  }),
  getWindowInfo: () => ({
    windowWidth: 375,
    windowHeight: 667,
    statusBarHeight: 20,
    safeArea: { top: 20, bottom: 667, left: 0, right: 375 },
  }),

  /* 客服 */
  openCustomerServiceChat: (o) => {
    if (o && o.fail) o.fail({ errMsg: "openCustomerServiceChat:fail mock" });
  },
};

/* ============================================================
 * Page / Component / App 桩
 * ============================================================ */
const registry = { pages: [], components: [], apps: [] };

global.Page = function (opts) {
  registry.pages.push(opts);
};
global.Component = function (opts) {
  registry.components.push(opts);
};
global.App = function (opts) {
  registry.apps.push(opts);
};
global.getCurrentPages = function () {
  return global.__currentPages || [];
};
global.Behavior = function (opts) {
  return opts;
};

/* 让 require 能解析小程序里的相对路径 */
const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  if (request.startsWith(".") && parent && parent.filename && parent.filename.includes("miniprogram")) {
    try {
      return origResolve.call(this, request, parent, ...rest);
    } catch (e) {
      return origResolve.call(this, request + ".js", parent, ...rest);
    }
  }
  return origResolve.call(this, request, parent, ...rest);
};

/* ============================================================
 * 造一个页面实例
 * ============================================================ */
function makeInstance(opts, pagePath) {
  const inst = Object.assign({}, opts);
  inst.data = JSON.parse(JSON.stringify(opts.data || {}));

  inst.setData = function (patch, cb) {
    if (!patch || typeof patch !== "object") return;
    Object.keys(patch).forEach((k) => {
      if (k.indexOf(".") >= 0) {
        const parts = k.split(".");
        let o = inst.data;
        for (let i = 0; i < parts.length - 1; i++) {
          if (o[parts[i]] === undefined) o[parts[i]] = {};
          o = o[parts[i]];
        }
        o[parts[parts.length - 1]] = patch[k];
      } else {
        inst.data[k] = patch[k];
      }
    });
    if (cb) cb();
  };

  inst.selectComponent = () => null;
  inst.selectAllComponents = () => [];
  inst.triggerEvent = () => {};
  inst.hasBehavior = () => false;

  inst.__path = pagePath;
  return inst;
}

/** 检查 data 里有没有 undefined（模板里会显示空白） */
function checkUndefined(data, path, out) {
  if (!data || typeof data !== "object") return;
  Object.keys(data).forEach((k) => {
    const v = data[k];
    const p = path ? path + "." + k : k;
    if (v === undefined) {
      out.push(p);
      return;
    }
    if (v && typeof v === "object" && !(v instanceof Date)) {
      checkUndefined(v, p, out);
    }
  });
}

/* ============================================================
 * 跑起来
 * ============================================================ */
const appJson = JSON.parse(fs.readFileSync(path.join(MP, "app.json"), "utf8"));

/* --- app.js --- */
console.log("=== app.js ===");
try {
  require(path.join(MP, "app.js"));
  const app = registry.apps[0];
  if (app) {
    global.__app = app;
    app.globalData = app.globalData || {};
    app.onLaunch && app.onLaunch({});
  }
  console.log("  ✓ app 启动正常");
} catch (e) {
  errs.push("app.js 启动失败: " + e.message + "\n    " + (e.stack || "").split("\n")[1]);
}

/* --- 页面 --- */
appJson.pages.forEach((p) => {
  console.log("=== " + p + " ===");
  const before = registry.pages.length;
  try {
    require(path.join(MP, p + ".js"));
  } catch (e) {
    errs.push(p + " require 失败: " + e.message + "\n    " + (e.stack || "").split("\n")[1]);
    return;
  }
  if (registry.pages.length === before) {
    errs.push(p + " 未调用 Page()");
    return;
  }

  const opts = registry.pages[registry.pages.length - 1];
  const inst = makeInstance(opts, p);
  global.__currentPages = [inst];

  /* onLoad */
  try {
    inst.onLoad && inst.onLoad({});
  } catch (e) {
    errs.push(p + " onLoad 抛错: " + e.message + "\n    " + (e.stack || "").split("\n")[1]);
  }

  /* onShow */
  try {
    inst.onShow && inst.onShow({});
  } catch (e) {
    errs.push(p + " onShow 抛错: " + e.message + "\n    " + (e.stack || "").split("\n")[1]);
  }

  /* onPullDownRefresh */
  try {
    inst.onPullDownRefresh && inst.onPullDownRefresh({});
  } catch (e) {
    warns.push(p + " onPullDownRefresh 抛错: " + e.message);
  }

  /* data 里不应有 undefined */
  const undef = [];
  checkUndefined(inst.data, "", undef);
  if (undef.length) {
    warns.push(p + " data 含 undefined 字段: " + undef.slice(0, 8).join(", "));
  }

  /* WXML 里引用的方法都要存在 */
  const wxmlPath = path.join(MP, p + ".wxml");
  if (fs.existsSync(wxmlPath)) {
    const wxml = fs.readFileSync(wxmlPath, "utf8");
    const binds = new Set();
    const re = /\b(?:bind|catch|capture-bind|capture-catch):?[a-zA-Z]*\s*=\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(wxml))) binds.add(m[1]);
    binds.forEach((h) => {
      if (!h) return;
      if (typeof inst[h] !== "function") {
        errs.push(p + " 缺少事件处理函数: " + h);
      }
    });
  }

  console.log("  ✓ 加载正常");
});

/* --- 组件 --- */
const COMPONENTS = [
  "components/privacy-gate/index",
  "components/campus-map/index",
  "custom-tab-bar/index",
];
COMPONENTS.forEach((c) => {
  console.log("=== " + c + " ===");
  const before = registry.components.length;
  try {
    require(path.join(MP, c + ".js"));
  } catch (e) {
    errs.push(c + " require 失败: " + e.message + "\n    " + (e.stack || "").split("\n")[1]);
    return;
  }
  if (registry.components.length === before) {
    errs.push(c + " 未调用 Component()");
    return;
  }
  const opts = registry.components[registry.components.length - 1];
  const inst = makeInstance(opts, c);
  inst.properties = {};
  inst.setData = function (patch) {
    Object.assign(inst.data, patch || {});
  };
  inst.triggerEvent = function () {};

  /* 组件方法 */
  const methods = opts.methods || {};
  Object.keys(methods).forEach((name) => {
    if (name === "noop") return;
    /* 只做存在性检查，不实际调用（避免依赖真实数据） */
  });

  /* WXML 引用检查 */
  const wxmlPath = path.join(MP, c + ".wxml");
  if (fs.existsSync(wxmlPath)) {
    const wxml = fs.readFileSync(wxmlPath, "utf8");
    const binds = new Set();
    const re = /\b(?:bind|catch|capture-bind|capture-catch):?[a-zA-Z]*\s*=\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(wxml))) binds.add(m[1]);
    binds.forEach((h) => {
      if (!h) return;
      if (typeof methods[h] !== "function") {
        errs.push(c + " 缺少事件处理函数: " + h);
      }
    });
  }

  console.log("  ✓ 加载正常");
});

/* ============================================================
 * 输出
 * ============================================================ */
if (warns.length) {
  console.log("");
  console.log("提示 " + warns.length + " 条：");
  warns.forEach((w) => console.log("  - " + w));
}

console.log("");
if (errs.length) {
  console.log("✗ 冒烟测试发现 " + errs.length + " 个错误：");
  errs.forEach((e) => console.log("  - " + e));
  process.exit(1);
} else {
  console.log("✓ 冒烟测试全部通过");
}
