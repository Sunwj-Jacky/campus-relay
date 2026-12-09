/**
 * 自定义 tabBar
 * ------------------------------------------------------------
 * 四栏：发任务 / 接任务 / 订单 / 我的
 * （与 Web 手机端 shell.tsx 的 TABS 完全一致）
 *
 * 使用 custom tabBar 的原因：
 *   · 需要在「我的」栏显示未读消息角标
 *   · 需要精确匹配小程序风格的按压反馈
 */
Component({
    data: {
        selected: 0,
        list: [
            { pagePath: "/pages/index/index", text: "发任务", icon: "home" },
            { pagePath: "/pages/hall/hall", text: "接任务", icon: "pin" },
            { pagePath: "/pages/orders/orders", text: "订单", icon: "list" },
            { pagePath: "/pages/mine/mine", text: "我的", icon: "user" },
        ],
    },
    lifetimes: {
        attached() {
            this.syncSelected();
        },
    },
    pageLifetimes: {
        /**
         * 每次页面显示都要重新对齐选中态。
         *
         * 自定义 tabBar 的组件实例在 wx.switchTab 时是**复用**的，
         * 不会重新 attached —— 只在 attached 里同步的话，
         * 「从别的页面代码里 wx.switchTab 过去」（例如首页点「去接任务」
         * 跳到大厅、订单页点「去接任务」）就会让图标颜色停留在旧页面，
         * 和当前页面对不上。
         * pageLifetimes.show 每次切页都会触发，这里才是可靠的同步点。
         */
        show() {
            this.syncSelected();
        },
    },
    methods: {
        /** 根据当前路由同步选中态 */
        syncSelected() {
            const pages = getCurrentPages();
            if (!pages.length)
                return;
            const route = pages[pages.length - 1].route;
            const idx = this.data.list.findIndex((t) => t.pagePath === "/" + route);
            if (idx >= 0 && idx !== this.data.selected) {
                this.setData({ selected: idx });
            }
        },
        onTap(e) {
            const idx = Number(e.currentTarget.dataset.index);
            const item = this.data.list[idx];
            if (!item)
                return;
            /* 以「当前路由」判断，而不是 data.selected —— 后者的高亮
               一旦和真实页面错位，靠它做 early-return 会越点越错。
               已经在目标页：只把高亮对齐，不重复 switchTab。 */
            const pages = getCurrentPages();
            const route = pages.length ? "/" + pages[pages.length - 1].route : "";
            if (route === item.pagePath) {
                this.syncSelected();
                return;
            }
            /* 先点亮目标 Tab，点击反馈立即生效；切换结果再校正一次 */
            this.setData({ selected: idx });
            wx.switchTab({
                url: item.pagePath,
                success: () => {
                    this.syncSelected();
                },
                fail: () => {
                    /* 切换失败时按真实页面重新对齐，避免颜色停在错误的位置 */
                    this.syncSelected();
                },
            });
        },
    },
});
