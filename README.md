# 校园接力 Campus Relay

> 中国人民大学中关村校区 / 通州校区校园物品代领与校园帮办平台 —— 数据库系统概论课程项目。

校园接力是一个面向校园的互助委托平台：发布人发布代取、代买、打印、带餐等委托，接单人在约定时间内完成交接。项目包含**桌面网页、手机网页、微信原生小程序**三种形态，三端共用同一套业务规则与数据口径。

## 功能

- **委托发布**：物品代取 / 校园帮办两种模式，四步表单（地点 → 物品/需求 → 时间 → 报酬），支持取送地点搜索、详细地址、截止时间与报酬设置。
- **委托大厅**：地图气泡 + 票据列表双栏工作台，按品类、片区、报酬、状态筛选，支持分页加载。
- **接单履约**：一单至多一位接单人；确认取物 → 上传凭证 → 确认送达 → 双方确认完成；超时自动结束规则区分「到期无人接单」与「已接单未取物」。
- **消息中心**：15 种通知归入 6 个分类，支持按分类筛选和逐类开启/关闭提醒；小程序端与订阅消息模板归并。
- **信誉与评价**：初始 100 分；完成委托 +2，主动退出/超时 −5；发布人评价接单人，满意 +1、一般 0、不满意 −3。
- **联系方式交换**：手机号/微信号默认脱敏，必须经对方同意「联系方式交换申请」后才在该笔委托内展示。
- **管理台**：管理员审理申诉、手动调整信誉分；管理员同时是普通用户，可正常发布和接单。
- **账号体系**：10 位学号作为账户主码与登录名，学号唯一、用户名允许重名；支持账号注销与个人信息删除。

## 技术栈

- **Web**：Next.js 16（App Router）+ React 19
- **样式**：Tailwind CSS v4（`@theme` 设计令牌）
- **动画**：Motion（`motion/react`）+ GSAP + Lenis
- **认证**：Web Crypto API（PBKDF2-SHA256）
- **小程序**：WXML + WXSS + CommonJS，原生小程序工程
- **数据**：课程数据库 `ruc_campus` 的 JSON 快照（17 张关系表）+ OpenStreetMap 校区几何

## 目录结构

```text
.
├── src/
│   ├── app/                 # Next.js 路由（桌面端 + /mobile 手机端）
│   ├── components/          # 页面组件（地图、大厅、发布、订单、通知等）
│   └── lib/
│       ├── campus.ts        # 数据聚合与类型定义
│       ├── relay-model.ts   # 接口字段映射（expiry_reason 等）
│       ├── auth.ts          # PBKDF2 校验 + 会话
│       ├── auth-service.ts  # 登录 / 注册服务层
│       ├── live-ops.ts      # 前端演示态操作（localStorage）
│       ├── notifications.ts # 通知中心与提醒设置
│       ├── policy-content.ts# 规则 / 隐私 / 条款文案
│       └── data/*.json      # 数据库 JSON 镜像
├── miniprogram/             # 微信原生小程序工程
│   ├── pages/               # 16 个页面（首页/大厅/订单/我的等）
│   ├── components/          # campus-map / privacy-gate
│   ├── custom-tab-bar/      # 自定义底部 TabBar
│   └── utils/               # 会话、存储、通知、地图、订阅消息等
├── public/                  # 字体、插画、图标等静态资源
├── scripts/                 # 数据生成、小程序校验与测试脚本
├── docs/                    # 小程序合规核对与隐私指引填写稿
├── project.config.json      # 微信开发者工具项目配置
└── package.json
```

## 快速开始

### 环境要求

- Node.js 20+（推荐 20 / 22 / 24）
- npm 10+
- 微信开发者工具（运行小程序时）

### 桌面网页 / 手机网页

```bash
npm install
npm run dev
```

- 桌面端：<http://localhost:3000>
- 手机端：<http://localhost:3000/mobile>

生产构建：

```bash
npm run build
npm start
```

### 微信小程序

1. 打开微信开发者工具，选择「导入项目」。
2. 项目目录选择**仓库根目录**（`project.config.json` 中 `miniprogramRoot` 已指向 `miniprogram/`）。
3. `project.config.json` 里的 `appid` 为课程演示 AppID；使用自己的账号时改成自己的 AppID 或测试号。
4. 不需要执行 `npm install`，小程序工程是自包含的原生工程。

> 小程序按设计**不预置用户和订单数据**，首次进入需自行注册；注册后所有委托、接单、通知都保存在本机。

## 演示账号（网页 / 手机网页）

| 角色 | 学号（登录账号） | 密码 |
|---|---|---|
| 学生 | `2024000001` | `RucDemo!2026` |
| 学生 | `2024000199` | `RucDemo!2026` |
| 管理员 | `2024000501` | `sjk100` |
| 内置管理员 | `0000000000` | `guanliyuan000` |

> 三端统一使用 **10 位学号 + 密码** 登录。学号是账户主码且唯一；用户名允许重名。管理员使用关联学号登录，登录后进入 `/admin`。
>
> 以上账号仅用于本地课程演示，请勿用于生产环境。

## 认证与隐私

- 密码采用 **PBKDF2-SHA256 / 310000 次迭代 / 16 字节随机盐**；种子数据中的历史哈希为 120000 次，校验时按哈希自带参数解析。
- 存储格式与 MySQL 数据包一致：

```text
pbkdf2_sha256$<iterations>$<hex_salt>$<hex_digest>
```

- 手机号、微信号在界面上一律脱敏（如 `138****88` / `ca****26`），完整值只能由用户主动「复制完整联系方式」获取。
- 详细隐私说明见 [docs/miniprogram-compliance/02-隐私保护指引-MP后台填写稿.md](docs/miniprogram-compliance/02-隐私保护指引-MP后台填写稿.md)。

## 数据来源

- 地点数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)（ODbL）。
- 其余为课程项目自建的模拟数据，共 17 张关系表、30,840 条记录。
- 前端种子数据中的学生 ID 已统一为 10 位学号口径（`2024` + 6 位序号，如 `S000001 → 2024000001`）。
- 种子任务中的 `expiry_reason` 用于区分到期结束原因：`UNACCEPTED` / `ACCEPTED_NOT_PICKED_UP`；旧数据缺省时显示「超时结束」。

## 常用脚本

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动 Next.js 开发服务器 |
| `npm run build` / `npm start` | 生产构建 / 运行 |
| `npm run lint` | ESLint 检查 |
| `npm run mp:build` | 生成小程序数据模块并转换 CommonJS |
| `npm run mp:verify` | 小程序页面、组件、WXML、require 自检 |
| `npm run mp:smoke` | 用 wx API 桩跑通每个页面 |
| `npm run mp:test` | 脱敏/注销、地图、消息提醒单元测试 |
| `npm run mp:check` | `mp:build + mp:verify + mp:smoke + mp:test + mp:images` |

## 说明

- 本项目为课程作业，前端数据与业务逻辑用于演示，后端接口、微信订阅消息下发、已备案 HTTPS 域名等仍需按实际部署环境接入。
- 仓库不包含 `node_modules/`、`.next/`、日志、截图与本地开发缓存；拉取后按上面的「快速开始」安装依赖即可。
- 未指定开源许可证；如用于课程之外的目的，请先联系项目作者。
