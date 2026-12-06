# 校园接力 Campus Relay

人大中关村校区校园物品代领对接平台 —— 数据库系统概论课程项目。

## 快速开始

```bash
npm install
npm run dev      # 开发服务器 http://localhost:3000
npm run build    # 生产构建
npm start        # 运行生产构建
```

## 技术栈

- **Next.js 16**（App Router）+ **React 19**
- **Tailwind CSS v4**（`@theme` 定义设计令牌）
- **Motion**（`motion/react`）做入场与转场动画
- **GSAP + Lenis** 做滚动叙事
- **Web Crypto API**（PBKDF2-SHA256）做前端密码校验

## 目录结构

```
src/
├── app/                    # 路由
│   ├── page.tsx            # 首页（Hero / 滚动叙事 / 地图发现 / 角色 / 页脚）
│   ├── hall/               # 委托大厅
│   ├── publish/            # 发布委托（四步表单）
│   ├── my-relay/           # 我的接力
│   ├── order/[id]/         # 订单详情
│   ├── account/            # 我的账户
│   ├── admin/              # 管理台
│   ├── login/ register/    # 登录 / 注册
│   ├── m-preview/          # 开发辅助：移动端预览（iframe 视口）
│   └── m-audit/            # 开发辅助：移动端布局体检
├── components/             # 页面组件
├── lib/
│   ├── campus.ts           # 数据聚合与类型定义（单一数据入口）
│   ├── campus-geo.json     # 校区几何数据
│   ├── map-colors.ts       # 片区配色
│   ├── auth.ts             # PBKDF2 校验 + 会话 Hook
│   ├── auth-service.ts     # 登录 / 注册服务层
│   └── data/*.json         # 17 张关系表的 JSON 镜像
└── app/globals.css         # 设计令牌与基础样式
```

## 认证设计

密码采用 **PBKDF2-SHA256 / 120000 次迭代 / 16 字节随机盐**，存储格式：

```
pbkdf2_sha256$<iterations>$<hex_salt>$<hex_digest>
```

该格式与原始 MySQL 数据包 `Student.csv` / `Administrator.csv` 中的
`password_hash` **完全一致**，`scripts/verify_pbkdf2.py` 可逐字节验证。

- 前端用 `crypto.subtle.deriveBits` 计算，与 Python `hashlib.pbkdf2_hmac` 等价
- `scripts/inject_passwords.py` 负责把哈希从原始 CSV 注入到前端 JSON
- 后端接入时只需替换 `src/lib/auth-service.ts` 里的数据来源，
  `AuthShell` 与 `Nav` 的调用方式不变

**课程测试账号**

| 角色 | 账号 | 密码 |
|---|---|---|
| 学生 | `S000001` | `RucDemo!2026` |
| 学生 | `S000199` | `RucDemo!2026` |
| 管理员 | `admin_zyc` | `sjk100` |

## 响应式策略

移动优先 + `sm:` / `lg:` / `xl:` 断点向上适配，**同一套代码**在桌面与手机上自动切换，
不需要单独的移动端路由或子域名。

| 断点 | 宽度 | 典型变化 |
|---|---|---|
| 默认 | < 640px | 单列堆叠、横向滚动筛选条、触摸目标 ≥ 44px |
| `sm:` | ≥ 640px | 双列恢复、票据副券显示 |
| `lg:` | ≥ 1024px | 完整桌面布局、地图吸顶 |
| `xl:` | ≥ 1280px | 大厅左右分栏（地图 1.5 : 列表 1） |

### 开发期移动端工具

- `/m-preview` —— 用 iframe 以 390px 宽度渲染任意页面，媒体查询按 iframe 宽度生效
- `/m-audit` —— 自动检测横向溢出、触摸目标过小、字号过小

## 数据来源

- 地点数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL)
- 其余为课程项目自建的模拟数据，共 17 张关系表、30,840 条记录

## scripts/

| 脚本 | 作用 |
|---|---|
| `inject_passwords.py` | 把原始 CSV 的 `password_hash` 注入前端 JSON |
| `verify_pbkdf2.py` | 校验前端 PBKDF2 参数与后端一致 |
| `verify_pbkdf2` 结果 | 已知密码可复现原哈希，逐字节比对 |
