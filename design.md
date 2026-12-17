# BackToTheFuture OS 2026 — 设计文档

> 状态：v1、「双栖版个人博客升级」、「Wave 1：未来感注入与桌面交互升级」、「Wave 2：千禧随身听音乐播放器 + 3 款经典 3D 屏幕保护程序」、「Wave 3：全息通讯 + 经典扫雷 + 复古时光留言板」与「终极精修：新视觉素材接入 + 桌面减负文件夹 + 博客专业化 + 手感收口」均已实现并通过验收（运行方式见 [README.md](./README.md)，v1 工程契约见 [IMPLEMENTATION.md](./IMPLEMENTATION.md)，最新变更见文末变更记录）
> 最后更新：2026-12-18

## 1. 概念与设定

**一句话**：把网站做成一台「2003 年公开展出、号称专为 2026 年准备的未来概念机」的操作系统。打开网站 = 给这台机器通电。

- 主题「回到未来」= 回到过去我们想象中的未来：站的不是怀旧，而是 1998–2006 年那代人对 21 世纪的乐观想象。
- 方案选定：**方案 A（2003 年的 2026 概念机）**，而非「一台普通的 2003 年老电脑」。
- 外壳是 2001–2003 年的真实系统语言，内容却是当年幻想的 2026 —— 外老内新，两层并置产生穿越感。
- 历史参照：微软 2002–2004 年展示的 Longhorn（Vista 前身），恰好同时具备 XP 的骨架与玻璃、侧边栏、大时钟等未来感，证明「旧系统 × 未来风格」在历史上本就是一体的。

## 2. 视觉原则

### 双时间层规则

| 层 | 年代 | 内容 |
|---|---|---|
| 外骨骼 | 2001–2003 | Luna 蓝任务栏、绿色玻璃开始按钮、三按钮标题栏、凸起按钮、Tahoma 字体、系统提示音 |
| 内核内容 | 当年幻想的 2026 | 未来版 Bliss 草坡（悬浮城市、太空电梯、飞行汽车轨迹、气泡）、玻璃/水流/铬金属的 App 界面、全息蓝、生态乌托邦 |

### 三种风格的分工与主题

| 主题 id | 名称 | 气质 | 角色 |
|---|---|---|---|
| `luna` | Luna 2001 | XP 蓝 | 默认，负责怀旧的「真」 |
| `chrome` | Chrome 2003 | Y2K 铬金属、透明塑料、蓝紫渐变 | 未来 App 的主视觉 |
| `aero` | Aero 2006 | Frutiger Aero 玻璃、绿叶、水、气泡 | 「生态乌托邦」的梦 |

- Aero 严格说是 2006 年后成型的风格，这里作为「2003 概念机提前设想的未来」出现。
- **主题双层 CSS 变量体系**：在「显示属性」中切换，拆分为外骨骼层（标题栏渐变、三按钮造型、任务栏、开始菜单、窗口边框）与材质层（圆角弧度、`backdrop-filter` 玻璃模糊度、高光反射条、阴影与对比度），拉开 2001 塑料感 / 2003 液态铬金属 / 2006 毛玻璃的质感差异。
- **壁纸路线（选项 B）**：三套主题各配一张原创生成高清壁纸（`luna` 晴空草坡悬浮城 / `chrome` Y2K 蓝紫铬金属轨道城 / `aero` 水滴极光生态穹顶），随主题联动切换，并在前端叠加轻量 Canvas/CSS 动效层（飘动云层、飞行汽车光轨、上升气泡）。
- **图标风格**：全部采用带高光、渐变与 45° 伪 3D 体积感的原创 SVG 图标，契合千年之交的视觉语言。

### 版权底线

- 全部原创重制：壁纸为原创生成资源，图标与音效为原创绘制或实时合成，不直接用微软 Bliss 原图、原版图标、原版音效、Windows 字样或商标。
- 字体使用系统字体栈（Tahoma / Verdana / SimSun / Microsoft YaHei 等），不引入外部 CDN。

## 3. 系统外壳

