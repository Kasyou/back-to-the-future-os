---
title: 从 CoBoard 到 CoBoard 2.0：当协作看板长出「懂权限的 AI 提案 Agent」
date: 2026-12-13
category: 作品展示
tags: ["CoBoard", "Agent", "全栈", "权限模型", "React"]
summary: 第一代 CoBoard 用纯前端跑通了多部门透明看板和四级权限矩阵；到了 2.0，我重写了 Fastify + SQLite 后端与 Agent 运行时，让「在项目里催一下」变成一条受权限约束、经过人工确认才落库的事务提案。
pinned: false
---

> **1.0 线上 Demo：** [https://coboard.netlify.app/](https://coboard.netlify.app/)  
> **GitHub 仓库：** [CoBoard 1.0](https://github.com/Kasyou/CoBoard) · [CoBoard 2.0（全栈 Agent 版）](https://github.com/Kasyou/coboard2)

很多团队的跨部门协作痛点都很相似：前端等后端接口、测试等前端修 Bug，状态全靠群里 `@` 和开会同步。**CoBoard** 就是从这个真实痛点出发的——并且在我手里演进出了两代截然不同的形态。

## 第一代 CoBoard：让跨部门协作与阻塞一目了然

第一代 **CoBoard**（纯前端版本，已上线 Netlify）解决的是 **「看得见」和「谁能改」**：
- 前端、后端、测试三个部门拥有独立 Kanban 看板（基于 `@dnd-kit` 实现拖拽与键盘无障碍操作），跨部门提需求或 Bug 会直接在目标部门看板显式出现。
- 全局概览仪表盘实时汇总各部门阻塞项，红色左边框卡片一眼暴露项目卡点。
- **四级权限矩阵纯函数化**：项目经理 / 部门组长 / 成员 × 任务 / 需求 / 问题 × 六种操作的权限边界集中在 `permissions.ts` 中，零副作用、方便单测。

![CoBoard 看板视图：跨部门任务列、阻塞标记与工作流状态](assets/posts/coboard-board.png)

## 第二代 CoBoard 2.0：一句话催办，但人说了算

做完 1.0 之后我一直在想：如果给看板加上 AI，能直接替你改状态吗？**不行——在多人协作系统里，让大模型直接写数据库是灾难。**

于是我彻底重写了数据层和服务端（Fastify 5 + SQLite + Zod + DeepSeek），在 **CoBoard 2.0** 里提出了 **「提案即事务（Proposal-as-Transaction）」** 的架构：

> 在项目里说一句：「催一下登录 v2.0 的进度，明天要上线了。」  
> Agent 不会直接乱改看板，而是生成一张**严格受你当前身份权限约束的操作提案卡**，等你逐条勾选「批准」后才真正落库。

![CoBoard 2.0 右侧 Agent 抽屉：执行轨迹、多条操作提案与人工逐项批准](assets/posts/coboard2-agent.png)

## 2.0 在工程和安全上做的几件硬事

1. **同一句话，不同身份有不同剧本**：
   - 项目经理催办，Agent 可以提案跨部门改截止日期、建卡、评论提醒；
   - 如果普通前端成员试图说「把后端那个双因子认证任务移到已完成」，Agent 会直接**越权拒绝**，说明原因并给出合法的「评论询问」替代方案。
2. **并发与审计兜底**：
   - 提案执行前携带 `baseVersion` 乐观锁与全量权限二次校验，防止多人同时操作写脏数据；
   - 系统没有给 Agent 暴露任何删除工具，且每一步 AI 操作都记入带哈希链的审计日志，支持校验留痕。
3. **LLM 防护与离线演示双保险**：
   - 任务文本送给大模型前先做 PII 脱敏并用 `<task_data>` 隔离指令注入，搭配 10~11 题专项评测集（最后一轮全通过）与 18 个核心单元测试；
   - 右上角内置「实时 / 回放」切换开关，即便断网也能用录制好的典型场景完整演示全流程。

---

**相关链接：**
- CoBoard 1.0 线上体验（一键登录演示）：[https://coboard.netlify.app/](https://coboard.netlify.app/)
- CoBoard 1.0 源码：[https://github.com/Kasyou/CoBoard](https://github.com/Kasyou/CoBoard)
- CoBoard 2.0 全栈 + Agent 源码：[https://github.com/Kasyou/coboard2](https://github.com/Kasyou/coboard2)
