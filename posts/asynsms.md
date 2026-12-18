---
title: AsynSMS：一套自带令牌桶限流与死信队列的企业级异步短信调度系统
date: 2026-12-06
category: 作品展示
tags: ["AsynSMS", "Java 21", "Spring Boot", "RabbitMQ", "Redis"]
summary: 基于 Java 21 + Spring Boot 3 + RabbitMQ + Redis + MySQL 构建的批量短信调度系统，重点解决高并发削峰下的消息零丢失、分布式令牌桶限流、非阻塞重试死信队列与事务双写一致性。
pinned: false
---

> **GitHub 仓库：** [Kasyou/AsynSMS](https://github.com/Kasyou/AsynSMS)  
> **技术栈：** Java 21 · Spring Boot 3.5 · RabbitMQ 4.0 · Redis 7 · MySQL 8.0 · Docker Compose

批量短信推送是一个非常经典的异步削峰场景：业务方一次提交几万条手机号，后端必须立刻接住并拆分入队，同时在下游消费端严格按通道配额匀速吐出，还要保证每一条短信的成功、重试、失败原因都能精准回写。

**AsynSMS** 是我用 **Java 21 + Spring Boot 3** 搭起来的一套完整后端调度系统，一条 `docker compose up -d` 即可拉起应用、MySQL、Redis 与 RabbitMQ 全套环境。

## 系统拓扑与消息流转

```text
Browser (:8080) ──▶ Spring Boot App ──▶ MySQL 8.0 (6 张核心表)
                          │
                          ├──▶ Redis 7 (Lua 令牌桶限流)
                          │
                          └──▶ RabbitMQ 4.0 (sms.exchange → sms.queue ─(DLX)→ sms.dlq)
```

一条推送任务从创建到落地的完整链路如下：

```text
POST /api/tasks
  └─▶ TaskService（拆分手机号明细、过滤黑名单与退订号码、AES-256 加密密钥管理）
        └─▶ MessageProducer（Publisher Confirm + ReturnsCallback 逐条投递）
              └─▶ SmsConsumer（Redis Lua 令牌桶限流 → SmsSender 抽象网关）
                    ├─ 发送成功       ──▶ markDetailSuccess + basicAck
                    ├─ 失败(retry<3)  ──▶ markDetailRetry + 重新入队 + basicAck
                    └─ 失败(retry≥3)  ──▶ markDetailFail + basicNack ──▶ 死信队列 sms.dlq
```

## 重点攻克的 4 个工程难点

1. **消息零丢失三重保障**：同时启用 RabbitMQ 的 `publisher-confirm-type: correlated` 发布确认、`publisher-returns` 不可路由退回以及消费端 `manual` 手动签收，任何一步异常都不会静默丢消息。
2. **非阻塞自实现重试 + 死信隔离**：没有使用 Spring 默认阻塞当前线程的重试机制，而是显式标记重试次数后重新投递（最多 3 次），彻底避免单条失败拖死整个消费队列；最终仍失败的消息自动转入死信队列 `sms.dlq` 备查，并支持一键导出带 UTF-8 BOM 的失败明细 CSV。
3. **Redis + Lua 原子分布式限流**：通过 Lua 脚本在 Redis 内原子执行令牌桶扣减，默认按每秒 10 条匀速控制下游通道压力，多实例部署下依然全局一致。
4. **破解经典「事务双写」竞态问题**：生产者入库与发 MQ 消息并发时，消费者可能抢在数据库事务提交前收到消息而查不到明细。系统通过判定状态后主动 `requeue` 等待，优雅消除了双写时间窗带来的假失败。

---

**相关链接：**
- GitHub 仓库与完整 API / 数据库文档（MIT）：[https://github.com/Kasyou/AsynSMS](https://github.com/Kasyou/AsynSMS)
