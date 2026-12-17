# BackToTheFuture OS 2026

**A fake 2003 future-OS desktop for the year 2026** — the future as imagined from 2003, rebuilt as a zero-dependency static site.

> 一台 2003 年展出、号称专为 2026 年准备的未来概念机操作系统。
> **回到过去，我们想象中的未来。**

一个 100% 零依赖的原生静态网站：用 2001–2003 年的经典桌面语言做外壳，里面装着那个年代幻想的 2026 —— 既是一台能开机、换肤、和机器人管家对话的未来概念机，也是一个**双栖个人博客**（桌面第一枚图标「我的日志」）。

[**打开 BackToTheFuture OS →**](https://kasyou.github.io/backtothefuture/) &nbsp;·&nbsp; [报告问题](https://github.com/Kasyou/backtothefuture/issues)

![BackToTheFuture OS 2026：Luna 2001 主题桌面上的「我的日志」双栖博客](preview.png)

- 纯 `HTML5` + `CSS3` + 原生 `ES Modules`，无框架、无构建、无 npm、无 CDN
- 所有图标、界面、音效均为原创绘制或 Web Audio 实时合成（不使用微软原版素材或商标）
- 3 套双层主题（Luna 2001 / Chrome 2003 / Aero 2006）+ 3 张原创高清壁纸
- 14 个应用：双栖个人博客「我的日志」+ 8 个 v1 概念应用 + 「千禧随身听 2003」+ 「全息通讯 2003」+ 「经典扫雷 · 量子排雷 2026」+ 「复古时光留言板」+ 「2003 未来展厅」资源管理器文件夹 + 可交互窗口管理器 + 可接入外部 Agent 的机器人管家；桌面精简为 8 项常用入口，其余 5 个经典程序收纳进展厅（开始菜单与管家仍可直达）
- 新视觉素材：开机徽标改用 3D 四色玻璃环位图 `assets/boot-emblem.jpg`（`mix-blend-mode: lighten` + 径向蒙版无痕融入纯黑底）；博客头像 / 横幅升级为 `assets/apps/blog-avatar.jpg` 与 `assets/apps/blog-banner.jpg`
- 博客专业化：每个代码块右上角一键「复制」（1.5 秒内显示「已复制」）、2 个及以上标题自动生成可折叠目录条 + 平滑定位、长文滚动后右下角「↑ 顶部」悬浮按钮、复古「2003 图片查看器」灯箱（正文图片 / 博客横幅，点击遮罩或 Esc 关闭），专注阅读模式同样具备目录 / 复制 / 回顶 / 灯箱
- 手感收口：桌面右键「刷新」120ms 轻微闪屏重绘；窗口最小化 / 还原约 160ms `transform + opacity` 过渡；壁纸按需加载（首屏只加载当前主题壁纸，切换时再动态应用）；博客 / 展示应用封面图统一 `loading="lazy"`；补全 Open Graph 与 Twitter 分享卡片元标签
- Longhorn 风格桌面右侧透明玻璃挂件：发光轨道指针大时钟、一键主题切换胶囊、2026 轨道气象与量子信号波形、机主最新日志速览（随三套主题变换玻璃质感，≤768px 自动隐藏）
- 桌面交互升级：橡皮筋蓝框多选、图标自由拖拽 + 网格吸附 + 位置记忆（`localStorage`）、右键显示 / 隐藏未来挂件；托盘量子网络「全息地球仪」连接浮窗；个人作品站 `.lnk` 快捷方式；幽默版「时空悖论蓝屏」彩蛋
- 千禧随身听 2003：千禧电台（官方网易云外链播放器 + 预留 B 站怀旧电台切换 + QQ 音乐收藏）、3 首原创 Web Audio 实时合成纯音乐、本地 `.mp3/.wav/.ogg/.flac` 拖入播放、真实 `AnalyserNode` FFT 频谱（柱状 Peak Hold / 液态霓虹波形）
- 3 款原生 Canvas 3D 屏幕保护程序（折射玻璃大气泡 / 经典 3D 彩色管道 / 3D 曲速星空隧道）+ 显示属性双标签页（主题与外观 / 屏幕保护程序），支持实时缩略预览、空闲自动启动与立即预览
- 全息通讯 2003：MSN / QQ 2003 分栏 + 全息蓝光扫描头像；3 位时空联系人（2003 年的自己 / 月球广寒宫酒店前台小林 / 星际驾校王教练）分支剧本 + 自由输入关键词规则；读取 `posts/index.json` 播报最新日志并一键打开博客；0.45s 窗口抖动 Nudge（2 秒冷却）
- 经典扫雷 · 量子排雷 2026：2001–2003 凸起 3D 灰格 + 红色七段 LED + 状态笑脸按钮；三档桌面难度（移动端自动切换为 9×9 / 9×12 竖屏适配）、首击必安全、空白 BFS 展开、右键插旗 / 问号 / 取消、Chording 快速展开、挖雷 / 插旗模式切换与各难度最佳秒数持久化
- 复古时光留言板：2000 年代论坛楼层留言簿（5 种心情单选、纯文本防 XSS、localStorage 本地留言与删除）；在 `data/profile.js` 填入 `giscus` 后自动升级为 GitHub Discussions 全网留言，并保留「复古本地草稿板」切换标签
- 零依赖内容管线：Markdown 文章 → `python tools/sync_posts.py` → `posts/index.json` + 标准 `rss.xml`

## 快速开始

因使用原生 ES Modules，**不能直接双击 `index.html`**（`file://` 协议会被浏览器拦截）。请在项目根目录启动任意静态 HTTP 服务器：

```bash
python -m http.server 4173
```

然后打开 <http://localhost:4173>。

也可以使用 `npx serve -l 4173` 等其他静态服务器（项目本身不依赖 Node）。

> **Windows 提示**：部分 Windows 机器的注册表会把 `.js` 映射成 `text/plain`，导致 `python -m http.server` 返回模块脚本 MIME 错误（`Failed to load module script ... MIME type of "text/plain"`）。遇到时改用下面这条命令启动同样的 4173 端口服务器即可：
>
> ```powershell
> python -c "import mimetypes, http.server; mimetypes.add_type('text/javascript', '.js'); http.server.test(HandlerClass=http.server.SimpleHTTPRequestHandler, port=4173, bind='127.0.0.1')"
> ```

## 怎么玩

1. **开机**：纯黑底通电徽标（3D 四色玻璃环位图 `assets/boot-emblem.jpg`，以 `mix-blend-mode: lighten` 与径向蒙版自然浮现在 `#000000` 上）+ 滚动进度条约 2.2 秒自动进入桌面；点击画面可加速跳过并奏响开机和弦（首次交互解锁 Web Audio）。同一标签页刷新会跳过开机；关闭标签页重新打开或关机后「重新通电」会重播开机。
2. **干净桌面 + 欢迎气泡**：普通访问（根路径）进入桌面后**不会自动打开任何窗口**，让你看到完整干净的未来版 Bliss 桌面；右下角托盘弹出轻量欢迎气泡，点击即可打开「我的日志」。
3. **文章直达链接**：访问 `/#/post/<slug>`（例如 `/#/post/letter-to-2026`）或 `/#/blog` 时会**跳过开机动画**，直接进入桌面并打开博客定位到文章（或列表）；浏览器前进 / 后退在博客内同样可用。
4. **桌面（8 项精简入口）**：桌面固定保留 8 项 —— 「我的日志」→「TimeCheck 2026」→「2003 未来展厅」→「千禧随身听」→「全息通讯」→「留言板」→ 个人作品站 `.lnk` 快捷方式 →「回收站」。作品站快捷方式双击在新标签打开 `profile.portfolioUrl`（≤768px 移动端单击直接打开）；桌面空白处右键可「刷新 / 排列图标 / 显示或隐藏未来挂件 / 显示属性 / 关于本机」。
   - **收纳进「2003 未来展厅」**：月球国际旅行社、飞天汽车 4S 店、未来网、经典扫雷 · 量子排雷 2026、机器人管家共 5 个程序收进展厅文件夹（桌面不再直接铺开）；开始菜单仍可直达全部应用，也可以对管家说「打开展厅」或直接说程序名。
   - **右键「刷新」微动效**：点击刷新时桌面图标区播放 120ms 的经典轻微闪屏重绘动画；**窗口最小化 / 还原**带约 160ms 的轻量 `transform + opacity` 过渡（最小化保留 DOM 与状态）。
   - **橡皮筋框选**（桌面端 >768px）：在空白处按住左键拖动，出现 XP 风格半透明浅蓝选框，实时选中框内多个图标；拖动时整页禁止选中文字。
   - **图标自由拖拽**：按住图标移动超过 6px 才算拖拽（不破坏单击选中、双击打开）；释放后按固定网格（96×98）吸附并自动避开已占用格，不会叠在一起，也不会超出任务栏上方区域；自定义坐标保存在 `localStorage`（`btf_desktop_icon_positions`），刷新不丢。
   - **旧坐标兼容**：`btf_desktop_icon_positions` 中已收纳应用的旧坐标会被忽略，越界坐标自动收敛、冲突自动避让，保证新图标集合不重叠、不越界。
   - **排列图标**：清除自定义位置，把所有图标整齐归位到左侧默认纵列。
5. **右侧未来挂件**（`scripts/os/widgets.js` + `styles/widgets.css`）：Longhorn 风格半透明毛玻璃挂件组，随 Luna / Chrome / Aero 主题变换玻璃高光、圆角、模糊度与配色：
   - 发光轨道指针大时钟（SVG 实时走针 + 柔和发光秒针 + 2026 日期与星期）；
   - 一键「时空视觉切换」胶囊：`2001 Luna` / `2003 Chrome` / `2006 Aero`；
   - 2026 轨道气象 & 量子信号波形（Canvas 实时流动脉冲波）；
   - 机主最新日志速览卡：读取 `posts/index.json` 展示最新文章标题与日期，点击直接打开 `blog` 并定位到该文章；
   - 右键菜单可「隐藏 / 显示未来挂件」，偏好持久化到 `localStorage`（`btf_future_widgets_visible`）；≤768px 自动隐藏，不遮挡网格启动器。
6. **窗口**：拖拽标题栏移动、四边及四角 8 向缩放（贴边缩放热区向外多探出 2px，拖动时整页禁止选中文字）、双击标题栏最大化、最小化（约 160ms 缩小淡出过渡）、还原（约 160ms 过渡回来）、关闭；每个应用都是单例，关闭后重新打开会保留之前的状态（当前文章、筛选、字号、对话记录、预订记录、选装配置、访客计数……）。
7. **开始菜单 / 任务栏**：开始按钮 → 左侧「未来程序」（第 1 项「我的日志」）、右侧「我的时空」（显示属性、关于本机、关机）；托盘有音量开关、量子网络、永远显示 2026 的时钟。点击「量子网络」图标会弹出半透明全息浮窗：纯 Canvas 实时旋转的青蓝色线框全息地球仪与轨道光环，显示「时空链路状态：2003 基准站 ↔ 2026 现实信号 · 量子同步在线」「延迟：0.04 ms」「当前主题材质」；点击外部、再次点击图标或按 `Esc` 关闭。
8. **关机 / 重新通电**：开始菜单或对管家说「关机」→「现在可以安全地关闭时间机器了」→ 点击「重新通电」再次体验开机动画（关机画面直接刷新也会重播开机）。
9. **时空悖论蓝屏彩蛋**：对机器人管家说「蓝屏 / BSOD / 毁灭吧 / 时间悖论」（先回复一句调侃再触发），或在「关于本机」里连续点击版本号文字 5 次（1.3 秒内连续才算），会进入纯蓝底白字等宽字体的幽默蓝屏（`ERROR: TIME_PARADOX_2026`）。按任意键或点击画面立即关闭回到桌面，不关闭任何已开窗口、不丢失任何状态。
10. **千禧随身听 2003**（`player`）：Winamp / 千千静听 × Y2K 液态铬金属拉丝面板 + 暗黑荧光青蓝 LCD 显示屏 + 玻璃高光胶囊按键，默认 560×540（最小 380×420）：
    - **Tab 1「千禧电台（网易云歌单）」**（默认选中）：顶部 LCD 跑马灯显示 `profile.music.neteaseTitle` + 14 条柔和律动模拟频谱；主体为官方网易云外链播放器 iframe（`https://music.163.com/outchain/player?type=0&id=<neteasePlaylistId>&auto=0&height=430`），加载时显示浅底加载提示层「正在连接网易云音乐外链播放器…」（iframe `load` 后淡出，网络较慢 / 被拦截时保留提示与备用入口，避免死黑空框）；若 `profile.music.bilibiliBvid` 非空则自动显示「网易云歌单 / B 站怀旧电台」切换；底部提供 QQ 音乐原歌单收藏外链与「网易云原页打开 ↗」备用按钮（新标签打开官方歌单原页）。
    - **Tab 2「未来合成 & 本地拖歌（真 FFT 频谱）」**：顶部实时 FFT 频谱 LCD（`AnalyserNode`，点击切换「青蓝渐变柱状 + Peak Hold 峰值缓慢下落」/「液态霓虹波形」）；内置 3 首原创 Web Audio 实时合成纯音乐（`01. Bliss Horizon (2003)`、`02. Liquid Chrome Orbit`、`03. Aqua Eco-Dome`），支持上一首 / 下一首 / 播放暂停 / 列表循环 ↔ 单曲循环 / 音量滑块 / 静音按钮，并跟随系统全局静音；支持「导入本地音频」按钮或直接把 `.mp3 / .wav / .ogg / .flac` 拖入面板，使用 `URL.createObjectURL` + `MediaElementAudioSourceNode` 接入同一个 `AnalyserNode`。
    - **生命周期**：最小化窗口时继续后台播放；关闭窗口时停止合成器 / 本地音频、关闭 AudioContext、取消 animationFrame 与定时器并释放全部 ObjectURL；关闭重开后保留 tab、选中曲目、循环模式、频谱风格、音量等状态。
11. **屏幕保护程序**：在「显示属性 → 屏幕保护程序」中选择款式并预览：
    - `折射玻璃大气泡`：透明底直接叠加在当前桌面之上（不遮黑屏），20~28 个带彩虹薄膜干涉边缘与弧形高光的玻璃肥皂泡漂浮、互相弹性碰撞并撞壁反弹；
    - `经典 3D 彩色管道`：纯黑底，3D 透视投影空间网格中不断 90° 拐弯延伸的红 / 蓝 / 绿 / 金 / 青高光圆柱与球形弯头，画满一轮后柔和淡黑重开，偶尔亮起发光节点；
    - `3D 曲速星空隧道`：纯黑深空，带透视拖尾的 3D 星点与淡青蓝全息光环迎面飞掠；
    - 空闲等待可选 `关闭自动启动 / 1 分钟 / 3 分钟 / 5 分钟`（默认 3 分钟，存 `localStorage`）；在开机画面、关机画面、蓝屏与博客专注阅读模式下不会自动触发；「立即预览」延迟 250ms 进入全屏（`z-index: 4500`），移动鼠标超过 15px、点击或按任意键平滑退出，退出后无残留 animationFrame。
12. **全息通讯 2003**（`holo-messenger`）：经典 MSN / QQ 2003 左右分栏（左侧在线联系人与全息蓝光扫描头像 + 在线绿点；右侧气泡聊天 + 快捷回复 + 自由输入 + 「窗口抖动」+「重置对话」），移动端自动切换联系人列表 ↔ 聊天区：
    - **2003 年的自己**：跨时空问候与温情幽默分支；问「最新文章 / 博客 / 日志」会读取 `posts/index.json` 播报机主真实最新日志标题、日期与分类，并给出「打开我的日志」一键按钮；
    - **月球广寒宫酒店 · 前台小林**：回复「2026 年月球还没有酒店」会触发短暂乱码抖动，随后发来「延期致歉电子券」与一键打开 `lunar-travel` 按钮；
    - **星际驾校 · 王教练**：切进聊天或选择回复时触发一次 0.45s 窗口外框高频抖动（Nudge + 系统提示音），催促练飞天车并可一键打开 `skycar`；
    - 自由输入走本地关键词规则 + 各角色人设吐槽（飞行汽车 / 月球 / 2026 / 音乐 / 扫雷 / 抖动回抖等）；工具栏发送抖动会插入「你发送了一个全息闪屏振动」系统消息并有 2 秒冷却；每个联系人的聊天记录与剧情节点保存在 `ctx.setState`。
13. **经典扫雷 · 量子排雷 2026**（`minesweeper`）：经典 2001–2003 凸起 3D 灰格 + 红色七段 LED（剩余雷数 / 已用秒数）+ 居中状态笑脸（点击重开、按住格子惊讶、踩雷晕眩、胜利戴墨镜）：
    - 桌面三档难度 `初级 9×9 · 10 雷` / `中级 16×16 · 40 雷` / `高级 24×16 · 72 雷`；移动端（≤768px）自动提供竖屏适配的 `9×9` 与 `9×12 · 20 雷`，格子随容器自适应且可轻松点按；
    - 首击必安全（首次点击才布雷，首击格及周围 8 格无雷）、空白格 BFS 自动展开、右键插旗 → 问号 → 取消、数字周围旗数一致点击快速展开（Chording）、显眼「模式：挖雷 / 插旗」切换（触屏单指友好）；
    - 各难度最佳通关秒数持久化到 `localStorage`（`btf_minesweeper_best_v1`），操作与胜负均有系统音效反馈。
14. **复古时光留言板**（`guestbook`）：2000 年代个人主页 / 贴吧楼层留言簿（`#1`、`#2`…楼层号、时间标签、5 种千禧心情单选 `😊 开心 / 🚀 期待未来 / 🤔 思考中 / 🎵 听歌路过 / ✨ 打卡`）：
    - `profile.giscus.repoId` 为空时：默认本地时光留言簿，预置 3 条 2003 穿越感留言（2003 年网吧夜班少年 / 宁静海基地邮差 / 来自 2026 的路人），访客可填写昵称、选心情、提交纯文本留言（严格 `textContent` 渲染防 XSS，localStorage 持久化，可删除自己刚发的本地留言），底部低调提示配置 `data/profile.js` 的 `giscus` 即可升级；
    - `profile.giscus.repoId` 非空时：自动加载官方 `https://giscus.app/client.js` 呈现真实 GitHub Discussions 全网留言，同时保留顶部「复古本地草稿板」切换标签。
15. **2003 未来展厅**（`showcase-folder`）：原创 45° 伪 3D 透明蓝玻璃文件夹图标 `assets/icons/folder.svg`，窗口采用经典 2003 资源管理器平铺视图 —— 顶部地址栏「时空电脑 > 2003 未来展厅」+ 左侧 XP 蓝色任务窗格（展厅导览 / 打开方式 / 展品清单）+ 右侧 5 张大图标展品卡片（含一句话说明与「打开 →」提示）。桌面端单击选中、双击打开；移动端（≤768px）单击卡片直接打开；对管家说「打开展厅」「2003 未来展厅」「资源管理器」也可打开。

## 应用清单

| 应用 | 说明 |
|---|---|
| **我的日志**（`blog`） | 双栖个人博客：博主名片（含 GitHub 链接）/ 分类筛选 / 本地搜索 / RSS 订阅；新视觉横幅 + 文章时间线 ↔ 阅读器；复制直达链接、字号 A- / 默认 / A+、专注阅读纸感覆盖层、标签筛选、上一篇 / 下一篇；代码块一键复制、自动可折叠目录 + 回到顶部、复古「2003 图片查看器」灯箱；详见下文 |
| **2003 未来展厅**（`showcase-folder`） | 经典 2003 资源管理器平铺视图文件夹：地址栏「时空电脑 > 2003 未来展厅」+ 左侧任务窗格 + 5 个大图标展品卡片（月球国际旅行社 / 飞天汽车 4S 店 / 未来网 / 经典扫雷 · 量子排雷 2026 / 机器人管家），桌面双击 / 移动端单击打开，为桌面减负 |
| **未来对照 TimeCheck 2026** | 「时空校准器 v2026.12 — 现实校验模块」：12 条 2003 年的未来预言，按已实现 4 / 部分实现 5 / 落空 3 筛选，手风琴展开「2003 年的说法 vs 2026 年的实际」 |
| **机器人管家** | 本地规则引擎离线待命：打开/关闭应用（含「打开博客」「看日志」「最新文章」「关于博主」「打开音乐 / 放首歌 → 千禧随身听」「全息通讯 / 聊天 / 找人聊 / msn → 全息通讯 2003」「扫雷 / 玩游戏 / 排雷 → 量子排雷 2026」「留言板 / 留言 / guestbook → 时光留言板」「打开展厅 / 2003 未来展厅 → 2003 未来展厅」）、切换主题、静音、关机、启动屏保预览（「打开屏保」「气泡屏保」「3D 管道」「星空屏保」）、闲聊；支持接入外部 Agent（见下） |
| **月球国际旅行社** | 月海七日游 / 环形山蜜月 / 地球观测站 3 个套餐（原创配图）、2003 年网友评价、假在线预订与登记记录 |
| **飞天汽车 4S 店** | 星云 S1 / 银翼 GT 2026 / 生态方舟 EcoVan 3 款车型（原创配图）、车漆颜色、选装配置、实时总价与 36 期月供、空中高速路况、预约试飞；移动端 390px 下车型 Tab 完整显示不截断 |
| **未来网** | IE6 时代浏览器外壳 + 2000 年代中文门户页：CSS 滚动公告、8 条「2003 年的未来新闻」、像素风访客计数器（每次打开 +1）、闪烁的「建站中」徽章；首页带「机主最新日志」直链卡片，友情链接页提供机主 GitHub 入口（`data/profile.js` 的 `socials`；`friends` 非空时才额外显示真实友链） |
| **回收站** | 6 个虚构彩蛋文件，双击预览 2003 年脑洞正文；「清空回收站」先问「这些未来还没有过时，确定删除？」，可「还原这些梦想」 |
| **千禧随身听 2003**（`player`） | 千禧电台（网易云官方外链 iframe + 预留 B 站怀旧电台切换 + QQ 音乐收藏）/ 未来合成 & 本地拖歌（3 首原创 Web Audio 合成纯音乐 + `.mp3/.wav/.ogg/.flac` 拖入 + 真实 FFT 频谱柱状 / 液态霓虹波形）；最小化后台播放、关闭彻底清理、状态保留 |
| **全息通讯 2003**（`holo-messenger`） | MSN / QQ 2003 分栏式全息聊天：3 位时空联系人（2003 年的自己 / 月球酒店前台小林 / 星际驾校王教练）分支剧本 + 自由输入关键词规则、最新日志播报与一键打开博客 / 月球旅行社 / 飞天汽车 4S 店、乱码抖动 + 延期致歉电子券、0.45s 窗口抖动 Nudge（2 秒冷却）、聊天记录与剧情节点持久化 |
| **经典扫雷 · 量子排雷 2026**（`minesweeper`） | 3D 灰格 + 红色七段 LED + 状态笑脸；桌面三档 / 移动端 9×9 与 9×12；首击必安全、BFS 展开、右键插旗/问号/取消、Chording 快速展开、挖雷/插旗模式切换、各难度最佳秒数 localStorage 持久化 |
| **复古时光留言板**（`guestbook`） | 论坛楼层留言簿（楼层号 / 时间 / 5 种心情单选 / 纯文本防 XSS）；默认本地 localStorage 留言 + 删除本地新帖；`profile.giscus` 配置后自动加载 Giscus GitHub Discussions 全网留言并保留本地草稿板切换标签 |
| **显示属性** | 经典 XP 双标签页：**主题与外观**（三套主题单选即时预览并切换，保留应用 / 取消 / 确定）+ **屏幕保护程序**（显示器实时缩略预览、4 款下拉、空闲等待时间、立即预览） |
| **关于本机** | 系统版本 `Version 2003 (Build 2026.12)`、虚构硬件规格、**当前机主 · About Me**（读取 `data/profile.js`，含 GitHub 与个人作品站链接）与原创声明；连续点击版本号 5 次触发时空悖论蓝屏彩蛋 |

## 双栖个人博客「我的日志」

- **左侧栏**：博主名片（头像读取 `profile.avatar`，默认 `assets/apps/blog-avatar.jpg` + 昵称 + 签名 + 文章 / 分类 / 标签 / 字数统计 + GitHub 链接）、分类筛选（`全部` / `技术折腾` / `思考随笔`）、本地关键词搜索（标题 / 摘要 / 标签 / 分类）、RSS 订阅（`rss.xml`）。
- **右侧主区**：顶部横幅改用 `<img class="blog-banner-img" loading="lazy">` 读取 `profile.banner`（默认 `assets/apps/blog-banner.jpg` 未来客厅横幅），点击横幅可打开图片查看器；「文章时间线列表 ↔ 正文阅读视图」平滑切换，列表按日期倒序并展示置顶 / 分类 / 标签 / 阅读时长。
- **阅读器工具栏**：`← 返回列表`、`复制直达链接`（写入剪贴板并弹 toast）、字号切换 `A- / 默认 / A+`、`专注阅读`（全屏不透明柔和护眼纯色 `#f3ecd9` 覆盖层，层级高于任务栏，按 `Esc` 或点击「退出专注阅读」退出，移动端同样适配；窄屏阅读时自动收起侧栏）。
- **代码块一键复制**：文章正文每个 `<pre>` 代码块右上角自动注入小巧的「复制」按钮（语言标签移到左上角），点击复制纯代码文本并显示「已复制」，1.5 秒后自动恢复为「复制」；复制失败时回退到隐藏 textarea + `execCommand`。
- **自动目录（TOC）+ 回到顶部**：当文章包含 2 个及以上 `h2` / `h3` 标题时，正文前自动生成可折叠的轻量目录条（`目录 · N 节`，点击平滑滚动定位到对应标题并短暂高亮，`h3` 缩进显示）；长文滚动超过 260px 后右下角显示「↑ 顶部」悬浮按钮，点击平滑回到顶部并自动隐藏。专注阅读模式同样具备目录、回到顶部与复制按钮。
- **复古「2003 图片查看器」灯箱**：点击正文图片或博客横幅弹出带渐变高光边框、经典蓝色标题栏的图片查看器预览原图（`z-index: 2650`，高于专注阅读覆盖层），点击遮罩、右上角关闭按钮或按 `Esc` 关闭；在专注阅读中按 `Esc` 先关灯箱、再按一次才退出专注阅读。
- **正文底部**：可点击的标签（点击即回列表按标签筛选）与「上一篇（更新）/ 下一篇（更早）」导航。
- **Hash 路由**：`#/post/<slug>` 直达文章、`#/blog` 博客列表；在博客内切换文章 / 返回列表会同步 `location.hash` 与 `document.title`，并响应浏览器前进 / 后退（`hashchange`）。
- **状态保留**：当前文章、当前视图、分类 / 标签 / 搜索筛选与字号都会在关闭重开后恢复。
- **安全渲染**：`scripts/lib/markdown.js` 先把文本做 HTML 转义再解析 Markdown，支持标题 h1–h4、粗体 / 斜体、行内代码、多行围栏代码块、引用块、无序 / 有序列表、表格、分割线、链接与图片，并过滤 `javascript:` / `data:` 等危险链接；渲染出的图片统一带 `loading="lazy" decoding="async"`。

## 写文章：`posts/` 与 `tools/sync_posts.py`

新增文章只需要两步：

```bash
# 1. 在 posts/ 下新建 <slug>.md（文件名即直达链接里的 slug），顶部写 frontmatter
# 2. 重新生成 posts/index.json 与 rss.xml
python tools/sync_posts.py
```

frontmatter 示例（预设分类只有 **技术折腾** 与 **思考随笔**）：

```markdown
---
title: 文章标题
date: 2026-12-17
category: 技术折腾
tags: ["零依赖", "原生前端"]
summary: 列表与 RSS 中展示的摘要。
pinned: false
---

正文从这里开始，支持标题、列表、表格、代码块、引用、链接与图片……
```

脚本只使用 Python 3 标准库：校验 frontmatter 字段与分类、按日期倒序排序、统计字数与阅读时长，然后写出 `posts/index.json` 与标准 RSS 2.0 的 `rss.xml`（RSS 的站点标题 / 链接 / 描述来自 `data/profile.js` 的 `site` 区块）。校验失败时不会覆盖现有文件，并以非零状态退出。

> 仓库根目录的 `.nojekyll` 让 GitHub Pages 直接按原样提供 `posts/*.md`、`posts/index.json` 与 `rss.xml`，不经过 Jekyll 转换（否则 `.md` 会被转换成 `.html`，浏览器端就取不到原始 Markdown 了）。

## 只改一个文件：`data/profile.js`

`data/profile.js` 集中存放机主配置，改这一个文件即可全站更新：

- `site`：站点标题、网址、描述、作者、语言（`tools/sync_posts.py` 也会读取它生成 RSS）
- `nickname` / `signature` / `about`：昵称（当前为 `Jamie`）、一句话签名、About Me 简介
- `avatar` / `banner`：头像与博客横幅（当前指向新视觉素材 `assets/apps/blog-avatar.jpg` 与 `assets/apps/blog-banner.jpg`）
- `socials`：社交链接（默认只保留自己的 GitHub：`https://github.com/Kasyou`）
- `portfolioTitle` / `portfolioUrl`：个人作品站标题与网址（当前 `Jamie · 作品站` → `https://jamie-protfolio.netlify.app/`）；桌面 `.lnk` 快捷方式与「关于本机」的 About Me 链接都读取这两个字段
- `music`：千禧随身听配置 —— `neteasePlaylistId: "13336104463"`、`neteaseTitle`、`bilibiliBvid`（预留，填入 BV 号后 Tab 1 自动出现 B 站怀旧电台切换）、`qqPlaylistUrl`、`qqPlaylistTitle`
- `giscus`：留言板的 GitHub 全网留言配置 —— 默认 `repo / repoId / category / categoryId` 均为空（本地时光留言簿）；在仓库安装 Giscus App、于 https://giscus.app 生成参数后填入并重新部署，即可自动加载官方 Giscus 评论并保留顶部「复古本地草稿板」切换标签（`mapping` 默认 `pathname`）
- `friends`：可选友链数组，默认留空 `[]`；非空时才会出现在「未来网 → 友情链接」（博客侧栏不展示友链）

## 三套主题

在「显示属性」中切换，或对机器人管家说「切换到 Aero」「换成铬金属」「回到经典 XP」。主题通过 `<html data-theme="luna | chrome | aero">` 切换，CSS 变量拆为两层：

- `--os-*` 外骨骼层：标题栏渐变、窗口边框、任务栏、开始按钮、菜单、托盘、强调色
- `--mat-*` 材质层：圆角弧度、玻璃模糊度 `backdrop-filter`、高光反射条、阴影与倒角

| 主题 | 壁纸 | 气质 |
|---|---|---|
| `luna` Luna 2001 | `assets/wallpapers/luna.jpg` | XP 蓝 · 晴空草坡悬浮城 · 2001 塑料高光感 |
| `chrome` Chrome 2003 | `assets/wallpapers/chrome.jpg` | Y2K 液态铬金属 · 轨道都市 · 靛蓝银 |
| `aero` Aero 2006 | `assets/wallpapers/aero.jpg` | Frutiger Aero 毛玻璃 · 碧水绿叶生态穹顶 |

壁纸按需加载：`styles/themes.css` 只保留各主题底色兜底，`--os-wallpaper` 由 `scripts/os/theme.js` 在首屏与切换主题时按当前激活主题动态写入，首屏只请求当前主题壁纸（默认 `luna.jpg`），切换主题时才加载对应壁纸。壁纸之上还有一层轻量 `<canvas id="desktop-fx-canvas">`：`luna` 飘动微光气泡与白色飞行光轨、`chrome` 星芒微粒与全息网格扫描、`aero` 上升的彩虹折射气泡（粒子数 ≤ 25，尊重 `prefers-reduced-motion`）。

## 机器人管家与 `window.BTF` Agent 接口

默认适配器 `local-butler` 在本机解析中文 / 英文指令（离线、不发起任何网络请求）：

- 打开 / 关闭：「打开未来对照」「关闭未来网」「看看飞天汽车」「打开显示属性」
- 博客与机主：「打开博客」「看日志」「最新文章」（直接翻到最新一篇）「关于博主」（打开关于本机的 About Me）
- 音乐播放器：「打开音乐」「放首歌」「千禧随身听」→ 打开 `player`
- 新程序：「全息通讯 / 聊天 / 找人聊 / msn」→ `holo-messenger`；「扫雷 / 玩游戏 / 排雷」→ `minesweeper`；「留言板 / 留言 / guestbook」→ `guestbook`
- 未来展厅：「打开展厅 / 2003 未来展厅 / 资源管理器」→ `showcase-folder`；收纳其中的 5 个程序仍可直接语音打开（如「打开月球旅行社」「看看飞天汽车」「打开未来网」「来局扫雷」「打开机器人管家」）
- 屏幕保护：「打开屏保」「气泡屏保」「3D 管道」「星空屏保」→ 预览对应屏保（动作 `start-screensaver`）
- 切换主题：「切换到 Aero」「换成铬金属」「回到经典 XP / Luna」
- 声音：「静音」「打开声音 / 取消静音」
- 关机：「关机」「关闭时间机器」
- 彩蛋：「蓝屏」「BSOD」「毁灭吧」「时间悖论」→ 先调侃一句，再触发时空悖论蓝屏（动作 `bsod`）
- 闲聊：「现在几几年」「你是谁」「2026 年有飞行汽车吗」「帮助」

在浏览器控制台可以把管家换成任意外部适配器：

```js
window.BTF.registerAgent({
  name: 'my-agent',
  async send({ messages, context }) {
    // messages: [{ role: 'user' | 'butler', text }]
    // context: { openApps, activeApp, theme, muted, availableApps, availableThemes, time }
    const last = messages[messages.length - 1]?.text || '';
    if (last.includes('主题')) {
      return {
        text: '好的，这就为您换成 Aero 主题。',
        actions: [{ type: 'set-theme', theme: 'aero' }],
      };
    }
    return { text: '收到：' + last, actions: [] };
  },
});

window.BTF.getAgentInfo(); // { name: 'my-agent', kind: 'external', isDefault: false, ... }
window.BTF.getContext();   // 当前 context 快照
window.BTF.resetAgent();   // 切回默认 local-butler
```

- 每次调用 `send` 前系统自动注入最新 `context` 快照；返回的 `actions` 由系统统一路由。
- 支持的动作：`{ type: 'open-app', app, params? }`、`{ type: 'close-app', app }`、`{ type: 'set-theme', theme }`、`{ type: 'set-muted', muted }`、`{ type: 'shutdown' }`、`{ type: 'bsod' }`、`{ type: 'start-screensaver', saver }`（`bubbles` / `pipes` / `starfield`）。
- 管家窗口底部的「适配器状态 / 开发者接口说明」面板可查看当前适配器并一键复制接入示例；适配器切换时管家会收到状态通知并在对话里提示。

## 目录结构

```text
BackToTheFuture/
├─ index.html
├─ rss.xml                    # 由 tools/sync_posts.py 生成的标准 RSS 2.0
├─ design.md                  # 设计文档
├─ IMPLEMENTATION.md          # 接口契约与分步开发交接手册（v1 基线）
├─ README.md
├─ LICENSE                    # MIT
├─ preview.png                # 仓库预览图
├─ .gitignore
├─ data/
│  ├─ profile.js              # 博主配置（昵称 / 签名 / About Me / GitHub / 作品站 / 音乐歌单 music / 留言板 giscus / 横幅 / 头像；可选 friends 默认留空）
│  └─ holo-contacts.js        # 全息通讯 3 位时空联系人的剧本树与本地关键词规则
├─ posts/
│  ├─ index.json              # 文章索引（由 sync_posts.py 生成）
│  ├─ 2003-future-os.md       # 示例文章 · 技术折腾
│  └─ letter-to-2026.md       # 示例文章 · 思考随笔
├─ tools/
│  └─ sync_posts.py           # 零依赖 Python 3 文章同步脚本（索引 + RSS）
├─ styles/
│  ├─ base.css                # Reset、字体栈、基础工具类、滚动条、响应式
│  ├─ themes.css              # 三套主题 --os-* / --mat-* 双层变量（壁纸 URL 由 theme.js 按需动态写入）
│  ├─ desktop.css             # 开机/关机画面（3D 玻璃环位图徽标）、壁纸与动效层、图标/自由拖拽/橡皮筋、刷新闪屏动效、任务栏、开始菜单、右键菜单、全息网络浮窗、蓝屏彩蛋
│  ├─ widgets.css             # 右侧 Longhorn 玻璃挂件（主题变量、时钟、主题胶囊、气象波形、最新日志）
│  ├─ screensaver.css         # 全屏屏保覆盖层（z-index 4500、透明气泡叠加 / 纯黑管道与星空）
│  ├─ windows.css             # 窗口外框、最小化/还原 160ms 过渡、标题栏、三按钮、8 向缩放热区、系统对话框
│  └─ apps/                   # 14 个应用样式（blog + showcase-folder + player + holo-messenger + minesweeper + guestbook + 8 个 v1 应用）
├─ scripts/
│  ├─ main.js                 # 开机/刷新/关机生命周期、Hash 路由、OS 装配、挂件/屏保/彩蛋接入、window.BTF
│  ├─ os/                     # state / audio / theme（壁纸按需加载）/ dialogs / wm / desktop / startmenu / widgets / screensaver
│  ├─ lib/                    # markdown.js（零依赖安全 Markdown 渲染器）
│  ├─ apps/                   # registry + 14 个应用模块（blog + showcase-folder + player + holo-messenger + minesweeper + guestbook + 8 个 v1 应用）
│  └─ agent/                  # bridge.js（注册中心与动作路由）+ local-butler.js（默认离线适配器）
└─ assets/
   ├─ boot-emblem.jpg         # 开机画面 3D 四色玻璃环徽标（1024×1024 纯黑底，lighten 混合 + 径向蒙版）
   ├─ icons/                  # 21 个原创 SVG：应用/系统图标 + blog.svg + avatar-default.svg + portfolio.svg + player.svg + holo-messenger.svg + minesweeper.svg + guestbook.svg + folder.svg（start.svg 为时光之环徽标）
   ├─ wallpapers/             # luna.jpg / chrome.jpg / aero.jpg
   └─ apps/                   # lunar-*.jpg ×3、skycar-*.jpg ×3、blog-avatar.jpg、blog-banner.jpg
```

依赖方向是单向的：`state.js` 是最底层；`apps/*.js` 不直接 import 窗口管理器、主题管理器或 OS 模块，只通过 `mount(container, ctx)` 注入的 `ctx`（`getState / setState / openApp / closeSelf / setTheme / getTheme / setMuted / isMuted / shutdown / playSound / showDialog / showToast / triggerBsod / startScreensaver / getScreensaverSettings / setScreensaverSettings / createScreensaverPreview / agentBridge`）调用系统能力；模块之间通过 `state.js` 的轻量事件总线通信。`widgets.js` 与 `screensaver.js` 只依赖 `state.js`，通过 `main.js` 注入的回调工作。

## 交互与兼容说明

- 推荐使用最新版 Chrome / Edge / Firefox / Safari。
- 「千禧随身听 2003」的网易云 / B 站 / QQ 音乐外链为官方 HTTPS 外链，需联网并遵循对应平台的可播放性；内置 3 首原创合成曲与本地拖歌播放完全离线可用（需要用户点击播放以解锁 Web Audio / 媒体播放）。本地拖入的曲目以 `URL.createObjectURL` 读取，仅存在于当前窗口会话，关闭播放器后自动释放且需重新拖入。
- 屏保设置保存在 `localStorage`（`btf_screensaver_id` / `btf_screensaver_wait`），自动启动默认等待 3 分钟；立即预览 / 管家指令启动的全屏屏保退出后不影响已打开窗口。
- 留言板本地模式与扫雷最佳纪录均只保存在当前浏览器的 `localStorage`（`btf_guestbook_entries_v1` / `btf_minesweeper_best_v1`）；启用 Giscus 后评论显示在 GitHub Discussions，需要联网并登录 GitHub 账号。全息通讯的「读取最新日志」会请求同源 `posts/index.json`（本地与 GitHub Pages 均可离线/在线使用，不依赖第三方服务）。
- 壁纸按需加载：首屏仅请求当前激活主题的壁纸（默认 `luna.jpg`），切换主题时才动态加载对应壁纸；博客 / 展示应用中的封面图（博客横幅、头像、文章图片、旅行套餐图、飞天汽车展车图、展厅图标等）统一使用 `loading="lazy" decoding="async"`，不阻塞首屏。
- 分享卡片：`index.html` 的 `<head>` 已补全 `og:type`、`og:title`、`og:description`、`og:image`（指向 `assets/wallpapers/luna.jpg` 的绝对地址）、`twitter:card` 等 Open Graph / Twitter 元标签。
- 移动端（≤768px）：全息通讯自动切换「联系人列表 ↔ 聊天区」（带返回按钮）；扫雷自动提供 9×9 与 9×12 竖屏难度、格子自适应放大并可单指点按；留言板表单单列排布；2003 未来展厅任务窗格折叠为顶部紧凑导览条、展品卡片单击直接打开；博客目录 / 图片灯箱 / 专注阅读均适配 390px 且无横向溢出。
- 移动端（`≤ 768px`）：右侧未来挂件自动隐藏；桌面图标变为网格启动器，单击直接打开应用（包括作品站快捷方式）；不启用橡皮筋框选与图标自由拖拽；窗口强制全屏（隐藏最大化与缩放手柄）；任务栏保留，全息网络浮窗、蓝屏、千禧随身听与屏保同样适配 390px 手机且无横向溢出。博客在窄屏下把侧栏折成顶部紧凑条，阅读文章时自动收起侧栏，专注阅读覆盖层同样适配手机。
- Hash 路由：`#/post/<slug>` 与 `#/blog` 直达链接会在首次打开时跳过开机动画；博客内导航会同步 hash 与 `document.title`，支持浏览器前进 / 后退。
- 点击开机画面或桌面任意位置后解锁 Web Audio；静音开关在托盘与管家指令中都可控制。
- 若浏览器禁用了 `sessionStorage`，刷新后会重新播放开机动画（功能不受影响）。
- 博客索引与 RSS 是静态文件：新增 / 修改文章后记得运行 `python tools/sync_posts.py` 再提交；文章配图请使用相对项目根目录的路径（如 `assets/...`），以便在 GitHub Pages 子路径下正常显示。
- CSS 中使用了 `color-mix()`、容器查询 `@container` 等现代标准特性，旧版浏览器可能缺少部分视觉效果。

## 原创声明

BackToTheFuture OS 2026 是一个原创概念作品：界面、图标、壁纸、文案、音效均为原创绘制、生成或实时合成，零第三方版权素材。文中提及的年份、公司或产品名称仅作为时代背景的虚构叙事与彩蛋，不代表任何关联或背书。回收站里的「Windows_Longhorn_保密设计稿.ppt」等文件内容纯属虚构玩笑。

更多设计背景见 [design.md](./design.md)，工程契约见 [IMPLEMENTATION.md](./IMPLEMENTATION.md)。

## License

MIT © 2026 Kasyou — 见 [LICENSE](LICENSE)。
