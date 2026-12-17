// ============================================================
// BackToTheFuture OS 2026 — scripts/main.js
// 入口：开机 / 刷新判定（sessionStorage: btf_booted）、Hash 路由
// （#/post/<slug>、#/blog 直链跳过开机并直达博客）、OS 装配、
// 干净桌面 + 欢迎气泡、关机 / 重新通电、window.BTF 暴露
// ============================================================

import { state, emit, resetWindowRuntime } from './os/state.js';
import {
  bindAudioUnlock,
  unlockAudio,
  playSound,
  setMuted,
  isMuted,
  isAudioUnlocked,
} from './os/audio.js';
import { createThemeManager, THEMES, isValidTheme, getThemeMeta } from './os/theme.js';
import { showDialog, showToast, showBsod, hideBsod } from './os/dialogs.js';
import { createWindowManager } from './os/wm.js';
import { createDesktop } from './os/desktop.js';
import { createStartMenu } from './os/startmenu.js';
import { createWidgets } from './os/widgets.js';
import {
  createScreensaverManager,
  createScreensaverController,
  normalizeScreensaverId,
  getScreensaverName,
} from './os/screensaver.js';
import { registry, getApp } from './apps/registry.js';
import { createAgentBridge } from './agent/bridge.js';
import { createLocalButler } from './agent/local-butler.js';

const BOOT_SESSION_KEY = 'btf_booted';
const BOOT_DURATION = 2200;
const BOOT_ACCEL_DURATION = 260;
const DEFAULT_TITLE = 'BackToTheFuture OS 2026 — 回到过去想象中的未来';

// ---------- Hash 路由：文章直达与博客入口 ----------

/**
 * 解析 location.hash：
 *   #/post/<slug> → { name: 'post', slug }
 *   #/blog        → { name: 'blog' }
 *   其他 / 空     → null（普通访问，保持干净桌面）
 */
