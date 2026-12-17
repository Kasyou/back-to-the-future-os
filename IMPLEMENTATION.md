# BackToTheFuture OS 2026 — 开发实施与交接规格（IMPLEMENTATION.md）

> 本文档是 [design.md](./design.md) 的工程落地契约，专为 **OpenCode（DeepSeek）** 分阶段编码编写。
> 开工前请先通读 [design.md](./design.md) 与本文档，**严格遵守零依赖规范与所有模块接口契约**，不要擅自改动路径、字段名或引入外部库。

---

## 1. 项目简介与工作流约定

- **核心定位**：一台「2003 年公开展出、专为 2026 年设计的未来概念机」操作系统。外壳采用 2001–2003 经典桌面语言，内核应用与壁纸呈现当年想象的 2026 未来感，并通过 `TimeCheck 2026` 接入现实对照。
- **技术栈限制（红线）**：
  - **100% 零依赖原生静态站**：纯 `HTML5` + `CSS3` + 原生 `ES Modules`（`<script type="module">`）。
  - **禁止**使用 React / Vue / Tailwind / Vite / Webpack / npm 包或任何外部 CDN（包括字体 CDN、图标 CDN）。
  - 字体仅使用本地系统字体栈：`Tahoma, Verdana, "Microsoft YaHei", SimSun, sans-serif`。
- **本地预览方式**：
  - 因使用原生 ES Modules，**禁止直接双击 `index.html`（`file://` 协议会被浏览器拦截）**。
  - 必须通过静态 HTTP 服务器在 **4173** 端口预览（测完关闭）：
    ```bash
    python -m http.server 4173
    ```
    然后访问 `http://localhost:4173`。

---

## 2. 已就绪视觉资源清单（Asset Inventory）

### 2.1 已生成的 9 张原创高清位图（`.jpg`，16:9，无水印）

以下图片**已生成并落盘**，请直接引用，不要重新生成或替换路径：

| 相对路径 | 用途 / 归属 | 主题 / 模块 ID | 建议展示方式 |
|---|---|---|---|
| `assets/wallpapers/luna.jpg` | `Luna 2001` 主题桌面壁纸（未来版 Bliss：晴空草坡 + 浮空生态城 + 太空电梯） | `theme: luna` | 全屏底图 `object-fit: cover`，加载前底色 `#2b6ed5` |
| `assets/wallpapers/chrome.jpg` | `Chrome 2003` 主题桌面壁纸（Y2K 液态铬金属流线 + 轨道都市） | `theme: chrome` | 全屏底图 `object-fit: cover`，加载前底色 `#0f1d45` |
| `assets/wallpapers/aero.jpg` | `Aero 2006` 主题桌面壁纸（Frutiger Aero 碧水绿叶气泡 + 生态穹顶） | `theme: aero` | 全屏底图 `object-fit: cover`，加载前底色 `#0c7da3` |
| `assets/apps/lunar-sea.jpg` | 月球国际旅行社 — 套餐 1「月海七日游」配图 | `app: lunar-travel` | 卡片头图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#121826` |
| `assets/apps/lunar-honeymoon.jpg` | 月球国际旅行社 — 套餐 2「环形山蜜月」配图 | `app: lunar-travel` | 卡片头图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#1b1f2a` |
| `assets/apps/lunar-observatory.jpg` | 月球国际旅行社 — 套餐 3「地球观测站」配图 | `app: lunar-travel` | 卡片头图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#102033` |
| `assets/apps/skycar-nebula.jpg` | 飞天汽车 4S 店 — 车型 1「星云 S1」概念图 | `app: skycar` | 主展厅预览图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#dbe6f2` |
| `assets/apps/skycar-silverwing.jpg` | 飞天汽车 4S 店 — 车型 2「银翼 GT 2026」概念图 | `app: skycar` | 主展厅预览图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#c9d4e3` |
| `assets/apps/skycar-ecovan.jpg` | 飞天汽车 4S 店 — 车型 3「生态方舟 EcoVan」概念图 | `app: skycar` | 主展厅预览图 `aspect-ratio: 16/9; object-fit: cover`，底色 `#cde8df` |

### 2.2 需由代码编写的 13 个原创 SVG 图标（`assets/icons/*.svg`）

请使用手写 `<svg>` 编写以下 **13 个原创图标**。视觉风格必须符合 **45° 伪 3D 体积感 + 线性/径向高光渐变 + 柔和投影**（禁止使用单色极简扁平线框图标，也不能抄袭微软原版图标）：