- **开机**：简化为黑屏通电 Logo + 滚动进度条（`BackToTheFuture OS · Designed in 2003 · For the year 2026`），点击可加速跳过，自动进入桌面；开机徽标使用 3D 四色玻璃环位图 `assets/boot-emblem.jpg`（`.boot-logo-img`，`mix-blend-mode: lighten` + `mask-image: radial-gradient(circle, #000 58%, transparent 82%)` 无痕融入 `#000000` 纯黑底）；通过 `sessionStorage` 控制刷新与重开行为——同一标签页刷新跳过开机直接进桌面，关闭窗口/标签页后重新打开则重新开机。
- **首屏焦点**：进入桌面后自动打开核心应用 `TimeCheck 2026`，并在托盘弹出经典黄色气泡提示（检测到当前年份已到达 2026，现实校验模块已就绪）。
- **桌面**：三套主题联动的原创未来版壁纸（按需加载：首屏只请求当前激活主题壁纸，切换主题时由 `theme.js` 动态写入 `--os-wallpaper` 加载对应壁纸）+ 轻量动态叠加层；桌面端图标双击打开、单击选中；右键菜单（刷新带 120ms 闪屏重绘微动效、排列图标、显示/隐藏未来挂件、显示属性、关于本机）。桌面精简为 8 项常用入口（我的日志 / TimeCheck 2026 / 2003 未来展厅 / 千禧随身听 / 全息通讯 / 留言板 / Jamie · 作品站 `.lnk` / 回收站），月球国际旅行社、飞天汽车 4S 店、未来网、经典扫雷、机器人管家 5 个程序收纳进「2003 未来展厅」资源管理器文件夹（开始菜单与管家仍可直达）；旧 `localStorage` 自定义坐标自动忽略已收纳 id、越界收敛、冲突避让。桌面端（>768px）支持橡皮筋蓝框多选、图标自由拖拽（超过 6px 才触发，固定 96×98 网格吸附、自动避让、不超出任务栏上方，坐标存 `localStorage`）与「排列图标」清除自定义位置归位左侧默认纵列；移动端保持网格启动器单击打开。个人作品站 `.lnk` 快捷方式（`assets/icons/portfolio.svg`，左下角快捷方式箭头徽章，双击/移动端单击在新标签打开 `profile.portfolioUrl`）。
- **右侧未来挂件（Longhorn 风格）**：`scripts/os/widgets.js` + `styles/widgets.css`，桌面右侧半透明毛玻璃挂件组：发光轨道指针大时钟（SVG 实时走针 + 柔和发光秒针 + 2026 日期）、一键「时空视觉切换」胶囊（2001 Luna / 2003 Chrome / 2006 Aero）、2026 轨道气象 & 量子信号波形（Canvas 实时脉冲波）、机主最新日志速览卡（读取 `posts/index.json`，点击直达 `blog` 并定位文章）。随三套主题变换玻璃高光、圆角、模糊度与配色；右键可显示/隐藏并持久化到 `localStorage`；≤768px 自动隐藏。
- **窗口**：拖拽移动、四边及四角拖拽缩放（受最小宽高与视口边界约束）、点击聚焦、最小化、最大化、关闭；最小化 / 还原带约 160ms 的轻量 `transform + opacity` 过渡（`.is-minimizing` → `.is-minimized` 隐藏，DOM 与状态完整保留）；双击标题栏最大化；任务栏显示运行中窗口；单例模式（重复打开聚焦/还原已有窗口）；应用状态保留（最小化保留 DOM，关闭重开在内存中保留应用状态）。
- **开始菜单**：左侧「未来程序」列表，右侧「我的时空」（关于本机、显示属性、关机）。
- **关机**：显示「现在可以安全地关闭时间机器了」，并提供「重新通电」按钮可再次体验开机流程。
- **任务栏 / 托盘**：开始按钮、窗口按钮、音量开关、网络图标、时钟显示 **2026**。点击网络图标弹出半透明全息浮窗（纯 Canvas 实时旋转的青蓝色线框全息地球仪 + 轨道光环），显示「时空链路状态：2003 基准站 ↔ 2026 现实信号 · 量子同步在线」「延迟：0.04 ms」「当前主题材质」；点击外部、再次点击图标或按 Esc 关闭。
- **时空悖论蓝屏彩蛋**：管家动作 `bsod`（输入「蓝屏 / BSOD / 毁灭吧 / 时间悖论」先调侃再触发）与关于本机版本号连续点击 5 次双入口；纯蓝 `#0000aa` 白字等宽全屏，按任意键或点击画面立即关闭，不关闭任何窗口、不丢失任何状态。
- **千禧随身听 2003（`player`）**：`scripts/apps/player.js` + `styles/apps/player.css` + `assets/icons/player.svg`，桌面图标与开始菜单左侧注册，默认 560×540 / 最小 380×420。内部采用 Winamp / 千千静听 × 2003 Y2K 液态铬金属拉丝面板 + 暗黑荧光青蓝 LCD + 玻璃高光胶囊按键。Tab 1「千禧电台（网易云歌单）」默认选中，顶部 LCD 跑马灯（`profile.music.neteaseTitle`）+ 14 条模拟律动频谱，主体嵌入官方网易云外链 iframe（`https://music.163.com/outchain/player?type=0&id=<neteasePlaylistId>&auto=0&height=430`，HTTPS 无混合内容）；`profile.music.bilibiliBvid` 非空时显示「网易云歌单 / B 站怀旧电台」切换（`https://player.bilibili.com/player.html?bvid=...&danmaku=0`）；底部 QQ 音乐原歌单外链。Tab 2「未来合成 & 本地拖歌（真 FFT 频谱）」：`<canvas>` 频谱 LCD 接入原生 `AnalyserNode`（fftSize 256），点击切换青蓝渐变柱状（含 Peak Hold 缓慢下落横条）与液态霓虹波形；内置 3 首原创 Web Audio 实时合成纯音乐（`01. Bliss Horizon (2003)` / `02. Liquid Chrome Orbit` / `03. Aqua Eco-Dome`），支持上一首 / 下一首 / 播放暂停 / 列表循环 ↔ 单曲循环 / 音量 / 系统静音联动；本地 `.mp3/.wav/.ogg/.flac` 通过导入按钮或拖入面板加入列表，`URL.createObjectURL` + `MediaElementAudioSourceNode` 接入同一 `AnalyserNode`。最小化窗口继续后台播放；关闭窗口（unmount）自动停止合成器 / 本地音频、关闭 AudioContext、取消 animationFrame 与定时器并释放全部 ObjectURL；状态（tab / 选中曲目 / 音量 / 循环模式 / 频谱风格 / 电台源）通过 `ctx.setState` 保留。
- **3 款屏幕保护程序与显示属性升级**：`scripts/os/screensaver.js` + `styles/screensaver.css`，全屏覆盖层 `z-index: 4500`（高于所有窗口 / 挂件 / 任务栏 / 蓝屏）。`bubbles` 折射玻璃大气泡：透明底直接叠加桌面，20~28 个带彩虹薄膜干涉边缘与弧形高光的玻璃泡（按面积分配数量，移动端同样 20+）缓慢漂浮、弹性碰撞并撞壁反弹（预渲染精灵 + 质量碰撞，60fps 友好）；`pipes` 经典 3D 彩色管道：纯黑底，6×5×7 空间网格透视投影，随机 90° 拐弯延伸的红 / 蓝 / 绿 / 金 / 青高光圆柱与球形弯头（新管 / 弯头 / 每 3 段切换颜色），画满一轮后淡黑重开下一轮并偶尔亮起发光节点；`starfield` 3D 曲速星空隧道：纯黑深空，透视拖尾星点 + 淡青蓝全息光环隧道（虚线旋转、卫星亮点）。显示属性改为经典 XP 双标签页：「主题与外观」保留原有三套主题与预览；「屏幕保护程序」提供显示器实时缩略预览（共用同一场景控制器 `preview: true`）、4 款下拉（含「无」）、等待时间（关闭自动启动 / 1 / 3 / 5 分钟，默认 3 分钟，存 `localStorage: btf_screensaver_id / btf_screensaver_wait`）与「立即预览」（延迟 250ms 全屏启动）；屏保按空闲时间自动触发，开机画面、关机画面、蓝屏与博客专注阅读模式下不自动触发；移动鼠标超过 15px、点击或按任意键平滑退出并取消全部 animationFrame。管家新增自然语言打开播放器与 `start-screensaver` 动作（`bubbles / pipes / starfield`）。`data/profile.js` 新增 `music` 配置块集中管理歌单与外链电台。
- **声音**：Web Audio 实时合成，原创听感（开机、点击、打开、关闭、最小化、错误、关机、静音开关）。默认开启，受浏览器自动播放限制，在用户首次交互（点击开机画面或桌面）后解锁 Web Audio 并触发音效。
- **版本对位**：系统版本写 2003，时钟显示 2026。
- **移动端**：窗口全屏化，桌面图标变为网格启动器，移动端单击图标直接打开应用（桌面端保持单击选中、双击打开），任务栏保留。

