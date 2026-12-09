/**
 * 小程序入口
 * ------------------------------------------------------------
 * 启动时做四件事：
 *   1. 注册全局隐私授权监听（wx.onNeedPrivacyAuthorization）
 *   2. 读取登录态（session.js）
 *   3. 结算超时的订单（store-ops.refresh）
 *   4. 检查自定义 tabBar 的状态同步
 */

const store = require("./utils/store-ops");
const session = require("./utils/session");
const notifications = require("./utils/notifications");
const privacyGate = require("./utils/privacy-gate");
const navBar = require("./utils/nav-bar");

App({
  globalData: {
    /** 当前登录用户 */
    user: null,
    /** 用户档案表（学号 → { name, ... }） */
    profiles: {},
    /** 是否已完成隐私授权 */
    privacyReady: false,
    /** 导航栏尺寸（状态栏 / 胶囊按钮 / 导航条高度） */
    nav: navBar.metrics(),
  },

  onLaunch() {
    /* 隐私授权全局监听 —— 平台侧触发时由当前页面弹窗 */
    privacyGate.installGlobalListener();

    const user = session.getSession();
    this.globalData.user = user || null;

    /* 结算超时订单并检查临近提醒 */
    try {
      store.refresh();
    } catch (e) {
      console.warn("[app] 初始化结算失败", e);
    }

    /* 隐私授权状态：只查询，不弹窗（最小必要原则） */
    wx.getPrivacySetting({
      success: (res) => {
        this.globalData.privacyReady = !res.needAuthorization;
      },
      fail: () => {
        this.globalData.privacyReady = false;
      },
    });

    /* 导航栏尺寸（不同机型 / 转屏可能变化） */
    this.refreshNav();
  },

  onShow() {
    /* 每次回到前台刷新一次数据 */
    try {
      store.refresh();
    } catch (e) {
      /* ignore */
    }
    this.refreshNav();
  },

  /** 重算导航栏尺寸（状态栏 + 胶囊按钮） */
  refreshNav() {
    this.globalData.nav = navBar.metrics();
  },

  /** 未读通知数（供 tabBar 角标使用） */
  unreadCount() {
    const user = this.globalData.user;
    if (!user) return 0;
    return notifications.unreadCount(user.id);
  },
});
