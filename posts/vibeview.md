---
title: VibeView：给 Claude Code 外接一块实时渲染架构图的浏览器白板
date: 2026-12-15
category: 作品展示
tags: ["VibeView", "Claude Code", "MCP", "Go", "Mermaid"]
summary: Claude Code 很擅长写代码，但它的思考和架构说明总被困在狭长的聊天框里。我用 Go 写了一个零外部依赖的本地 MCP 工具，让 AI 直接把流程图、对比表和设计预览推到旁边的浏览器白板上。
pinned: false
---

> **GitHub 仓库：** [Kasyou/VibeView](https://github.com/Kasyou/VibeView)  
> **技术栈：** Go 1.23+ · MCP Protocol · 内嵌 Mermaid.js · DOM Inspector

和 Claude Code 结对写代码时，我经常遇到一个特别憋屈的体验：AI 在聊天框里洋洋洒洒分析了几百行架构方案，一旦往上翻几屏上下文就碎了；更别提那些在命令行气泡里根本画不出来的思维导图、时序图和字段对比表。

于是我写了 **VibeView**——一个专门给 Claude Code 外接的浏览器实时白板与前端视觉校验台。

![VibeView 白板模式：将 Mermaid 思维导图与高亮对比表实时呈现在独立浏览器窗口中](assets/posts/vibeview-whiteboard.png)

## 聊天框之外的「第二块屏幕」

VibeView 跑起来之后，代码留在编辑器、对话留在终端、而推理沉淀与界面验证各自拥有一块固定空间。我为它设计了两种工作模式：

### 1. 白板模式（`vibeview`）
当你问 Claude：「事件系统用 Redis 还是 Kafka？」时，它分析完可以直接调用 MCP 工具把结论推到 `http://localhost:51820`：
- **思维导图与流程图**：Claude 写 Mermaid 语法，VibeView 在浏览器端直接渲染为清晰 SVG；
- **结构化对比表与代码高亮**：深色主题排版，关键字段和结论一眼扫清；
- **带序号与时间戳的历史卡片**：每一轮讨论都会保留成可回溯卡片，随时通过 `preview_history` 翻查旧决策。

### 2. 设计预览模式（`vibeview design`）
在写前端页面时，启动 `vibeview design` 会自动识别 React / Vue / Svelte 或原生 HTML 项目，在 `51821` 端口打开带 **iPhone / Pixel / iPad 设备边框**的实时热更新视窗；结合内建的 DOM 与视觉检查工具，AI 能自己看清页面到底画成了什么样。

![VibeView 设计预览模式：代码编辑与设备边框实时预览并排协作](assets/posts/vibeview-design.png)

## 为 Claude 准备的 9 个 MCP 工具

为了让终端里的 Agent 真正具备「展示与自检」能力，VibeView 注册了 9 个标准 MCP 工具：

| 工具名 | 作用 |
| --- | --- |
| `preview_show` | 将结构化分析卡片、表格与 Mermaid 图表推送到浏览器白板 |
| `preview_clear` | 开启新议题前清空白板当前卡片流 |
| `preview_history` | 按偏移和数量检索过往沉淀下来的分析卡片 |
| `preview_screenshot` | 对当前白板或预览页面截图（PNG），让 AI 亲眼验收画面 |
| `preview_inspect` | 按 CSS 选择器查询真实 DOM 元素状态与样式盒模型 |
| `preview_console` | 捕获并读取浏览器控制台报错与警告 |
| `preview_diff` | 对比两张截图的视觉差异，快速定位改坏的布局 |
| `preview_reload` | 强制刷新预览内嵌页 |
| `preview_stop` | 工作结束后优雅关闭本地服务 |

## 工程设计：单文件打包、开箱即用

写开发辅助工具最怕环境折腾，所以我选择了 **Go 1.23+ 原生开发**，把静态渲染页面和完整的 `mermaid.min.js` 直接通过 `embed.go` 打进单一二进制文件里（整个可执行程序约 12 MB，37 项单测与集成测试全部通过）。不需要额外起 Node 环境，一条 `go install` 就能在任意项目里跑起来。

---

**相关链接：**
- GitHub 仓库与源码（MIT）：[https://github.com/Kasyou/VibeView](https://github.com/Kasyou/VibeView)
- 本地快速体验：`go install github.com/Kasyou/VibeView@latest`