function parseRoute(hash = window.location.hash) {
  const raw = String(hash || '').replace(/^#/, '');
  const postMatch = raw.match(/^\/post\/([^/?#]+)\/?$/);
  if (postMatch) {
    let slug = postMatch[1];
    try {
      slug = decodeURIComponent(postMatch[1]);
    } catch { /* 保留原始 slug */ }
    return { name: 'post', slug };
  }
  if (/^\/blog\/?$/.test(raw)) {
    return { name: 'blog' };
  }
  return null;
}

// ---------- DOM 引用 ----------

const bootScreen = document.getElementById('boot-screen');
const bootProgress = document.getElementById('boot-progress');
const desktopEl = document.getElementById('desktop');
const shutdownScreen = document.getElementById('shutdown-screen');
const repowerBtn = document.getElementById('repower-btn');
const fxCanvas = document.getElementById('desktop-fx-canvas');
const dialogsLayer = document.getElementById('dialogs-layer');

if (!bootScreen || !bootProgress || !desktopEl || !shutdownScreen || !repowerBtn) {
  throw new Error('[main] 页面骨架缺失，无法启动 BackToTheFuture OS');
}

// ---------- 开机进度条状态 ----------

function renderBootProgress(progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  bootProgress.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
}

// ---------- sessionStorage 安全封装 ----------

function sessionGet() {
  try {
    return sessionStorage.getItem(BOOT_SESSION_KEY);
  } catch {
    return null;
  }
}

function sessionSet() {
  try {
    sessionStorage.setItem(BOOT_SESSION_KEY, '1');
  } catch { /* 隐私模式等场景忽略 */ }
}

function sessionClear() {
  try {
    sessionStorage.removeItem(BOOT_SESSION_KEY);
  } catch { /* 忽略 */ }
}

// ---------- 系统装配 ----------

bindAudioUnlock();

const themeManager = createThemeManager({ canvas: fxCanvas });

let wm = null;
let startMenu = null;
let bridge = null;
let focusTimers = [];
let bootController = null;

/**
 * 空闲自动屏保在这些状态下不触发：
 * 开机画面 / 关机画面 / 蓝屏 / 博客专注阅读 / 屏保自身。
 */
function isScreensaverAutoBlocked() {
  if (!state.booted || state.shuttingDown) return true;
  if (bootScreen && !bootScreen.hidden) return true;
  if (shutdownScreen && !shutdownScreen.hidden) return true;
  if (document.querySelector('.bsod-screen')) return true;
  if (document.querySelector('.blog-focus-overlay')) return true;
  if (screensaver && screensaver.isActive()) return true;
  return false;
}

const screensaver = createScreensaverManager({ isBlocked: isScreensaverAutoBlocked });

function clearFocusTimers() {
  for (const timer of focusTimers) window.clearTimeout(timer);
  focusTimers = [];
}

/** Agent Bridge 注入的 context 快照（每次调用生成新对象） */
function getContext() {
  return {
    openApps: wm ? wm.getOpenAppIds() : [],
    activeApp: state.activeAppId,
    theme: state.theme,
    muted: state.muted,
    availableApps: registry.map((app) => app.id),
    availableThemes: THEMES.map((theme) => theme.id),
    time: new Date().toISOString(),
  };
}

const localButler = createLocalButler({ apps: registry, themes: THEMES });

bridge = createAgentBridge({
  getContext,
  defaultAdapter: localButler,
  actions: {
    'open-app': (action) => {
      const app = getApp(action.app);
      if (!app) return { ok: false, detail: `未知应用：${action.app}` };
      const ok = wm.openApp(action.app, action.params);
      return { ok: Boolean(ok), detail: ok ? `已打开「${app.title}」` : `无法打开「${app.title}」` };
    },
    'close-app': (action) => {
      const app = getApp(action.app);
      if (!app) return { ok: false, detail: `未知应用：${action.app}` };
      if (!wm.isAppOpen(action.app)) return { ok: false, detail: `「${app.title}」当前并未打开` };
      const ok = wm.closeApp(action.app);
      return { ok: Boolean(ok), detail: ok ? `已关闭「${app.title}」` : `无法关闭「${app.title}」` };
    },
    'set-theme': (action) => {
      if (!isValidTheme(action.theme)) return { ok: false, detail: `未知主题：${action.theme}` };
      if (state.theme === action.theme) {
        return { ok: true, detail: `当前已是「${getThemeMeta(action.theme).name}」主题` };
      }
      const ok = themeManager.setTheme(action.theme);
      if (ok) playSound('click');
      return { ok: Boolean(ok), detail: ok ? `已切换到「${getThemeMeta(action.theme).name}」` : '切换主题失败' };
    },
    'set-muted': (action) => {
      const next = Boolean(action.muted);
      if (next === state.muted) {
        return { ok: true, detail: next ? '当前已是静音状态' : '当前声音已开启' };
      }
      if (next) {
        playSound('click');
        setMuted(true);
      } else {
        setMuted(false);
        playSound('click');
      }
      return { ok: true, detail: next ? '已静音' : '已取消静音' };
    },
    shutdown: () => {
      if (!state.booted || state.shuttingDown) {
        return { ok: false, detail: '当前没有可以关闭的运行会话' };
      }
      requestShutdown();
      return { ok: true, detail: '正在关闭时间机器' };
    },
    bsod: () => {
      screensaver.stop({ immediate: true });
      const ok = showBsod();
      return {
        ok,
        detail: ok ? '时空悖论蓝屏已触发（按任意键或点击画面即可安全返回桌面）' : '时空悖论蓝屏当前无法触发',
      };
    },
    'start-screensaver': (action) => {
      const raw = action && action.saver !== undefined ? action.saver : action?.id;
      const saverId = normalizeScreensaverId(raw);
      if (!saverId) {
        return { ok: false, detail: `未知屏幕保护程序：${raw ?? '（未指定）'}` };
      }
      const ok = screensaver.start(saverId, { auto: false });
      return {
        ok,
        detail: ok ? `正在启动屏幕保护程序「${getScreensaverName(saverId)}」` : '当前无法启动屏幕保护程序',
      };
    },
  },
});

wm = createWindowManager({
  registry,
  playSound,
  showDialog,
  showToast,
  setTheme: (themeId) => themeManager.setTheme(themeId),
  setMuted,
  shutdown: requestShutdown,
  showBsod,
  startScreensaver: (id, options) => screensaver.start(id, options),
  getScreensaverSettings: () => screensaver.getSettings(),
  setScreensaverSettings: (patch) => screensaver.setSettings(patch),
  createScreensaverPreview: (canvas, id) => createScreensaverController({ canvas, id, preview: true }),
  getAgentBridge: () => bridge,
});

// 桌面右侧 Longhorn 风格透明玻璃挂件（时钟 / 主题胶囊 / 气象波形 / 最新日志）
const widgets = createWidgets({
  openApp: (appId, params) => wm.openApp(appId, params),
  setTheme: (themeId) => {
    if (!isValidTheme(themeId)) return false;
    if (state.theme === themeId) {
      playSound('click');
      return true;
    }
    const ok = themeManager.setTheme(themeId);
    if (ok) playSound('click');
    return ok;
  },
  playSound,
});

createDesktop({
  registry,
  openApp: (appId, params) => wm.openApp(appId, params),
  playSound,
  showToast,
  onRefresh: () => themeManager.refresh(),
  getWidgetsVisible: () => widgets.isVisible(),
  toggleWidgets: () => widgets.toggle(),
});

startMenu = createStartMenu({
  registry,
  openApp: (appId, params) => wm.openApp(appId, params),
  minimizeApp: (appId) => wm.minimizeApp(appId),
  setMuted,
  isMuted,
  playSound,
  showToast,
  shutdown: requestShutdown,
});

// ---------- window.BTF 全局接口 ----------

window.BTF = {
  registerAgent(adapter) {
    return bridge.register(adapter);
  },
  resetAgent() {
    return bridge.reset();
  },
  getAgentInfo() {
    return bridge.getInfo();
  },
  getContext() {
    return getContext();
  },
};

// ---------- 开机 / 关机生命周期 ----------

function showBootScreen() {
  bootScreen.hidden = false;
  bootScreen.classList.remove('is-leaving', 'is-accelerating');
  desktopEl.classList.add('is-hidden');
  desktopEl.setAttribute('aria-hidden', 'true');
  shutdownScreen.hidden = true;
}

function hideBootScreen() {
  bootScreen.classList.add('is-leaving');
  window.setTimeout(() => {
    if (bootScreen.classList.contains('is-leaving')) bootScreen.hidden = true;
  }, 430);
}

function showDesktop() {
  desktopEl.classList.remove('is-hidden');
  desktopEl.setAttribute('aria-hidden', 'false');
}

/**
 * 进入桌面。
 *  - route 为空：保持干净桌面，不自动打开任何窗口；约 450ms 后弹出轻量欢迎气泡（点击打开「我的日志」）。
 *  - route 为 { name: 'post', slug }：直接打开 blog 并定位到文章（跳过开机已在外部完成）。
 *  - route 为 { name: 'blog' }：直接打开 blog 列表。
 */
function enterDesktop({ route = null } = {}) {
  showDesktop();
  state.booted = true;
  state.shuttingDown = false;
  emit('bootstate', { booted: true });
  themeManager.refresh();
  clearFocusTimers();

  if (route && (route.name === 'post' || route.name === 'blog')) {
    focusTimers.push(window.setTimeout(() => {
      if (!state.booted || state.shuttingDown) return;
      if (route.name === 'post') {
        wm.openApp('blog', { slug: route.slug });
      } else {
        wm.openApp('blog', { view: 'list', fromRoute: true });
      }
    }, 60));
    return;
  }

  // 普通访问：桌面保持干净，只保留右下角的轻量欢迎气泡
  focusTimers.push(window.setTimeout(() => {
    if (!state.booted || state.shuttingDown) return;
    startMenu.showBubble({
      title: '欢迎回到 2026 · 桌面已就绪',
      text: '这里是机主的未来概念机。点击打开「我的日志」，看看最近在折腾什么。',
      duration: 8000,
      onClick: () => {
        wm.openApp('blog');
      },
    });
  }, 450));
}

function runBootFlow({ route = null } = {}) {
  clearFocusTimers();
  if (bootController) bootController.cancel();
  showBootScreen();
  renderBootProgress(0);

  let finished = false;
  let rafId = 0;
  let progress = 0;
  const startedAt = performance.now();

  const finish = (viaClick) => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    bootController = null;
    sessionSet();
    // 自动走完开机（例如重新通电）且音频已解锁时，补上开机和弦
    if (!viaClick && isAudioUnlocked()) playSound('boot');
    hideBootScreen();
    enterDesktop({ route });
  };

  const normalTick = (now) => {
    if (finished) return;
    const p = Math.min(1, (now - startedAt) / BOOT_DURATION);
    progress = Math.max(progress, p);
    renderBootProgress(progress);
    if (p >= 1) {
      finish(false);
      return;
    }
    rafId = requestAnimationFrame(normalTick);
  };
  rafId = requestAnimationFrame(normalTick);

  bootController = {
    accelerate() {
      if (finished) return;
      cancelAnimationFrame(rafId);
      bootScreen.classList.add('is-accelerating');
      unlockAudio();
      playSound('boot');
      const from = progress;
      const accelStart = performance.now();
      const accelTick = (now) => {
        if (finished) return;
        const t = Math.min(1, (now - accelStart) / BOOT_ACCEL_DURATION);
        progress = from + (1 - from) * t;
        renderBootProgress(progress);
        if (t >= 1) {
          finish(true);
          return;
        }
        rafId = requestAnimationFrame(accelTick);
      };
      rafId = requestAnimationFrame(accelTick);
    },
    cancel() {
      finished = true;
      cancelAnimationFrame(rafId);
    },
    isRunning: () => !finished,
  };
}

function requestShutdown() {
  if (state.shuttingDown || !state.booted) return false;
  clearFocusTimers();
  screensaver.stop({ immediate: true });
  hideBsod();
  // 静默关闭所有窗口（保留 state.appStates 内存态）
  wm.closeAll({ silent: true });
  resetWindowRuntime();
  // 关机即视为本次会话结束：清除 sessionStorage 标记，
  // 这样在关机画面直接刷新浏览器时也会重新播放开机动画（而不是跳过开机）
  sessionClear();
  state.shuttingDown = true;
  state.booted = false;
  emit('shutdownchange', { shuttingDown: true });
  playSound('shutdown');
  if (dialogsLayer) dialogsLayer.replaceChildren();
  desktopEl.classList.add('is-hidden');
  desktopEl.setAttribute('aria-hidden', 'true');
  shutdownScreen.hidden = false;
  window.setTimeout(() => {
    if (state.shuttingDown) repowerBtn.focus({ preventScroll: true });
  }, 60);
  return true;
}

// 点击 / 键盘加速开机
bootScreen.addEventListener('click', () => {
  if (bootController && !state.booted) bootController.accelerate();
});

document.addEventListener('keydown', (event) => {
  if (bootScreen.hidden || state.booted) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (bootController) bootController.accelerate();
  }
});

// 重新通电
repowerBtn.addEventListener('click', () => {
  if (!state.shuttingDown) return;
  unlockAudio();
  playSound('click');
  sessionClear();
  state.shuttingDown = false;
  emit('shutdownchange', { shuttingDown: false });
  shutdownScreen.hidden = true;
  runBootFlow({ route: parseRoute() });
});

// ---------- Hash 路由（#/post/<slug>、#/blog）与浏览器前进 / 后退 ----------

function handleHashChange() {
  if (!state.booted || state.shuttingDown) return;
  const route = parseRoute();
  if (route && route.name === 'post') {
    wm.openApp('blog', { slug: route.slug });
    return;
  }
  if (route && route.name === 'blog') {
    wm.openApp('blog', { view: 'list', fromRoute: true });
    return;
  }
  // 空 hash / 未知 hash：浏览器后退离开文章或博客时的兜底
  if (wm.isAppOpen('blog')) {
    wm.openApp('blog', { view: 'list', fromRoute: true });
  } else {
    document.title = DEFAULT_TITLE;
  }
}

window.addEventListener('hashchange', handleHashChange);

// ---------- 首次进入判定 ----------

const initialRoute = parseRoute();

if (initialRoute) {
  // 文章直达链接（#/post/<slug>）或 #/blog：跳过开机动画，直接进入桌面并打开博客
  bootScreen.hidden = true;
  sessionSet();
  enterDesktop({ route: initialRoute });
} else if (sessionGet() === '1') {
  // 同一标签页刷新：跳过开机画面，直接渲染干净桌面（仅保留欢迎气泡）
  bootScreen.hidden = true;
  enterDesktop();
} else {
  // 新开窗口 / 新标签页首次访问：播放开机动画 → 干净桌面 + 欢迎气泡
  runBootFlow();
}
