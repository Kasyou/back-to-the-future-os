---
title: Atlas CRM：用 Next.js 15 全栈跑通「从线索到回款」的业务闭环
date: 2026-12-11
category: 作品展示
tags: ["Atlas CRM", "Next.js", "Prisma", "全栈", "业务系统"]
summary: 一套面向销售与财务团队的独立 Next.js 15 全栈 CRM：覆盖客户、跟进、报价、订单、应收、收款、开票与报销审批，以 13 张 Prisma 表与严格状态机守卫跑通完整业务闭环。
pinned: false
---

> **在线演示：** [https://atlas-crm-kasyou.netlify.app](https://atlas-crm-kasyou.netlify.app)（登录页支持一键登录演示）  
> **GitHub 仓库：** [Kasyou/atlas-crm](https://github.com/Kasyou/atlas-crm)

写 B 端业务系统最怕写成「只有增删改查的空壳列表」。在搭 **Atlas CRM** 时，我给自己定了一个明确目标：不借助低代码生成器，用 **Next.js 15 + Prisma + PostgreSQL/SQLite** 从零写出一条销售与财务真正能协作成闭环的业务主线——从客户线索、跟进记录、报价审批、订单转化，一直走到应收账款自动生成、部分/完成收款、开票校验与报销付款。

![Atlas CRM 工作台：销售与财务 KPI、待办审批与近半年成交趋势](assets/posts/atlas-crm-dashboard.png)

## 13 张业务表串起的业务状态机

整个系统围绕 **系统管理员 / 销售 / 财务** 三个角色与 13 张 Prisma 数据模型展开：

- **销售闭环**：客户分配与领用 → 跟进时间线 → 报价单（草稿 → 待审 → 通过/驳回）→ **事务内转订单** → 订单审核通过后**自动衍生应收账款**；
- **财务闭环**：登记对公/对私收款 → 自动推导应收状态（`待收款` / `部分收款` / `完成收款`）→ 关联已审核订单开具专票/普票 → 员工报销申请与审批中心统一待办。

## 几个刻意打磨的工程细节

1. **金额全部按整数「分」存储与计算**：在 `money.ts` 中强制所有报价、订单、收款与开票金额以整数分参与计算，展示时再格式化为人民币，彻底绕开 JavaScript 浮点精度漂移；同时校验收款不得超过待收余额、累计开票不得超过订单总额。
2. **服务端行级权限 + 状态流转守卫**：销售账号只能读取和操作自己名下的客户、报价、订单与报销；财务拥有全局账务与审批视图；所有单据状态切换全部经过服务端 `status.ts` 守卫校验，驳回时强制要求填写原因，报价转订单后不可二次篡改。
3. **单号序列与双数据库无缝切换**：通过独立序列表按月生成 `Q-YYYYMM-0001` / `O-YYYYMM-0001` 业务单号；状态字段特意采用字符串常量而非原生数据库 enum，使得本地开发可以零配置跑 **SQLite**，线上直接部署到 **Netlify + Neon PostgreSQL**。
4. **配套测试与 16 页汇报文档**：仓库内配齐 Vitest 单元测试（金额/状态/权限）、Playwright 全链路 E2E 测试、自动化截图脚本以及 16 页架构设计汇报（PPTX / PDF）。

---

**相关链接：**
- 在线演示（支持一键登录）：[https://atlas-crm-kasyou.netlify.app](https://atlas-crm-kasyou.netlify.app)
- GitHub 仓库源码：[https://github.com/Kasyou/atlas-crm](https://github.com/Kasyou/atlas-crm)
