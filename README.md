# BackToTheFuture OS 2026

**A fake 2003 future-OS desktop for the year 2026** — the future as imagined from 2003, rebuilt as a zero-dependency static site.

> 一台 2003 年展出、号称专为 2026 年准备的未来概念机操作系统。
> **回到过去，我们想象中的未来。**

一个 100% 零依赖的原生静态网站：用 2001–2003 年的经典桌面语言做外壳，里面装着那个年代幻想的 2026 —— 再用《TimeCheck 2026》把 12 项「当年预言」和现实逐条对照。

[**打开 BackToTheFuture OS →**](https://kasyou.github.io/backtothefuture/) &nbsp;·&nbsp; [报告问题](https://github.com/Kasyou/backtothefuture/issues)

![BackToTheFuture OS 2026 桌面：Luna 2001 主题下的 TimeCheck 2026 窗口与托盘气泡](preview.png)

- 纯 `HTML5` + `CSS3` + 原生 `ES Modules`，无框架、无构建、无 npm、无 CDN
- 所有图标、界面、音效均为原创绘制或 Web Audio 实时合成（不使用微软原版素材或商标）
- 3 套双层主题（Luna 2001 / Chrome 2003 / Aero 2006）+ 3 张原创高清壁纸
- 8 个 v1 应用 + 可交互窗口管理器 + 可接入外部 Agent 的机器人管家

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

1. **开机**：黑屏通电 Logo + 分段进度条，约 1.5 秒自动进入桌面；点击画面可加速跳过并奏响开机和弦（首次交互解锁 Web Audio）。同一标签页刷新会跳过开机；关闭标签页重新打开或关机后「重新通电」会重播开机。
2. **首屏焦点**：进入桌面后自动打开核心应用 **TimeCheck 2026**，右下角托盘弹出黄色气泡提示。
3. **桌面**：双击图标打开应用（≤ 768px 的移动端单击直接打开）；桌面空白处右键可「刷新 / 排列图标 / 显示属性 / 关于本机」。
4. **窗口**：拖拽标题栏移动、四边及四角 8 向缩放、双击标题栏最大化、最小化、关闭；每个应用都是单例，关闭后重新打开会保留之前的状态（对话记录、预订记录、选装配置、访客计数、回收站是否清空……）。
5. **开始菜单 / 任务栏**：开始按钮 → 左侧「未来程序」、右侧「我的时空」（显示属性、关于本机、关机）；托盘有音量开关、量子网络、永远显示 2026 的时钟。
6. **关机 / 重新通电**：开始菜单或对管家说「关机」→「现在可以安全地关闭时间机器了」→ 点击「重新通电」再次体验开机动画。

## 应用清单

| 应用 | 说明 |
|---|---|
| **未来对照 TimeCheck 2026** | 「时空校准器 v2026.12 — 现实校验模块」：12 条 2003 年的未来预言，按已实现 4 / 部分实现 5 / 落空 3 筛选，手风琴展开「2003 年的说法 vs 2026 年的实际」 |
| **机器人管家** | 本地规则引擎离线待命：打开/关闭应用、切换主题、静音、关机、闲聊；支持接入外部 Agent（见下） |
| **月球国际旅行社** | 月海七日游 / 环形山蜜月 / 地球观测站 3 个套餐（原创配图）、2003 年网友评价、假在线预订与登记记录 |
| **飞天汽车 4S 店** | 星云 S1 / 银翼 GT 2026 / 生态方舟 EcoVan 3 款车型（原创配图）、车漆颜色、选装配置、实时总价与 36 期月供、空中高速路况、预约试飞 |
| **未来网** | IE6 时代浏览器外壳 + 2000 年代中文门户页：CSS 滚动公告、8 条「2003 年的未来新闻」、像素风访客计数器（每次打开 +1）、闪烁的「建站中」徽章、友情链接 |
| **回收站** | 6 个虚构彩蛋文件，双击预览 2003 年脑洞正文；「清空回收站」先问「这些未来还没有过时，确定删除？」，可「还原这些梦想」 |
| **显示属性** | 三套主题单选即时预览并切换（外骨骼 + 材质双层差异 + 壁纸 + Canvas 动效联动），支持应用 / 取消 / 确定 |
| **关于本机** | 系统版本 `Version 2003 (Build 2026.12)`、虚构硬件规格与原创声明 |

## 三套主题

在「显示属性」中切换，或对机器人管家说「切换到 Aero」「换成铬金属」「回到经典 XP」。主题通过 `<html data-theme="luna | chrome | aero">` 切换，CSS 变量拆为两层：

- `--os-*` 外骨骼层：标题栏渐变、窗口边框、任务栏、开始按钮、菜单、托盘、强调色
- `--mat-*` 材质层：圆角弧度、玻璃模糊度 `backdrop-filter`、高光反射条、阴影与倒角

| 主题 | 壁纸 | 气质 |
|---|---|---|
| `luna` Luna 2001 | `assets/wallpapers/luna.jpg` | XP 蓝 · 晴空草坡悬浮城 · 2001 塑料高光感 |
| `chrome` Chrome 2003 | `assets/wallpapers/chrome.jpg` | Y2K 液态铬金属 · 轨道都市 · 靛蓝银 |
| `aero` Aero 2006 | `assets/wallpapers/aero.jpg` | Frutiger Aero 毛玻璃 · 碧水绿叶生态穹顶 |

壁纸之上还有一层轻量 `<canvas id="desktop-fx-canvas">`：`luna` 飘动微光气泡与白色飞行光轨、`chrome` 星芒微粒与全息网格扫描、`aero` 上升的彩虹折射气泡（粒子数 ≤ 25，尊重 `prefers-reduced-motion`）。

## 机器人管家与 `window.BTF` Agent 接口

默认适配器 `local-butler` 在本机解析中文 / 英文指令（离线、不发起任何网络请求）：

- 打开 / 关闭：「打开未来对照」「关闭未来网」「看看飞天汽车」「打开显示属性」
- 切换主题：「切换到 Aero」「换成铬金属」「回到经典 XP / Luna」
- 声音：「静音」「打开声音 / 取消静音」
- 关机：「关机」「关闭时间机器」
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
- 支持的动作：`{ type: 'open-app', app, params? }`、`{ type: 'close-app', app }`、`{ type: 'set-theme', theme }`、`{ type: 'set-muted', muted }`、`{ type: 'shutdown' }`。
- 管家窗口底部的「适配器状态 / 开发者接口说明」面板可查看当前适配器并一键复制接入示例；适配器切换时管家会收到状态通知并在对话里提示。

## 目录结构

```text
BackToTheFuture/
├─ index.html
├─ design.md                 # 设计文档
├─ IMPLEMENTATION.md         # 接口契约与分步开发交接手册
├─ README.md
├─ LICENSE                   # MIT
├─ preview.png               # 仓库预览图（v1 桌面截图）
├─ .gitignore
├─ styles/
│  ├─ base.css               # Reset、字体栈、基础工具类、滚动条、响应式
│  ├─ themes.css             # 三套主题 --os-* / --mat-* 双层变量
│  ├─ desktop.css            # 开机/关机画面、壁纸与动效层、图标、任务栏、开始菜单、右键菜单、气泡
│  ├─ windows.css            # 窗口外框、标题栏、三按钮、8 向缩放热区、系统对话框
│  └─ apps/                  # 8 个应用样式
├─ scripts/
│  ├─ main.js                # 开机/刷新/关机生命周期、OS 装配、window.BTF
│  ├─ os/                    # state / audio / theme / dialogs / wm / desktop / startmenu
│  ├─ apps/                  # registry + 8 个应用模块
│  └─ agent/                 # bridge.js（注册中心与动作路由）+ local-butler.js（默认离线适配器）
└─ assets/
   ├─ icons/                 # 13 个原创 45° 伪 3D 高光 SVG 图标
   ├─ wallpapers/            # luna.jpg / chrome.jpg / aero.jpg
   └─ apps/                  # lunar-*.jpg ×3、skycar-*.jpg ×3
```

依赖方向是单向的：`state.js` 是最底层；`apps/*.js` 不直接 import 窗口管理器或主题管理器，只通过 `mount(container, ctx)` 注入的 `ctx`（`getState / setState / openApp / closeSelf / setTheme / getTheme / setMuted / isMuted / shutdown / playSound / showDialog / showToast / agentBridge`）调用系统能力；模块之间通过 `state.js` 的轻量事件总线通信。

## 交互与兼容说明

- 推荐使用最新版 Chrome / Edge / Firefox / Safari。
- 移动端（`≤ 768px`）：桌面图标变为网格启动器，单击直接打开应用；窗口强制全屏（隐藏最大化与缩放手柄）；任务栏保留。
- 点击开机画面或桌面任意位置后解锁 Web Audio；静音开关在托盘与管家指令中都可控制。
- 若浏览器禁用了 `sessionStorage`，刷新后会重新播放开机动画（功能不受影响）。
- CSS 中使用了 `color-mix()`、容器查询 `@container` 与 `:has` 之外的现代标准特性，旧版浏览器可能缺少部分视觉效果。

## 原创声明

BackToTheFuture OS 2026 是一个原创概念作品：界面、图标、壁纸、文案、音效均为原创绘制、生成或实时合成，零第三方版权素材。文中提及的年份、公司或产品名称仅作为时代背景的虚构叙事与彩蛋，不代表任何关联或背书。回收站里的「Windows_Longhorn_保密设计稿.ppt」等文件内容纯属虚构玩笑。

更多设计背景见 [design.md](./design.md)，工程契约见 [IMPLEMENTATION.md](./IMPLEMENTATION.md)。

## License

MIT © 2026 Kasyou — 见 [LICENSE](LICENSE)。
