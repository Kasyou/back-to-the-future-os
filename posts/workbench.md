---
title: Workbench：十件零账号、零依赖的浏览器创意小乐器
date: 2026-12-16
category: 作品展示
tags: ["Workbench", "创意编程", "零依赖", "Web Audio", "Canvas"]
summary: 一座存放十件浏览器小工具的陈列架——玩沙粒、数字、色彩、星轨、和弦、水墨、诗句、水波、节拍与织布。不用登录、不用安装、没有追踪。
pinned: false
---

> **在线体验：** [Open Workbench →](https://kasyou.github.io/workbench/)  
> **GitHub 仓库：** [Kasyou/workbench](https://github.com/Kasyou/workbench)

我一直觉得，浏览器最迷人的地方不是装下一整套重型办公软件，而是它可以像桌角的一盒小乐器一样，随手拿起来玩两分钟。

**Workbench** 就是我为这十件小玩意搭的一座「编辑部目录页」——没有账号体系，没有安装步骤，没有埋点追踪，每一件作品都是独立的纯静态仓库，点开就能用。

![Workbench：纸感背景、大号衬线标题、色板目录与十件浏览器创意作品网格](assets/posts/workbench-preview.png)

## 十件小作品，十种打发时间的方式

在 Workbench 的架子上，我按 **模拟（Simulate）/ 视觉（Visual）/ 数据（Data）/ 游玩（Play）/ 声音（Sound）/ 文字（Words）** 六个维度收了十件独立作品：

| 编号 | 作品 | 类型 | 它能玩什么 | 在线体验 |
| --- | --- | --- | --- | --- |
| 01 | **Sandfall** | Simulate | 落沙元胞自动机沙盘：沙粒、水流、火焰、酸液与熔岩的物理反应 | [打开 Sandfall](https://kasyou.github.io/sandfall/) |
| 02 | **PlotPaste** | Data | 粘贴 CSV、TSV 或一串数字，直接生成干净可导出的 SVG / PNG 图表 | [打开 PlotPaste](https://kasyou.github.io/plotpaste/) |
| 03 | **Haze** | Visual | 可拖拽锚点的弥散渐变工作室，自带颗粒质感与 PNG / CSS 一键导出 | [打开 Haze](https://kasyou.github.io/haze/) |
| 04 | **Perigee** | Play | 铺在纸质星图上的天体引力弹弓解谜游戏 | [打开 Perigee](https://kasyou.github.io/perigee/) |
| 05 | **Cadence** | Sound | 五度圈和弦游乐场，内置浏览器合成器并支持导出 MIDI | [打开 Cadence](https://kasyou.github.io/cadence/) |
| 06 | **Overprint** | Visual | 双色孔版印刷（Riso）工作室，支持网点、抖动与套印错位效果 | [打开 Overprint](https://kasyou.github.io/overprint/) |
| 07 | **Blackout** | Words | 涂黑诗创作台：在文章底稿上涂出你的拼贴诗并导出高清 PNG | [打开 Blackout](https://kasyou.github.io/blackout/) |
| 08 | **Ripple** | Simulate | 物理水波实验槽，包含干涉、衍射、反射与雨滴五组实验 | [打开 Ripple](https://kasyou.github.io/ripple/) |
| 09 | **Euclid** | Sound | 欧几里得节奏盒：四条轨道、合成鼓组与自然漂移的多重节拍 | [打开 Euclid](https://kasyou.github.io/euclid/) |
| 10 | **Loom** | Visual | 八综织布机打样台：穿综、捆绑与踏板编排，一根一根纱线渲染成布料 | [打开 Loom](https://kasyou.github.io/loom/) |

## 搭这个目录页时守住的几个克制

Workbench 本身也坚持 **100% 零构建**：整个索引页只有 `index.html`、`styles.css` 和 `app.js` 三个核心文件，所有作品信息都收在同一个 `PIECES` 数组里，色板目录、筛选标签、卡片网格和匹配计数全部从这一份数据派生。

- **色板目录（Palette Register）**：每件作品都提炼出四枚签名色，点击任意一行就会自动复位筛选、平滑滚动定位到那张卡片并闪亮边框。
- **不引入 Webfont**：刻意使用本机自带的衬线 / 无衬线 / 等宽字体栈，铺一层淡淡的 SVG 纸纹颗粒与温暖纸底，再用一抹焦橙色做高亮。
- **真实截图联动**：卡片预览图直接拉取各子仓库自己的 `preview.png`，哪怕后续某个小作品改了皮肤，目录页也会自动同步，加载失败则无缝退化为该作品自己的双色色块卡。

---

**相关链接：**
- 线上浏览全部 10 件作品：[https://kasyou.github.io/workbench/](https://kasyou.github.io/workbench/)
- 查看索引源码（MIT）：[https://github.com/Kasyou/workbench](https://github.com/Kasyou/workbench)