| 图标路径 | 用途 | 视觉意象建议 |
|---|---|---|
| `assets/icons/timecheck.svg` | `TimeCheck 2026` 桌面/开始菜单图标 | 发光青蓝沙漏 + 金属校准环 + "26" 微徽章 |
| `assets/icons/butler.svg` | `机器人管家` 图标 | Y2K 流线银白胶囊型家用机器人头部 + 蓝光电子眼 |
| `assets/icons/lunar-travel.svg` | `月球国际旅行社` 图标 | 环绕银色月球的复古流线火箭 + 玻璃穹顶剪影 |
| `assets/icons/skycar.svg` | `飞天汽车 4S 店` 图标 | 蓝银流线无轮悬浮飞车 + 底部青色反重力光圈 |
| `assets/icons/futurenet.svg` | `未来网` 图标 | 晶莹蓝色地球仪 + 环绕太空银色数据光环 |
| `assets/icons/recycle.svg` | `回收站` 图标 | 半透明冰蓝色斜切高光科技感回收桶 |
| `assets/icons/display.svg` | `显示属性` 图标 | 2003 银色流线宽屏显示器 + 彩虹渐变画面 |
| `assets/icons/about.svg` | `关于本机` 图标 | 晶莹蓝绿宝石球体内嵌未来芯片符号 `i` |
| `assets/icons/start.svg` | 任务栏「开始」按钮图标 | 原创四色光晕未来星徽 / 时间棱镜（非 Windows 旗帜） |
| `assets/icons/volume-on.svg` | 托盘音量开启图标 | 银灰伪 3D 扬声器 + 青蓝声波弧线 |
| `assets/icons/volume-off.svg` | 托盘静音图标 | 银灰扬声器 + 红色玻璃质感斜杠/叉号 |
| `assets/icons/network.svg` | 托盘「量子网络已连接」图标 | 双立面荧光蓝全息终端屏幕 + 脉冲信号点 |
| `assets/icons/power.svg` | 开始菜单/关机电源图标 | 红色玻璃光泽圆按钮 + 白色电源符号 |

---

## 3. 目录结构与模块依赖规范

### 3.1 目标文件树

```text
BackToTheFuture/
├─ index.html
├─ design.md
├─ IMPLEMENTATION.md
├─ README.md
├─ .gitignore
├─ styles/
│  ├─ base.css              # Reset、字体栈、基础工具类、滚动条与响应式断点
│  ├─ themes.css            # Luna 2001 / Chrome 2003 / Aero 2006 双层 CSS 变量
│  ├─ desktop.css           # 开机画面、桌面壁纸与 Canvas 动效层、图标网格、任务栏、开始菜单、右键菜单、气泡、关机画面
│  ├─ windows.css           # 窗口外框、标题栏、三按钮、8 向缩放热区、系统对话框
│  └─ apps/
│     ├─ timecheck.css
│     ├─ butler.css
│     ├─ lunar-travel.css
│     ├─ skycar.css
│     ├─ futurenet.css
│     ├─ recycle.css
│     ├─ display.css
│     └─ about.css
├─ scripts/
│  ├─ main.js               # 入口：开机/刷新判定、OS 装配、首屏焦点、window.BTF 暴露
│  ├─ os/
│  │  ├─ state.js           # 全局状态树、主题/静音/窗口/appStates 内存持久化
│  │  ├─ audio.js           # Web Audio 实时合成音效引擎与首次交互解锁
│  │  ├─ theme.js           # 主题切换、data-theme 绑定、壁纸与 Canvas 动效层控制
│  │  ├─ dialogs.js         # 复古系统确认/提示模态弹窗（替代原生 alert/confirm）
│  │  ├─ wm.js              # 窗口管理器（单例、拖拽、8向缩放、最小化/最大化/关闭、移动端适配）
│  │  ├─ desktop.js         # 桌面图标渲染、选框/选中、右键菜单、桌面网格（移动端）
│  │  └─ startmenu.js       # 任务栏、开始按钮、开始菜单、托盘图标、黄色气泡、2026 时钟
│  ├─ apps/
│  │  ├─ registry.js        # 全部 8 个 v1 应用的元数据注册与统一挂载表
│  │  ├─ timecheck.js
│  │  ├─ butler.js
│  │  ├─ lunar-travel.js
│  │  ├─ skycar.js
│  │  ├─ futurenet.js
│  │  ├─ recycle.js
│  │  ├─ display.js
│  │  └─ about.js
│  └─ agent/
│     ├─ bridge.js          # Agent adapter 注册中心、context 快照生成、系统动作路由
│     └─ local-butler.js    # 默认离线适配器：中文/英文指令解析与人设对话
└─ assets/
   ├─ icons/*.svg           # 13 个原创伪 3D 高光 SVG 图标
   ├─ wallpapers/*.jpg      # 3 张已生成主题壁纸（luna / chrome / aero）
   └─ apps/*.jpg            # 6 张已生成应用概念图（lunar-* / skycar-*）
```

