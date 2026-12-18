---
title: CrossFlow：把五家跨境电商平台的订单、库存与采购装进一个离线桌面端
date: 2026-12-08
category: 作品展示
tags: ["CrossFlow", "Electron", "SQLite", "桌面应用", "TypeScript"]
summary: 面向多平台跨境卖家的离线优先桌面管理工具：基于 Electron 31 + WASM SQLite（25 张表）汇聚 Amazon、Shopee、Lazada、TikTok Shop 与 Temu 数据，覆盖多仓预警、智能补货与本地密钥链加密。
pinned: false
---

> **GitHub 仓库：** [Kasyou/CrossFlow](https://github.com/Kasyou/CrossFlow)  
> **技术栈：** Electron 31 · React 18 · TypeScript 5.5 · Ant Design 5 · WASM `sql.js`

同时在 Amazon、Shopee、Temu、TikTok Shop 和 Lazada 铺货的卖家，每天最头疼的不是单平台后台不够用，而是数据割裂：订单分散在五个页面、国内广州仓与海外 FBA 仓各看各的账、补货全靠 Excel 手算，而且很多商家并不想把利润明细和 API 密钥上传到第三方 SaaS 云端。

**CrossFlow** 就是为这个场景打造的 **离线优先（Offline-First）跨平台桌面端**：所有数据全部落在本地加密的 SQLite 文件里，跑通经营仪表盘、订单、库存、商品、采购、货运、评价七大业务模块。

![CrossFlow 经营仪表盘：多币种汇总、近 30 天销售趋势与低库存预警](assets/posts/crossflow-dashboard.png)

## 几个核心架构决策

### 1. 为什么用 WASM `sql.js`（25 张表、9 轮迁移）？
原生 `better-sqlite3` 在跨平台 Electron 打包时非常折磨原生模块编译。改用纯 WebAssembly 版 `sql.js` 后做到了真正的零原生依赖、`npm install` 即用，并在本地撑起了 25 张关联业务表，配合内存快照导出 + 原子 `rename` 写盘保障数据不损坏。

### 2. 五平台同步与「防误伤」状态机
- **多策略对接**：覆盖 Amazon SP-API（OAuth2）、Shopee Open API（HMAC-SHA256）、Lazada、TikTok Shop（Partner API / Cookie 双策略）以及无 API 平台的 Excel 导入（Temu）；每个平台拥有独立令牌桶限流器与防重入定时调度锁；
- **状态防回退 + 订单库存联动**：订单从 `pending → matched → shipped → delivered` 流转，已发货订单重新同步绝不会降级回退；在 `matched` 时自动预留库存、`shipped` 时真实扣减、取消或退款则自动释放回仓。

![CrossFlow 多平台订单管理视图：统一状态流转、智能合单与物流追踪](assets/posts/crossflow-orders.png)

### 3. 加权智能补货与桌面安全边界
- **加权移动平均补货建议**：按近 7 天（50%）、8–14 天（30%）、15–30 天（20%）加权算出日均销量，乘以供应商备货周期与 `1.2` 安全系数自动给出建议采购量，并随采购单收货自动入库；
- **安全边界**：所有平台 API 密钥交由操作系统底层密钥链（`safeStorage`：Windows DPAPI / macOS Keychain / Linux libsecret）加密保存，绝不向渲染进程返回明文；导出 CSV 报表时默认附带 UTF-8 BOM 并做公式注入转义；
- **质量基线**：主进程 62 个 IPC 通道与渲染进程全链路配有 **126 个单元测试** 与 **27 个 Playwright E2E 用例**。

---

**相关链接：**
- GitHub 仓库与完整架构文档（MIT）：[https://github.com/Kasyou/CrossFlow](https://github.com/Kasyou/CrossFlow)
