---
title: AiWaifu：零后端的纯前端二次元 AI 聊天应用（Web + Android 双端）
date: 2026-12-10
category: 作品展示
tags: ["AiWaifu", "AI 聊天", "React", "Capacitor", "纯前端"]
summary: 无需后端服务器，支持网页与 Android APK 双端运行：自带流式打字机对话、多模态识图、AI 自动生成人设，以及能在聊天过程中自我进化 System Prompt 的「自然语言学习」机制。
pinned: false
---

> **在线演示：** [https://kasyouaiwaifu.netlify.app/](https://kasyouaiwaifu.netlify.app/)  
> **GitHub 仓库：** [Kasyou/AiWaifu](https://github.com/Kasyou/AiWaifu)

想随时在手机或浏览器里和喜欢的人设角色聊几句，但又不想为了一个聊天框专门买服务器、搭数据库——于是我做了 **AiWaifu**。它是一个 **100% 纯前端**的二次元角色对话应用：所有角色设定、API 配置和聊天记录都保存在用户本地的 `localStorage` 里，通过 **React 18 + Zustand + Capacitor 8** 同时交付 Web 网页版和 Android APK。

## 不只是一个套壳对话框

1. **AI 一键捏角色 + 自然语言自我学习**：
   - 除了预置的雷姆与碧翠丝、手动上传头像写设定外，你只需要描述一句想要的性格，AI 就会自动生成角色名、完整 System Prompt 和匹配头像。
   - 更有意思的是 **「自然语言学习」**：如果聊天时你觉得角色说话太客气或不够毒舌，直接顺着对话提一句风格建议，系统会触发确认弹窗自动重写并进化该角色的 System Prompt（自带 5 分钟冷却防误触）。
2. **流式 SSE + 多模态 + 现实感知**：
   - 兼容 DeepSeek V3、GPT-4o 及所有 OpenAI 格式接口，支持逐字流式输出；
   - 支持上传 JPG / PNG / WebP 图片对话，并自动检测当前选定模型是否支持视觉多模态；
   - 当你在对话里问起时间或天气时，上下文管理器会自动注入当前日期、星期与定位信息，让角色「活」在当下时间线里。
3. **跨端细节打磨**：
   - 桌面端采用温暖奶油色搭配珊瑚色点缀的左右分栏聊天窗；移动端与 Android 自动切换为列表 ↔ 聊天双独立全屏页，并接入 `@capacitor/app` 监听原生返回键行为；
   - 聊天记录支持带时间戳的 JSON 导出与追加/覆盖导入，换设备也不会丢记忆。

---

**相关链接：**
- Web 版在线体验：[https://kasyouaiwaifu.netlify.app/](https://kasyouaiwaifu.netlify.app/)
- GitHub 仓库（含 Android 打包脚本，MIT）：[https://github.com/Kasyou/AiWaifu](https://github.com/Kasyou/AiWaifu)