### 3.2 单向依赖原则（严禁循环导入）

```text
state.js ──▶ audio.js / theme.js / dialogs.js
                │
                ▼
              wm.js ◀──▶ registry.js (通过回调/注入避免 apps 直接硬耦合 wm 内部细节)
                │
                ├──▶ desktop.js / startmenu.js
                ├──▶ agent/local-butler.js ──▶ agent/bridge.js
                └──▶ main.js (汇总装配并挂出 window.BTF)
```

> **约定**：各应用模块 `scripts/apps/*.js` 不直接 `import` `wm.js` 或 `theme.js`，而是通过 `mount(container, ctx)` 收到的 `ctx` 上下文（详见 4.5 节）调用系统能力，彻底避免循环引用。

---

## 4. 核心系统接口契约（Exact Contracts）

### 4.1 双层主题 CSS 变量规范（`styles/themes.css`）

通过设置 `document.documentElement.dataset.theme = 'luna' | 'chrome' | 'aero'` 切换主题。CSS 变量强制拆分为**外骨骼层（`--os-*`）**与**材质层（`--mat-*`）**：

| 变量名 | 含义 | `luna` (2001) | `chrome` (2003) | `aero` (2006) |
|---|---|---|---|---|
| `--os-wallpaper` | 桌面壁纸路径 | `url('../assets/wallpapers/luna.jpg')` | `url('../assets/wallpapers/chrome.jpg')` | `url('../assets/wallpapers/aero.jpg')` |
| `--os-titlebar-bg` | 激活窗口标题栏渐变 | XP 蓝立体高光渐变 (`#0058e6` → `#3a93ff`) | 液态铬金属银蓝渐变 (`#263b73` → `#7aa6e8` → `#1f2e59`) | 半透明水蓝玻璃渐变 (`rgba(42,145,214,0.72)`) |
| `--os-titlebar-inactive-bg` | 非激活窗口标题栏 | 柔和灰蓝渐变 (`#7a96df`) | 冷银灰 (`#6b7b99`) | 淡透磨砂灰蓝 (`rgba(155,190,218,0.58)`) |
| `--os-titlebar-text` | 标题栏文字颜色 | `#ffffff`（带 1px 深色文字阴影） | `#f2f7ff` | `#0b2238` 或 `#ffffff`（高对比描边光晕） |
| `--os-window-bg` | 窗口客户区底色 | `#ece9d8`（经典暖灰） | `#e8edf5`（冷银白） | `rgba(240, 249, 255, 0.86)` |
| `--os-window-border` | 窗口边框色 | `#0054e3`（3px 实线立体边） | `#4e6796`（2px 金属双线） | `rgba(255,255,255,0.75)` + 外框描边 |
| `--os-taskbar-bg` | 任务栏背景 | XP 蓝渐变条 | 深靛银金属条 | 半透明暗翠蓝毛玻璃条 |
| `--os-start-bg` | 开始按钮渐变 | 经典亮翠绿立体胶囊 | 电光蓝紫金属胶囊 | 碧蓝水晶发光圆角按钮 |
| `--os-accent` | 主题主强调色 | `#245edb` | `#4c6ef5` | `#0fa3b1` |
| `--os-btn-bg` | 标准控件按钮底色 | `#f5f4ee` → `#d8d5c8` 凸起渐变 | 银白铬金属高光渐变 | 冰蓝透明高光渐变 |
| `--mat-radius` | 窗口与面板圆角 | `6px 6px 0 0`（XP 顶圆底直） | `10px`（Y2K 饱满圆角） | `9px` |
| `--mat-blur` | 玻璃模糊度 (`backdrop-filter`) | `none` | `blur(6px)` | `blur(16px) saturate(1.4)` |
| `--mat-highlight` | 顶部高光反射条样式 | 顶部 2px 浅白高光 | 锐利斜向液态金属高光带 | 柔和上半部弧形玻璃反光层 |
| `--mat-shadow` | 窗口阴影 | `0 6px 18px rgba(0,0,0,0.38)` | `0 10px 28px rgba(10,20,60,0.45)` | `0 14px 36px rgba(0,55,85,0.32)` |

**Canvas 动效叠加层（`scripts/os/theme.js`）**：
- 在桌面壁纸上方、桌面图标下方放置一个 `pointer-events: none` 的 `<canvas id="desktop-fx-canvas">`：
  - `luna`：缓慢飘动的微光气泡与纤细白色飞行光轨；
  - `chrome`：轻微流动的星芒微粒与全息网格扫描微光；
  - `aero`：缓缓上升的彩虹折射通透气泡。