## 4. 应用清单

### v1（一起上线）

| id | 名称 | 内容 |
|---|---|---|
| `timecheck` | 未来对照 TimeCheck 2026 | 核心板块：定位为「时空校准器 v2026.12 — 现实校验模块」，作为 2026 现实信号接入 2003 概念机的桥梁，与其他 2003 视角应用自然衔接。包含 12 条「当年以为 2026 会有的事」，按「已实现 / 部分实现 / 落空」分类筛选，点击展开「当年的说法 vs 2026 实际」。见下方清单 |
| `butler` | 机器人管家 | 家务机器人控制面板 + 对话区。默认离线：本地指令解析，能控制系统（打开应用、换主题、静音、关机）。预留 Agent adapter 接口（见第 5 节） |
| `lunar-travel` | 月球国际旅行社 | 三个未来旅行套餐（月海七日游 / 环形山蜜月 / 地球观测站）、2003 年网友评价、假的「在线预订」流程与确认弹窗 |
| `skycar` | 飞天汽车 4S 店 | 车型 / 颜色 / 选装（反重力引擎、降落伞、自动导航等）配置器，价格实时变化，「空中高速路况」小组件，分期付款展示 |
| `futurenet` | 未来网 | IE 风格浏览器窗口，内嵌 2000 年代风格门户页：访客计数器、当年视角的未来新闻、「建站中」动画、友情链接 |
| `recycle` | 回收站 | 彩蛋文件：`永动机专利申请书.doc`、`飞行汽车驾照(作废).jpg` 等；清空时弹窗「这些未来还没有过时，确定删除？」 |
| `display` | 显示属性 | 系统设置窗口：切换 `luna` / `chrome` / `aero` 三套主题并预览联动壁纸，可从桌面右键菜单、开始菜单及机器人管家打开 |
| `about` | 关于本机 | 系统属性小窗口：版本、配置、制作信息（2003 设计 · 2026 运行） |

### 二期（不在 v1）

- `holo-messenger` 全息通讯：MSN 风格联系人列表，联系人是「2003 年想象中住在月球基地的人」，点开为脚本化对话。
- 定时弹窗广告等更多年代彩蛋。
- 真实 LLM / Agent 后端接入。

### TimeCheck 2026 内容规划（12 条）

| # | 当年的想象（约 2000 年） | 2026 年的实际（文案保守处理） | 判定 |
|---|---|---|---|
| 1 | 可视电话：人人对着屏幕通话 | 手机视频通话已普及，形态是 App 而非可视电话机 | 已实现 |
| 2 | 会说话的电脑 / 人工智能助手 | 大语言模型与语音助手普及 | 已实现 |
| 3 | 信息高速公路 / 网上购物 | 移动互联网与电商成为日常 | 已实现 |
| 4 | 电子宠物与机器狗 | 1999 年 Aibo 开卖，机器宠物成为现实品类 | 已实现 |
| 5 | 飞行汽车 | 电动垂直起降飞行器已有试飞，远未成为日常交通工具 | 部分实现 |
| 6 | 机器人管家 | 扫地机器人、语音助手进了家，人形全能管家还没有 | 部分实现 |
| 7 | 无人驾驶汽车 | 辅助驾驶普及，完全无人驾驶仍受限 | 部分实现 |
| 8 | 无纸化办公 | 大幅减少，但纸没有消失 | 部分实现 |
| 9 | 全息通话 | AR/VR 会议存在，全息投影通话没有普及 | 部分实现 |
| 10 | 月球酒店 / 太空度假 | 太空旅游仍只属于极少数人，月球酒店不存在 | 落空 |
| 11 | 治愈所有疾病 / 永生 | 医学进步巨大，但离「治愈一切」仍远 | 落空 |
| 12 | 飞行背包 / 海底城市 | 仍是科幻 | 落空 |

> 最终文案在开发时逐条复核，保持定性描述，不引用不确定的数据。

## 5. 机器人管家：Agent 接入预留

- UI 只依赖统一的 adapter 契约，不关心背后是本地规则还是真实 Agent。
- 默认适配器 `local-butler`：规则匹配 + 脚本回复，支持的系统动作：
  - `open-app(appId, params?)`、`close-app(appId)`、`set-theme(themeId)`、`set-muted(bool)`、`shutdown()`、`bsod()`（时空悖论蓝屏彩蛋）、`start-screensaver(saver)`（`bubbles` / `pipes` / `starfield`，立即预览屏保）
