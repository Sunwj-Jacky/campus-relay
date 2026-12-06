# 校园接力 Campus Relay

> A little help, one campus away.
> 人大中关村校区物品代领平台 —— 数据库系统概论期末大作业前端实现。

数据全部来自课程项目数据库 **`ruc_campus`**（17 张表），前端不生成任何虚构的地点或任务。

---

## 一、运行

```bash
npm install
npm run build
npm run start     # http://localhost:3000
```

开发模式 `npm run dev`。

---

## 二、数据来源与建模

### 2.1 数据库表 → 前端投影

ETL 脚本 `scripts/build_data.py` 直接读取课程交付的 CSV（`ruc_campus_mysql/csv/`），
按真实外键关系组装，输出到 `src/lib/data/*.json`。表与前端的对应关系：

| 数据库表 | 行数 | 前端投影 | 说明 |
| :--- | ---: | :--- | :--- |
| `Student` | 500 | `students.json` | 余额 / 冻结 / 信誉由账本聚合 |
| `Location` | 87 | `locations.json` | WGS84 经纬度 |
| `LocationAlias` | 102 | `locations.json[].aliases` | 地点别名，供搜索使用 |
| `Task` | 2000 | `tasks.json` | 7 种状态，严格对应 CHECK 约束 |
| `ItemPackage` | 2000 | `tasks.json[].packageName` | 与 Task 1:1 |
| `Item` | 3760 | `tasks.json[].items` | category 取真实枚举 |
| `Image` | 4627 | `items[].images` / `evidence` | PICKUP / DELIVERY 凭证 |
| `TaskAcceptance` | 2089 | `acceptances.json` | 5 种 end_type |
| `Review` | 1000 | `reviews.json` | GOOD / NEUTRAL / BAD |
| `CreditLedger` | 2635 | `credits.json` | 信誉分唯一权威来源 |
| `CurrencyLedger` | 5290 | `balances.json` | balance / frozen |
| `Appeal` | 80 | `appeals.json` | 4 种状态 |
| `Transaction` | 4030 | `transactions.json` | FREEZE / SETTLEMENT / REFUND |
| `Administrator` | 5 | `admins.json` | 管理台账号 |

### 2.2 重新生成数据

```bash
python scripts/build_data.py
```

脚本会按 `Location` 坐标划分 **6 个校园片区**（西区宿舍、明德教学、静园生活、
中北教学、东区生活、东门商务），每个片区覆盖真实地点并带地标名。

### 2.3 地图与坐标对齐

- 地点坐标来自数据库 `Location`（WGS84）。
- 建筑轮廓 / 道路 / 绿地来自 OpenStreetMap（ODbL），预投影后存于 `src/lib/campus-geo.json`。
- 两者使用同一套等距投影（`src/lib/campus.ts` 的 `project()`），画布 1000×700。
- 实测对齐误差：**中位数 7.1px ≈ 7.7m**，p90 14.5px，87 个地点全部落在画布内。

---

## 三、页面

| 路由 | 内容 | 主要数据表 |
| :--- | :--- | :--- |
| `/` | 首页：地图主视觉、滚动叙事、发现流 | Task / Location |
| `/hall` | 委托大厅：地图 + 票据列表双栏工作台 | Task / Location |
| `/order/[id]` | 委托详情：路线图、物品包、凭证 | Task / Item / Image / TaskAcceptance |
| `/publish` | 发布委托：四段式表单 + 实时委托单 | Location / Item |
| `/my-relay` | 我的接力：接单看板 | TaskAcceptance / Task |
| `/account` | 我的账户：钱包 / 信誉 / 资料 | CurrencyLedger / CreditLedger |
| `/admin` | 申诉管理台 | Appeal / Transaction / Administrator |
| `/login` `/register` | 登录注册 | Student |

---

## 四、设计语言

「校园地图 × 编辑部刊 × 包裹邮寄」——票据、邮戳、纸张质感、骑缝线撕口。
配色取自中国人民大学红与墨绿，低饱和、不刺眼；交互用弹簧曲线与滚动视差。

技术栈：Next.js 16（Turbopack、Cache Components）、React 19、Tailwind v4、
motion、gsap、lenis、lucide-react。

---

## 五、已知问题

- 页面为纯前端演示，未连接真实 MySQL；所有写操作（发布、接单、申诉处理）为前端模拟。
- 数据库 `Image` 表指向的是占位 SVG（`images/item_N.svg`），非真实照片。
- 答辩/演示环境若安装了会改写 DOM 的浏览器扩展（如 Cursor 扩展的
  `data-cursor-ref` 属性注入），React 会报 hydration mismatch —— 这是扩展行为，
  与本项目代码无关，无痕窗口或禁用扩展即可消除。