- 需监听 `window.resize` 自适应分辨率，使用 `requestAnimationFrame`，并限制粒子数量（<= 25 个）以保证低 CPU 占用。

---

### 4.2 全局状态与内存持久化（`scripts/os/state.js`）

```js
export const state = {
  theme: 'luna',            // 'luna' | 'chrome' | 'aero'
  muted: false,             // 音频静音开关
  booted: false,            // 当前状态是否已进入桌面
  shuttingDown: false,      // 是否处于关机画面
  activeAppId: null,        // 当前聚焦窗口 id
  zIndexCounter: 100,       // 窗口层级递增计数器
  windows: new Map(),       // appId -> { id, el, isMinimized, isMaximized, bounds, restoreBounds }
  appStates: new Map(),     // appId -> 任意应用自定义状态对象（关闭窗口销毁 DOM 时保留于内存）
};
```

- **内存状态保留规则**：
  - 最小化（Minimize）：仅隐藏窗口 DOM（`display: none` / `visibility` 切换），DOM 与内部状态均完整保留。
  - 关闭（Close）：调用可选 `app.unmount?.(bodyEl)` 后移除窗口 DOM，但 **`state.appStates.get(appId)` 不清空**，再次打开该应用时自动从 `ctx.getState()` 恢复之前的状态（如管家对话记录、飞天汽车选装配置、回收站删除状态等）。

---

### 4.3 窗口管理器（`scripts/os/wm.js`）

导出 `createWindowManager(deps)`，暴露方法：
- `openApp(appId, params)`：
  - **单例模式**：如果 `appId` 已存在窗口：
    - 若已最小化，取消最小化并恢复显示；
    - 调用 `focusApp(appId)` 置顶聚焦；
    - 若传入了 `params`，通知或更新应用。
  - 若不存在：创建窗口 DOM，从 `registry` 读取 `defaultSize` / `minSize`，计算错开级联位置（居中偏左上 + 按已开窗口数微偏移，避免完全重叠），注入 `ctx` 调用 `app.mount(bodyEl, ctx)`，播放 `open` 音效。
- `closeApp(appId)`：触发 `unmount`，移除窗口与任务栏项，更新 `activeAppId`，播放 `close` 音效。
- `minimizeApp(appId)`：隐藏窗口，切换焦点至下一个最顶层非最小化窗口，播放 `minimize` 音效。
- `toggleMaximize(appId)`：在普通尺寸与最大化（占满桌面可用工作区，不遮挡底部任务栏）间切换；双击标题栏同样触发此方法。
- `focusApp(appId)`：更新 `zIndexCounter += 1`，切换 `.is-active` 类，同步任务栏按钮高亮态。
- `getOpenAppIds()` / `isAppOpen(appId)`：供 `bridge.js` 与 `startmenu.js` 查询。

**交互细节约束**：
1. **拖拽移动**：仅按住标题栏（排除右上角 3 个控制按钮）时触发；最大化状态下若拖拽标题栏，可拒绝移动或先自动还原再跟随鼠标；始终限制标题栏顶部 `top >= 0`，且至少保留 `40px` 标题栏在视口内以免拖丢。
2. **四边及四角 8 向缩放**：
   - 在每个窗口外框注入 8 个不可见缩放热区（`n, s, e, w, ne, nw, se, sw`），边热区宽/高 `6px`，角热区 `12px x 12px`。
   - 拖动时受 `minSize`（如 `320x240`）和桌面可用工作区边界约束；最大化状态及移动端视口下禁用缩放。
3. **移动端适配（`window.innerWidth <= 768`）**：
   - 所有打开的窗口强制全屏占满工作区（任务栏上方区域），隐藏最大化/缩放手柄；
   - 桌面图标区域自动切换为移动端网格启动器，**单击图标直接调用 `openApp(id)`**（桌面端 `> 768px` 保持单击选中高亮、双击打开）。

---

### 4.4 开机 / 刷新 / 关机生命周期（`scripts/main.js`）

1. **开机与 `sessionStorage` 策略**：
   - 定义常量 `const BOOT_SESSION_KEY = 'btf_booted';`
   - 页面加载时检查 `sessionStorage.getItem(BOOT_SESSION_KEY) === '1'`：
     - **为真（同一标签页内刷新）**：跳过开机画面，直接渲染桌面并进入首屏焦点流程。
     - **为假（新开窗口/标签页首次访问，或关机后重新通电）**：显示黑屏通电画面（原创未来棱镜 Logo + 文案 `BackToTheFuture OS · Designed in 2003 · For the year 2026` + 经典分段荧光蓝滚动进度条 + 底部提示「点击画面加速跳过并开启系统音效」）。
   - 进度条自动运行约 `1500ms` 后写入 `sessionStorage.setItem(BOOT_SESSION_KEY, '1')` 进入桌面；用户点击开机画面任意位置立即解锁 Web Audio、播放 `boot` 开机和弦并将进度条加速至 `100%` 进入桌面。