- 外部接入入口（示意）：

```js
window.BTF.registerAgent({
  name: 'my-agent',
  async send({ messages, context }) {
    // messages: [{ role: 'user' | 'butler', text }]
    // context: { openApps, activeApp, theme, muted, availableApps, availableThemes, time }
    return {
      text: '……',
      actions: [{ type: 'open-app', app: 'timecheck', params: {} }],
    };
  },
});
```

- `context` 快照每次调用时由系统自动注入 `{ openApps, activeApp, theme, muted, availableApps, availableThemes, time }`，actions 支持携带可选 `params` 供后续扩展；v1 不内置任何密钥、不发起外部请求。
- v1 界面内提供「适配器状态 / 开发者接口说明」面板，展示当前运行的 `local-butler` 状态与可复制的 `window.BTF.registerAgent(...)` 控制台接入示例，不做无法发请求的假 URL 输入框。

## 6. 技术方案

- **零依赖静态站**：原生 HTML / CSS / ES Modules，无框架、无构建步骤、无 CDN。
- 本地预览端口：4173（测完关闭）。
- 代码结构（规划）：

```
BackToTheFuture/
├─ index.html
├─ design.md
├─ IMPLEMENTATION.md    # 给 OpenCode/DeepSeek 的接口契约与分步开发交接手册
├─ README.md
├─ .gitignore
├─ styles/
│  ├─ base.css          # reset、字体、变量底盘
│  ├─ themes.css        # Luna 2001 / Chrome 2003 / Aero 2006
│  ├─ desktop.css       # 壁纸、图标、任务栏、开始菜单、右键菜单
│  ├─ windows.css       # 窗口、标题栏、对话框
│  └─ apps/*.css        # 各应用样式
├─ scripts/
│  ├─ main.js           # 入口：开机流程
│  ├─ os/               # state.js / wm.js / desktop.js / startmenu.js / theme.js / audio.js / dialogs.js
│  ├─ apps/             # registry.js + 各应用模块
│  └─ agent/            # bridge.js（adapter 注册与动作路由）+ local-butler.js
└─ assets/
   ├─ icons/*.svg       # 原创伪 3D 高光图标（13 个）
   ├─ wallpapers/       # 三套主题原创生成高清壁纸（luna.jpg / chrome.jpg / aero.jpg）
   └─ apps/             # 应用概念配图（lunar-*.jpg / skycar-*.jpg 共 6 张）
```

## 7. 非目标（当前阶段）

- 不接真实 LLM / 后端，不做账号系统。
- 不做二期全息通讯与定时广告弹窗。
- 不部署、不建 Git 仓库 / GitHub Pages、不配置域名。
- 不生成 preview.png（需要再说）。
- 不克隆真实 Windows XP 的 1:1 素材。

## 8. v1 验收清单

- 浏览器控制台无报错。
- 开机（黑屏 Logo 进度条，支持点击加速跳过）→ 桌面（首屏自动打开 `TimeCheck 2026` 并弹出托盘提示气泡）→ 同一标签页刷新跳过开机，新开窗口/标签页重播开机 → 关机显示提示并提供「重新通电」恢复流程。
- 桌面与窗口：打开每个 v1 应用（含 `display` 显示属性）→ 单例聚焦/还原、拖拽移动、四边及四角缩放、最小化、最大化、关闭，且关闭重开保留应用内存状态。
- 主题与音频：切换三套主题（外骨骼 + 材质双层差异与对应壁纸联动生效）；首次交互后解锁 Web Audio，静音开关正常。
- 管家本地指令：打开应用、切换主题、静音、关机均生效，适配器状态与接入说明面板正常。
- 宽屏 / 平板 / 手机三种视口下无横向溢出，移动端单击打开且窗口全屏可用。
- 所有图标、壁纸、音效为原创绘制/生成或实时合成。

## 9. 后续