2. **首屏焦点（进入桌面后自动执行）**：
   - 延迟约 `200ms` 自动打开核心应用 `timecheck`；
   - 延迟约 `450ms` 在右下角系统托盘弹出经典浅黄底圆角气泡提示（带小关闭叉，约 `8s` 后自动淡出或点击气泡直接聚焦 `timecheck`）：
     > **检测到外部时间线已同步至 2026 年**
     > 当年的 12 项未来预言已就绪，点击查看「TimeCheck 2026」现实对照。
3. **关机与重新通电**：
   - 触发关机（开始菜单或机器人管家指令）后：关闭/隐藏所有窗口，播放 `shutdown` 音效，展示复古关机画面：「现在可以安全地关闭时间机器了」，并提供一个经典的立体按钮 **「重新通电」**。
   - 点击「重新通电」：移除 `sessionStorage.removeItem(BOOT_SESSION_KEY)` 并重新执行开机流程（重播开机 Logo 动画、清空旧运行态或重新进桌面）。

---

### 4.5 应用注册表与 8 大 v1 应用契约（`scripts/apps/registry.js`）

每个应用模块导出一个标准描述符对象，或在 `registry.js` 中统一注册：

```js
// 应用描述符结构
{
  id: 'timecheck',                 // 唯一 ID
  title: '未来对照 TimeCheck 2026', // 窗口标题栏与任务栏名称
  icon: 'assets/icons/timecheck.svg',
  desktop: true,                   // 是否显示在桌面图标栏
  startMenu: 'left',               // 'left'（未来程序） | 'right'（我的时空） | null
  defaultSize: { width: 760, height: 540 },
  minSize: { width: 420, height: 340 },
  mount(container, ctx) { /* 渲染 DOM，绑定事件 */ },
  unmount(container) { /* 可选：清理定时器等，不要销毁内存态 */ },
}
```

**注入给每个应用的 `ctx` 上下文对象**：
```js
ctx = {
  appId,
  getState: (fallback) => ...,     // 读取 state.appStates 中的持久化状态
  setState: (patchOrNext) => ...,  // 更新状态（自动合并对象或覆盖）
  openApp: (id, params) => ...,    // 打开其他应用
  closeSelf: () => ...,
  setTheme: (themeId) => ...,
  getTheme: () => state.theme,
  setMuted: (bool) => ...,
  isMuted: () => state.muted,
  shutdown: () => ...,
  playSound: (type) => ...,
  showDialog: ({ title, message, type, confirmText, cancelText }) => Promise<boolean>,
  showToast: (text) => ...,
  agentBridge: ...,                // 仅 butler 需要：调用 sendMessage / 获取 adapter 信息
};
```

#### 全部 8 个 v1 应用规格细节

| `id` | 默认尺寸 / 最小尺寸 | `desktop` / `startMenu` | 核心功能、配图接入与内存状态保留要点 |
|---|---|---|---|
| `timecheck` | `780×560` / `440×360` | `true` / `left` | **叙事包装**：「时空校准器 v2026.12 — 现实校验模块」，顶部显示 `时间基准：2003 出厂预设 ↔ 2026.12 现实信号已接入` 校准条与实现度统计条。<br>**核心功能**：12 条预言（严格按 `design.md` 第 4 节 12 条清单，文案保持定性保守），支持顶部筛选标签（`全部 12` / `已实现 4` / `部分实现 5` / `落空 3`），点击条目手风琴展开或双栏对比「2003 年的说法 vs 2026 年实际」。<br>**状态保留**：保留当前筛选分类与展开条目 ID。 |
| `butler` | `680×520` / `400×340` | `true` / `left` | **左侧/顶部状态区**：机器人管家头像、状态灯（`本地规则引擎离线待命` / 外部注册名称）、快捷动作芯片（如「打开 TimeCheck」「切换到 Aero」「静音」「打开飞天汽车」）。<br>**主对话区**：消息气泡流 + 输入框 + 发送按钮，支持回车发送；能执行并反馈系统动作。<br>**底部/折叠面板「适配器状态 / 开发者接口说明」**：明确显示当前适配器（默认 `local-butler`），附带可一键复制的 `window.BTF.registerAgent(...)` 示例代码（**不做无法发请求的假 HTTP URL 输入框**）。<br>**状态保留**：完整保留对话历史 `messages` 与说明面板展开状态。 |
| `lunar-travel` | `760×540` / `440×360` | `true` / `left` | **3 个套餐卡片**（必须分别展示 `assets/apps/lunar-sea.jpg`、`assets/apps/lunar-honeymoon.jpg`、`assets/apps/lunar-observatory.jpg`）：月海七日游、环形山蜜月、地球观测站；附虚构 2003 价格（如新世纪太空币/人民币）、行程亮点、2003 年网友复古留言评价区。<br>**假在线预订流程**：点击「立即预订」在应用内弹出/切换预订表单（选择出发日期如 `2026-05`、人数、舱位等级），提交后通过 `ctx.showDialog` 弹出复古确认框（如「预订请求已登记至 2003 月球调度中心，请于登月前 3 天前往近地轨道港领取纸质船票！」）。<br>**状态保留**：保留选中套餐、已填预订记录列表。 |
| `skycar` | `800×560` / `460×380` | `true` / `left` | **3 款车型切换**（分别展示 `assets/apps/skycar-nebula.jpg`、`assets/apps/skycar-silverwing.jpg`、`assets/apps/skycar-ecovan.jpg`）：星云 S1（家用轿车）、银翼 GT 2026（液态金属超跑）、生态方舟 EcoVan（家庭飞艇）。<br>**实时配置器**：车身颜色标签（注意：仅作为配置参数与色块显示，车型主图展示对应概念图并可加轻微光泽徽章）、选装复选框（反重力静音引擎、高空自动降落伞、2026 卫星自动导航、全息投影仪表盘），**总价与 36 期分期月供实时跳变计算**；附「今日空中高速路况」小组件（如 `太平洋跨海空道 畅通 · 限高 800m`）；点击「预约试飞」弹复古确认框。<br>**状态保留**：保留当前车型、选装勾选项与已预约状态。 |
| `futurenet` | `780×540` / `440×340` | `true` / `left` | **IE6 时代复古浏览器外壳**：地址栏（预设 `http://www.future2026.net.cn/index.htm` 不可真实外网跳转，支持切换到内置子页签如「新闻」「友情链接」）、前进/后退/刷新假按钮、右上角旋转地球仪小徽章。<br>**2000 年代中文门户页**：高密度复古边框分栏布局、滚动公告条（CSS marquee 效果，非已废弃 HTML `<marquee>` 标签或纯 CSS 平滑滚动）、2003 年视角未来新闻头条、复古像素风访客计数器（如 `您是第 00200326 位时空访客` 且每次打开+1）、闪烁的「🚧 本栏目火热建站中（预计 2025 年完工）」动画徽章、友情链接区（点击触发复古提示框或对应站内应用）。<br>**状态保留**：保留访客计数值与当前子页签。 |
| `recycle` | `540×400` / `340×280` | `true` / `null` | **彩蛋文件列表**：`永动机专利申请书.doc`、`飞行汽车驾照(作废).jpg`、`火星移民首批排队号_2003.txt`、`Windows_Longhorn_保密设计稿.ppt`、`纸质报纸告别仪式邀请函.eml` 等。<br>**交互**：双击文件弹出复古弹窗预览一段幽默的 2003 脑洞正文；工具栏提供「清空回收站」与「还原这些梦想」按钮；点击「清空回收站」先调用 `ctx.showDialog` 询问「这些未来还没有过时，确定删除？」——确认后清空列表（列表显示「空空如也，或许未来正在发生」），点「还原」可恢复。<br>**状态保留**：保留是否已清空状态。 |
| `display` | `520×440` / `380×320` | `false` / `right` | **系统显示属性窗口**：顶部模拟小显示器预览框（实时缩略渲染对应壁纸图与微型窗口框）；下方三套主题单选列表（`Luna 2001` / `Chrome 2003` / `Aero 2006`）及风格简介；提供「应用」与「确定」按钮（也可点击列表立即预览，点确定关闭），也可从桌面右键「显示属性」、开始菜单右侧、机器人管家打开。<br>**状态保留**：无需特殊状态，直接同步全局 `state.theme`。 |
| `about` | `460×380` / `340×300` | `false` / `right` | **系统属性小窗口**：原创 OS 徽标、版本标注 `BackToTheFuture OS Version 2003 (Build 2026.12)`、虚构硬件规格（如 `量子光核处理器 12.8 THz`、`全息显存 64 GB`、`时间同步基准：2003 → 2026`）、版权说明（原创重制声明，零第三方版权素材）。 |

---

### 4.6 Web Audio 合成音效契约（`scripts/os/audio.js`）