- 二期内容与真实 Agent 接入方式。
- v1 已发布：GitHub 仓库 [`Kasyou/backtothefuture`](https://github.com/Kasyou/backtothefuture)（`main` 分支 + GitHub Pages legacy `/`，MIT），线上地址 <https://kasyou.github.io/backtothefuture/>。
- 本仓库独立于 `RandomProject`，暂未加入 Workbench 索引。
- 预览图 `preview.png` 已于发布时补齐（README 与仓库展示用）。
- **双栖版博客（v2 升级）**：博客内容与站点配置分别放在 `posts/` 与 `data/profile.js`，写作与 RSS 由 `tools/sync_posts.py` 生成；早期「首屏自动打开 TimeCheck」等 v1 描述以变更记录中的双栖版升级条目为准。

## 变更记录

- 2026-12-17 建立设计文档：确定方案 A、三主题、v1 应用清单、TimeCheck 12 条内容规划、管家 Agent adapter 预留、零依赖静态站技术路线。
- 2026-12-17 细化交互与视觉规范：确定选项 B 壁纸路线与双层主题 CSS 变量体系；简化开机流程并明确 `sessionStorage` 刷新/重开策略、首屏自动打开 `TimeCheck 2026` 与托盘气泡、关机「重新通电」；定稿窗口四边四角缩放、单例、内存状态保留及移动端单击打开；补全 `timecheck` 叙事定位、`display` 系统应用及 `BTF.registerAgent` 的 `context` 快照与开发者说明面板。
- 2026-12-17 完成视觉资产与开发交接包：生成 3 张主题壁纸（`assets/wallpapers/*.jpg`）与 6 张应用内概念配图（`assets/apps/*.jpg`），编写交接规格文档 `IMPLEMENTATION.md`（含接口契约与 OpenCode 四阶段开发 Prompt）。
- 2026-12-17 完成 v1 全部开发：`index.html`、4 个系统样式 + 8 个应用样式、13 个原创 SVG 图标、OS 模块（state / audio / theme / dialogs / wm / desktop / startmenu）、8 个应用、Agent Bridge 与本地管家、`README.md`、`.gitignore`；实现要点：显示属性底部操作栏固定 + 选项区滚动、Esc 等效取消；最大化标题栏拖拽超过阈值才自动还原（避免单击误还原）；开始菜单层级高于托盘气泡；Windows 下 Python 静态服务器 `.js` MIME 问题在 README 给出修正命令。验收：6 组浏览器自动化共 222 项检查全部通过，`assets/wallpapers/*.jpg` 与 `assets/apps/*.jpg` 未改动。
- 2026-12-17 发布 v1：补齐 `LICENSE`（MIT）与 `preview.png`，README 增加线上入口、预览图与 License；初始化 git 仓库（`main`）并推送至 GitHub `Kasyou/backtothefuture`，启用 GitHub Pages legacy `/`（HTTPS）；线上验证通过（桌面 1440×900 与手机 390×844 均无控制台报错、无横向溢出，全部请求 200）。
- 2026-12-17 体验修正：飞天汽车 4S 店窄屏（≤420px / ≤350px 容器）收紧车型 Tab 间距、内边距与字号，「生态方舟 EcoVan」在 390/360/320px 下完整显示；窗口新增 `.window-frame` 外框承载 8 向缩放热区（向外扩 2px：边 8px / 角 14px，不再被圆角裁剪），拖拽/缩放期间整页 `user-select: none` 并锁定缩放方向光标；`requestShutdown()` 同步清除 `sessionStorage`（关机画面直接刷新也会重播开机动画）；关于本机底部「关闭」改为「确定」，避免与标题栏关闭按钮重名。验收：本地回归 30 项全部通过。
- 2026-12-17 双栖版个人博客升级 + 开机体验与徽标美化：① 进入桌面默认保持干净桌面（不自动开窗，仅托盘欢迎气泡，点击打开「我的日志」）；`/#/post/<slug>` 与 `/#/blog` 直达链接跳过开机动画并直接打开博客定位文章 / 列表，`main.js` 新增 Hash 路由与浏览器前进 / 后退支持；② 开机徽标（纯黑 `#000000` 底锁图排版）与 `assets/icons/start.svg` 重绘为四道圆润半透明弧形彩带（暖红橙 `#f25022` / 翠绿 `#7fba00` / 天蓝 `#00a4ef` / 金黄 `#ffb900`）交织的 3D 玻璃「时光之环」；③ 新增 `data/profile.js`、`posts/`（`2003-future-os.md` 技术折腾 + `letter-to-2026.md` 思考随笔 + `index.json` + `rss.xml`）、`tools/sync_posts.py`、`scripts/lib/markdown.js`、`scripts/apps/blog.js` + `styles/apps/blog.css` + `assets/icons/blog.svg` + `assets/icons/avatar-default.svg`；`blog` 注册为桌面图标与开始菜单左侧第 1 位（默认 840×580 / 最小 460×360），支持名片、分类、本地搜索、RSS、真实友链、时间线 ↔ 阅读器、复制直达链接、A-/默认/A+ 字号、专注阅读纸感覆盖层（Esc / 按钮退出）、标签筛选、上下篇与状态保留；④ 关于本机新增「当前机主 · About Me」区块（底部按钮为「确定」），未来网加入「机主最新日志」直链卡片与真实友链列表，本地管家新增「打开博客 / 看日志 / 最新文章 / 关于博主」意图与 `open-app('blog') / open-app('about')` 动作；⑤ 移动端（≤768px）飞天汽车 4S 店车型 Tab 字号 / 内边距进一步收紧（390px 下 11px 完整显示「生态方舟 EcoVan」），缩放热区 z-index 提升至 20 并保持外扩 2px 与整页 `user-select: none`。验收：两轮浏览器自动化共 79 项检查全部通过，`python tools/sync_posts.py` 可正常重复运行，`posts/index.json` 与 `rss.xml` 结构与 XML 解析校验通过，控制台零报错。
- 2026-12-17 精简与修复：`data/profile.js` 的 `friends` 清空为 `[]`，`socials` 仅保留自己的 GitHub（`https://github.com/Kasyou`）；博客侧栏彻底移除「友情链接（`.blog-friends`）」区块与相关逻辑 / 样式，仅保留博主名片（含 GitHub）、分类筛选、搜索框与 RSS；未来网移除空友链占位提示，仅保留 2003 世界观站内链接、2003 邻居站点与机主 GitHub 入口（`friends` 非空时才额外渲染真实友链区块）；专注阅读覆盖层改为完全不透明的柔和护眼纯色 `#f3ecd9`（顶栏 `#f7f1e3`、纸面 `#fffdf6`，去除半透明与毛玻璃），`z-index` 提升至 2500（高于底部任务栏 1000），避免移动端透出底层文字与任务栏。验收：本地与线上验证全部通过，控制台零报错。
- 2026-12-17 Wave 1：未来感注入与桌面交互升级：① 新增 `scripts/os/widgets.js` + `styles/widgets.css`，桌面右侧 Longhorn 毛玻璃挂件组（发光轨道指针大时钟 / 一键主题切换胶囊 2001 Luna · 2003 Chrome · 2006 Aero / 2026 轨道气象 & Canvas 量子信号波形 / 读取 `posts/index.json` 的机主最新日志速览卡），随三套主题变换玻璃高光、圆角、模糊与配色，≤768px 自动隐藏；桌面右键菜单新增「隐藏 / 显示未来挂件」（`localStorage: btf_future_widgets_visible`）；`index.html` 引入 `widgets.css` 与 `#desktop-widgets` 容器，`main.js` 装配。② 托盘「量子网络」升级为半透明全息浮窗（`startmenu.js` + `desktop.css`）：纯 Canvas 实时旋转青蓝线框全息地球仪与轨道光环，显示时空链路状态 / 延迟 0.04 ms / 当前主题材质（随主题更新），点击外部、再次点击图标、关闭按钮或 Esc 关闭。③ `desktop.js` + `desktop.css`：桌面端（>768px）橡皮筋浅蓝框多选（实时高亮相交图标、整页禁选）、图标自由拖拽（>6px 判定、96×98 网格吸附、碰撞避让、不超出任务栏上方、`localStorage: btf_desktop_icon_positions` 刷新保留）、「排列图标」清除自定义位置并归位左侧默认纵列；保留单击选中 / 双击打开与移动端网格单击打开。④ `data/profile.js` 新增 `portfolioTitle: "Jamie · 作品站"` / `portfolioUrl: "https://jamie-protfolio.netlify.app/"`，昵称与 `site.author` 调整为 `Jamie`；新增原创 `assets/icons/portfolio.svg`（伪 3D 透明玻璃光盘/星球 + 左下角快捷方式箭头徽章），桌面 `.lnk` 快捷方式双击（移动端单击）调用 `window.open(portfolioUrl, '_blank', 'noopener,noreferrer')`；「关于本机」About Me 增加作品站链接。⑤ 时空悖论蓝屏（`dialogs.js` + `desktop.css`）：管家 `bsod` 动作（输入蓝屏 / BSOD / 毁灭吧 / 时间悖论先调侃再触发）与关于本机版本号连续点击 5 次（1.3s 超时重置）双入口；纯蓝 `#0000aa` 白字等宽全屏、`z-index: 2800`，任意键或点击立即关闭且保留所有窗口与状态。验收：无头 Chrome 自动化 51 项检查全部通过（含 1440 桌面与 390 手机移动端无横向溢出、主题联动、拖拽碰撞 / 持久化 / 排列、双击与单击、蓝屏双入口与状态保留、控制台零报错）。
- 2026-12-17 Wave 2：千禧随身听音乐播放器 + 3 款经典 3D 屏幕保护程序：① `data/profile.js` 新增 `music` 配置块：`neteasePlaylistId: "13336104463"`、`neteaseTitle: "千禧年代 Frutiger Aero — 被承诺过的未来"`、`bilibiliBvid: ""`（预留，非空时自动显示 B 站怀旧电台切换）、`qqPlaylistUrl: "https://y.qq.com/n/ryqq_v2/playlist/8616705998"`、`qqPlaylistTitle: "千禧年到 09 年巅峰金曲 100 首 (QQ音乐)"`。② 新增 `scripts/apps/player.js`、`styles/apps/player.css`、`assets/icons/player.svg`，`registry.js` 注册 `player`「千禧随身听 2003」（桌面图标 + 开始菜单左侧，默认 560×540 / 最小 380×420）；Tab 1 千禧电台默认选中，LCD 跑马灯 + 14 条模拟律动频谱 + 官方网易云外链 iframe（精确 `type=0&id=13336104463&auto=0&height=430`、`frameborder="0"`、`allow="autoplay; encrypted-media"`，自适应无溢出）+ 底部 QQ 音乐收藏外链，`bilibiliBvid` 非空时可切 B 站外链；Tab 2 未来合成 & 本地拖歌：Canvas 实时 FFT 频谱（原生 `AnalyserNode` fftSize 256，点击切换柱状 + Peak Hold 缓慢下落横条 / 液态霓虹波形）、3 首原创 Web Audio 实时合成千禧纯音乐、播放暂停 / 上下首 / 列表循环 ↔ 单曲循环 / 音量 / 系统全局静音联动、本地 `.mp3/.wav/.ogg/.flac` 导入按钮与拖入播放（`URL.createObjectURL` + `MediaElementAudioSourceNode` 接入同一 AnalyserNode）；最小化继续后台播放，关闭时停止全部声音、关闭 AudioContext、取消 rAF/定时器并 revoke ObjectURL；state 持久化 tab / 曲目 / 音量 / 循环模式 / 频谱风格 / 电台源。③ 新增 `scripts/os/screensaver.js` + `styles/screensaver.css`：`bubbles` 透明叠加桌面的折射玻璃大气泡（20~28 个、弹性碰撞与撞壁反弹）、`pipes` 纯黑底 3D 彩色金属管道（红/蓝/绿/金/青切换、球形弯头、一轮后淡黑重开、偶尔发光节点）、`starfield` 3D 曲速星空与淡青蓝全息光环隧道；全屏覆盖层 `z-index: 4500`。④ `display.js` + `display.css` 升级为 XP 双标签页「主题与外观 / 屏幕保护程序」：显示器实时缩略预览（共用场景控制器）、款式下拉（气泡 / 3D 管道 / 星空 / 无）、等待时间（关闭自动启动 / 1 / 3 / 5 分钟，默认 3 分钟，`localStorage`）、「立即预览」延迟 250ms 进入全屏，鼠标移动 >15px / 点击 / 任意键平滑退出；空闲自动启动在开机、关机、蓝屏、专注阅读时屏蔽。⑤ `local-butler.js` + `main.js`：支持「打开音乐 / 放首歌 / 千禧随身听」→ `open-app('player')`，以及「打开屏保 / 气泡屏保 / 3D 管道 / 星空屏保」→ 新动作 `start-screensaver`；`wm.js` 上下文暴露屏保能力。验收：无头 Chrome 自动化 47 项检查全部通过（网易云 iframe https 200 无混合内容、合成器与本地音频真实 FFT 非零、最小化续播、关闭后 AudioContext 全部 closed / ObjectURL 全部 revoke、3 款屏保画面与透明/黑底、rAF 计数回到基线、管家端到端、390px 移动端播放器/显示属性/屏保全屏无横向溢出、控制台零报错）。
- 2026-12-17 Wave 3：全息通讯 + 经典扫雷 + 复古时光留言板：① 新增 `data/holo-contacts.js`、`scripts/apps/holo-messenger.js`、`styles/apps/holo-messenger.css`、`assets/icons/holo-messenger.svg`，注册 `holo-messenger`「全息通讯 2003」（桌面 + 开始菜单，默认 680×500 / 最小 420×360）：MSN / QQ 2003 左右分栏 + 全息蓝光扫描头像 + 在线绿点 + 气泡聊天 + 快捷回复 + 自由输入 + 「窗口抖动」+「重置对话」；3 位联系人剧本树：`self-2003`「2003 年的自己」（温情幽默分支，读取 `posts/index.json` 播报真实最新日志标题/日期/分类并一键 `openApp('blog', { slug })`）、`lunar-clerk`「月球广寒宫酒店 · 前台小林」（回复「2026 年月球还没有酒店」触发 `is-glitching` 乱码抖动 850ms 后发来「延期致歉电子券」+ 一键打开 `lunar-travel`）、`skycar-coach`「星际驾校 · 王教练」（切入聊天或选回复触发 0.45s `.window-frame.is-holo-nudging` 高频抖动 + 系统提示音，一键打开 `skycar`）；自由输入本地关键词规则 + 人设吐槽（飞行汽车 / 月球 / 2026 / 音乐 / 扫雷 / 抖动回抖等）；工具栏抖动插入「你发送了一个全息闪屏振动」系统消息并有 2 秒冷却；各联系人聊天记录与剧情节点经 `ctx.setState` 持久化；≤540px 容器（移动端）联系人列表 ↔ 聊天区切换。② 新增 `scripts/apps/minesweeper.js`、`styles/apps/minesweeper.css`、`assets/icons/minesweeper.svg`，注册 `minesweeper`「经典扫雷 · 量子排雷 2026」（桌面 + 开始菜单，默认 500×540 / 最小 340×400）：凸起 3D 灰格 + 红色七段 SVG LED（剩余雷数 / 秒数）+ 居中笑脸按钮（正常 🙂 / 按住惊讶 😮 / 踩雷 😵 / 胜利 😎）+ 副标题「2026 反物质空间排雷训练程序」；桌面三档（9×9·10 / 16×16·40 / 24×16·72），≤768px 自动切换为竖屏适配的 9×9 与 9×12·20 并自适应放大格子；纯规则函数（`createGameState / placeMines / revealCell / flagCell / chordCell / readBestTimes / updateBestTime` 等命名导出）实现首击及周围 8 格安全、空白 BFS 展开、右键旗 → 问号 → 取消、Chording、胜负判定；显眼「模式：挖雷 / 插旗」按钮；最佳秒数存 `localStorage: btf_minesweeper_best_v1`；ResizeObserver 自适应棋盘，无横向溢出。③ `data/profile.js` 新增 `giscus: { repo: "", repoId: "", category: "", categoryId: "", mapping: "pathname" }`（附启用说明注释）；新增 `scripts/apps/guestbook.js`、`styles/apps/guestbook.css`、`assets/icons/guestbook.svg`，注册 `guestbook`「时光留言板」（桌面 + 开始菜单，默认 640×520 / 最小 380×360）：复古论坛楼层留言簿（楼层号 / 时间 / 5 种心情单选）+ 3 条 2003 穿越感预置留言；`repoId` 为空时本地模式（`localStorage: btf_guestbook_entries_v1`，全部用户内容 `textContent` 纯文本渲染防 XSS，仅本地新帖可删除，底部低调 giscus 提示）；`repoId` 非空时自动注入官方 `https://giscus.app/client.js` 及全部 data-* 属性，并保留顶部「复古本地草稿板」切换标签。④ `local-butler.js` 补全自然语言意图：全息通讯 / 聊天 / 找人聊 / msn → `holo-messenger`；扫雷 / 玩游戏 / 排雷 → `minesweeper`；留言板 / 留言 / guestbook → `guestbook`；`registry.js` 现共 13 个应用，桌面 12 图标（含作品站快捷方式），20 个 SVG 图标。验收：无头 Chrome 自动化 45 项检查全部通过（含三联系人分支、最新日志联动、乱码电子券、Nudge 与冷却、扫雷纯规则首击安全 / BFS / Chording / 胜负 / 最佳时间 + UI 交互、留言板 XSS 防护 / 持久化 / 删除 / Giscus 启用分支、管家意图与端到端、390px 移动端全息列表↔聊天、扫雷 9×9/9×12 格子 ≥28px、留言板无横向溢出、控制台零报错）。
- 2026-12-17 微小打磨：① 千禧随身听 2003 网易云 iframe 容器新增加载中提示遮罩（`scripts/apps/player.js` + `styles/apps/player.css`：`role="status"`、旋转 spinner、「正在连接网易云音乐外链播放器…」与第三方 iframe 拦截说明，iframe `load` 后加 `.pl-radio-frame-wrap.is-loaded` 淡出隐藏；切换电台源时重新显示；网络较慢/被拦截时保留提示避免空黑框），底部补充栏新增「网易云原页打开 ↗」备用链接（`https://music.163.com/#/playlist?id=13336104463`，新标签 + `noopener noreferrer`）；② 全息通讯 2003 将「窗口抖动」系统提示消息（「你发送了一个全息闪屏振动」）统一经 `appendNudgeSystemMessage()` 插入并立即调用 `persist()` 写入 `ctx.setState` 会话状态，工具栏按钮与自由输入「抖动 / 震动」回抖两条路径共用，关闭重开窗口后系统消息与普通聊天记录一起保留。验收：专项无头 Chrome 自动化 8/8 通过（加载遮罩显示/淡出与真实 iframe load、原页按钮属性、390px 外链区无溢出、工具栏与自由输入抖动系统消息关闭重开均保留、控制台零报错）。
- 2026-12-18 终极精修：新视觉素材接入 + 桌面减负文件夹 + 博客专业化 + 手感收口：① **新视觉素材**：`index.html` 开机画面 `.boot-logo` 改用 `<img src="assets/boot-emblem.jpg" alt="" class="boot-logo-img">` 替代原 SVG，`styles/desktop.css` 设置 `mix-blend-mode: lighten` 与 `mask-image: radial-gradient(circle, #000 58%, transparent 82%)`（移动端同步适配尺寸），让 3D 四色玻璃环徽标无痕浮现在 `#000000` 纯黑底；`data/profile.js` 的 `avatar` / `banner` 更新为 `assets/apps/blog-avatar.jpg` / `assets/apps/blog-banner.jpg`。② **桌面减负「2003 未来展厅」**：新增 `assets/icons/folder.svg`（原创 45° 伪 3D 透明蓝玻璃文件夹图标）、`scripts/apps/showcase-folder.js`、`styles/apps/showcase-folder.css`（`index.html` 引入），`registry.js` 现为 14 个应用；桌面固定保留 8 项（blog / timecheck / showcase-folder / player / holo-messenger / guestbook / portfolio `.lnk` / recycle，`desktop.js` 以 `DESKTOP_ORDER` 固定顺序），`lunar-travel / skycar / futurenet / minesweeper / butler` 改为 `desktop: false` 收纳进展厅（`startMenu` 仍为 `'left'` 全部可直达）；`showcase-folder` 默认 780×540 / 最小 440×360，采用 2003 资源管理器平铺视图：地址栏「时空电脑 > 2003 未来展厅」+ 左侧 XP 蓝色任务窗格（展厅导览 / 打开方式 / 展品清单）+ 右侧 5 张大图标卡片（含一句话说明），桌面端单击选中 / 双击打开、移动端（≤768px，容器 ≤600px 时任务窗格折叠为紧凑导览条）单击直接打开；`localStorage` 旧坐标兼容（忽略已收纳旧 id、越界收敛、冲突自动避让，不重叠不越界）；`local-butler.js` 新增「打开展厅 / 2003 未来展厅 / 资源管理器 / 文件夹」等别名并保留 5 个收纳应用的直接语音打开，帮助文案与 `about.js` 预装程序数（14 个）同步。③ **博客专业化**（`scripts/apps/blog.js` + `styles/apps/blog.css`）：正文每个 `<pre>` 代码块右上角自动注入「复制」按钮（语言标签移至左上角，点击复制纯代码文本，1.5 秒内显示「已复制」后恢复，Clipboard API 失败回退 `execCommand`）；含 2 个及以上 `h2/h3` 的文章自动生成可折叠目录条（`目录 · N 节`，点击平滑滚动定位对应标题并短暂高亮），长文滚动超过 260px 显示右下角「↑ 顶部」悬浮按钮；正文图片与博客横幅点击弹出复古高光边框「2003 图片查看器」灯箱（`z-index: 2650`，点击遮罩 / 关闭按钮 / Esc 关闭，专注阅读中 Esc 先关灯箱再退出）；博客横幅改为 `<img class="blog-banner-img" loading="lazy" decoding="async">` 并减淡蒙版让新横幅更通透；专注阅读覆盖层同样具备目录、复制按钮、回到顶部与灯箱。④ **手感收口与公网优化**：`desktop.js` 右键「刷新」为桌面图标区加 120ms 闪屏重绘动画（`.is-refreshing` / `desktop-refresh-flash`）；`wm.js` + `windows.css` 为最小化 / 还原加约 160ms `transform + opacity` 过渡（`.is-minimizing` 淡出缩小后 `.is-minimized` 隐藏，还原时反向过渡，DOM 与状态保留）；`player.css` 将网易云 iframe 加载提示层改为浅底亮色渐变（保留底部「网易云原页打开 ↗」直达链接，收口 Wave 2）；全息通讯抖动系统消息持久化复核通过（收口 Wave 3）；`themes.css` 移除三套主题的静态 `--os-wallpaper: url(...)` 只留底色兜底，`theme.js` 移除全量 `new Image()` 预加载并新增 `applyWallpaper()` 按当前激活主题动态写入 `--os-wallpaper`（首屏只请求 `luna.jpg`，切换主题时才加载 `chrome.jpg` / `aero.jpg`）；博客 / 展示应用封面图（博客横幅、头像、Markdown 图片、月球旅行套餐图、飞天汽车展车图、关于本机头像、展厅图标）统一 `loading="lazy" decoding="async"`；`index.html` `<head>` 补全 `og:type / og:site_name / og:title / og:description / og:url / og:image`（绝对地址指向 `assets/wallpapers/luna.jpg`）与 `twitter:card=summary_large_image` 等分享卡片元标签。验收：无头 Chrome 自动化 52/52 全部通过（新素材与开机徽标混合/蒙版、首屏仅加载当前主题壁纸与切换按需加载、OG 元标签、桌面 8 项顺序与 5 应用收纳、开始菜单全直达、旧坐标兼容不重叠不越界、刷新 120ms 动效、窗口最小化/还原 160ms 过渡与状态保留、展厅平铺视图与 5 展品双击/移动端单击打开、local-butler 指令与端到端、博客代码复制 / TOC 折叠定位 / 回顶 / 图片灯箱 / 专注阅读 / 第二篇文章、播放器浅底加载层与真实 iframe load、全息抖动持久化、390px 移动端桌面 / 展厅 / 博客列表 / 文章 / 专注阅读 / 灯箱 / 播放器 / 全息通讯无横向溢出、控制台零报错）；静态检查：84 处资源引用、30 个 JS 模块 imports 无循环依赖、21 个 SVG + rss.xml XML 解析、全部 JS `node --check`、CSS 花括号平衡、`sync_posts.py` 幂等、`assets/` 基线未改动、无 TODO 标记。