使用浏览器原生 `AudioContext` 实时合成（不加载任何 `.mp3`/`.wav` 文件）：
- **首次交互解锁**：监听 `pointerdown` / `keydown`（捕获阶段 `{ once: true }`），调用 `ctx.resume()` 解锁音频上下文。
- **导出方法**：
  - `unlockAudio()`
  - `playSound(name)`：支持 `'boot'`（温暖上升的千年之交水晶和弦）、`'click'`（短促机械微动声）、`'open'`（清脆玻璃升调）、`'close'`（轻柔降调）、`'minimize'`（下滑音）、`'error'`（经典双音低沉提示）、`'notify'`（气泡双连清脆音）、`'shutdown'`（舒缓下降渐弱和弦）。
  - `setMuted(bool)` / `isMuted()`：静音时静默跳过所有 `playSound` 调用。

---

### 4.7 Agent Bridge 契约（`scripts/agent/bridge.js` & `local-butler.js`）

1. **全局暴露（`scripts/main.js` 挂载）**：
   ```js
   window.BTF = {
     registerAgent(adapter) { ... },
     resetAgent() { ... }, // 切回默认 local-butler
     getAgentInfo() { ... },
     getContext() { ... },
   };
   ```
2. **Adapter 契约**：
   - 接入方实现 `{ name: string, async send({ messages, context }) }`，返回 `{ text: string, actions?: Array<{ type: string, app?: string, theme?: string, muted?: boolean, params?: object }> }`。
   - **自动注入的 `context` 快照**：
     ```js
     {
       openApps: ['timecheck', 'butler'],   // 当前已打开窗口 id 列表
       activeApp: 'butler',                 // 当前焦点窗口 id
       theme: 'luna',                       // 'luna' | 'chrome' | 'aero'
       muted: false,
       availableApps: ['timecheck', 'butler', 'lunar-travel', 'skycar', 'futurenet', 'recycle', 'display', 'about'],
       availableThemes: ['luna', 'chrome', 'aero'],
       time: '2026-12-17T...',              // 当前 ISO 时间或 2026 系统时间字符串
     }
     ```
3. **支持的系统动作路由（`bridge.js` 统一执行）**：
   - `{ type: 'open-app', app: appId, params }` → `wm.openApp(appId, params)`
   - `{ type: 'close-app', app: appId }` → `wm.closeApp(appId)`
   - `{ type: 'set-theme', theme: themeId }` → `themeManager.setTheme(themeId)`
   - `{ type: 'set-muted', muted: bool }` → `audio.setMuted(bool)`
   - `{ type: 'shutdown' }` → 执行系统关机流程
4. **默认离线适配器 `local-butler.js`**：
   - 解析自然语言关键词（中英文兼容）：
     - 打开/关闭任意 v1 应用（例如「打开月球旅行」「看看飞天汽车」「打开显示属性」「关闭未来网」）；
     - 切换三套主题（例如「切换 aero」「换成铬金属」「回到经典 xp/luna」）；
     - 声音控制（「静音」「关闭声音」「打开声音/取消静音」）；
     - 系统关机（「关机」「关闭时间机器」）；
     - 闲聊彩蛋（询问「现在几几年」「你是谁」「2026 年有飞行汽车吗」「帮助/指令列表」返回充满 2003 年乐观管家口吻的幽默回复）。

---

## 5. 给 OpenCode（DeepSeek）的 4 阶段开发提示词

请按顺序将以下 4 段提示词依次发送给 OpenCode（DeepSeek），每完成一个阶段先在浏览器 `http://localhost:4173` 自检通过再进入下一阶段：

### Phase 1：构建基础骨架、双层主题、开机与音频引擎
> 请先阅读 `design.md` 和 `IMPLEMENTATION.md` 第 1~4.2、4.4、4.6 节。
> 注意：`assets/wallpapers/*.jpg` 和 `assets/apps/*.jpg` 已就绪，请勿修改或覆写这些图片。
> 本阶段目标：
> 1. 创建 `index.html`、`styles/base.css`、`styles/themes.css`、`styles/desktop.css`、`styles/windows.css`（严格实现 `luna` / `chrome` / `aero` 双层 `--os-*` 与 `--mat-*` 变量，以及壁纸底图）。
> 2. 编写 `assets/icons/` 下的 13 个原创 45° 伪 3D 高光 SVG 图标（清单见 `IMPLEMENTATION.md` 2.2 节）。
> 3. 实现 `scripts/os/state.js`、`scripts/os/audio.js`（Web Audio 合成 8 种音效与首次交互解锁）、`scripts/os/theme.js`（主题切换 + `#desktop-fx-canvas` 轻量动态叠加层）、`scripts/os/dialogs.js`（复古系统模态弹窗）。
> 4. 实现开机黑屏通电 Logo + 滚动进度条（点击可加速跳过，按 `sessionStorage` key `btf_booted` 实现同标签刷新跳过开机、关闭重开重播开机）与关机画面（「现在可以安全地关闭时间机器了」+「重新通电」按钮）。
> 完成后检查静态资源路径无 404、控制台无报错。

### Phase 2：实现窗口管理器（8 向缩放/单例）、桌面与开始菜单
> 继续基于 `design.md` 和 `IMPLEMENTATION.md` 4.3、4.4 节开发系统外壳：
> 1. 实现 `scripts/os/wm.js`：单例打开/聚焦/还原、标题栏拖拽移动（不出视口）、四边与四角 8 向 resize（受 `minSize` 与视口约束，最大化与移动端禁用）、双击标题栏最大化、最小化保留 DOM、关闭销毁 DOM 但保留 `state.appStates`。
> 2. 实现 `scripts/os/desktop.js`：桌面图标（桌面端单击选中/双击打开；`<=768px` 移动端变为网格启动器并支持单击直接打开）、桌面右键菜单（刷新、排列图标、显示属性）。
> 3. 实现 `scripts/os/startmenu.js`：任务栏、开始按钮、左右双栏开始菜单（左侧「未来程序」、右侧「我的时空」）、运行中窗口任务按钮、托盘（音量开关、量子网络图标、2026 时钟）以及经典的黄色托盘气泡提示。
> 4. 创建占位版 `scripts/apps/registry.js` 与 `scripts/main.js`，验证开机进桌面自动打开首屏应用并弹出气泡、窗口 8 向缩放与三主题切换、移动端布局无横向溢出。

### Phase 3：完整实现全部 8 个 v1 应用与视觉材质打磨
> 请严格按照 `IMPLEMENTATION.md` 2.1 节与 4.5 节的契约，逐一实现 `scripts/apps/*.js` 与 `styles/apps/*.css`（每个应用通过 `ctx.getState/setState` 保留关闭重开后的内存状态，禁止循环引用 `wm.js`）：
> 1. `timecheck.js`：时空校准器 v2026.12 叙事包装 + `design.md` 全部 12 条预言对照 + 分类筛选 + 展开对照。
> 2. `lunar-travel.js`：接入 `assets/apps/lunar-sea.jpg`、`lunar-honeymoon.jpg`、`lunar-observatory.jpg`，含 2003 网友评价、假预订表单与 `ctx.showDialog` 确认弹窗。
> 3. `skycar.js`：接入 `assets/apps/skycar-nebula.jpg`、`skycar-silverwing.jpg`、`skycar-ecovan.jpg`，含颜色/选装实时总价与 36 期分期计算、空中高速路况组件、预约试飞弹窗。
> 4. `futurenet.js`：IE6 复古浏览器框 + 2000 年代中文门户页（未来新闻、访客计数器、「建站中」动态徽章、友情链接）。
> 5. `recycle.js`：彩蛋文件列表 + 双击预览正文 + 「清空回收站」确认弹窗（「这些未来还没有过时，确定删除？」）+ 还原梦想功能。
> 6. `display.js` & `about.js`：显示属性实时预览/切换三主题 + 关于本机（2003 设计 · 2026 运行）。
> 7. `butler.js`：先完成聊天 UI、状态面板、快捷芯片与「适配器状态 / 开发者接口说明」可复制代码面板（不做假 HTTP 输入框）。

### Phase 4：接入 Agent Bridge、本地管家指令与全量验收
> 请按 `IMPLEMENTATION.md` 4.7 节与 `design.md` 第 8 节完成最后整合与验收：
> 1. 实现 `scripts/agent/bridge.js`、`scripts/agent/local-butler.js` 并在 `scripts/main.js` 暴露 `window.BTF.registerAgent` / `resetAgent` / `getAgentInfo` / `getContext`。
> 2. 联调 `butler.js` 与 `local-butler.js`，确保输入中文/英文自然语言指令可真实触发 `open-app`、`close-app`、`set-theme`、`set-muted`、`shutdown`，并在 `window.BTF.registerAgent(...)` 注入外部自定义适配器时能正确收到完整 `context` 快照并路由返回 `actions`。
> 3. 编写 `README.md` 与 `.gitignore`，启动 `python -m http.server 4173` 在桌面宽屏（如 1440×900）、平板（768×1024）、手机（390×844）下逐项核对 `design.md` 第 8 节全部验收清单，确认零控制台报错与零横向溢出后关闭预览服务。
