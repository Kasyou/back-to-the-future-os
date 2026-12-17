// ============================================================
// BackToTheFuture OS 2026 — scripts/main.js
// 入口：开机 / 刷新判定（sessionStorage: btf_booted）、OS 装配、
// 首屏焦点（TimeCheck + 黄色气泡）、关机 / 重新通电、window.BTF 暴露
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
import { showDialog, showToast } from './os/dialogs.js';
import { createWindowManager } from './os/wm.js';
import { createDesktop } from './os/desktop.js';
import { createStartMenu } from './os/startmenu.js';
import { registry, getApp } from './apps/registry.js';
import { createAgentBridge } from './agent/bridge.js';
import { createLocalButler } from './agent/local-butler.js';

const BOOT_SESSION_KEY = 'btf_booted';
const BOOT_DURATION = 1500;
const BOOT_ACCEL_DURATION = 280;
const SEGMENT_COUNT = 18;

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

// ---------- 开机进度条分段 ----------

const bootSegments = [];
bootProgress.replaceChildren();
for (let i = 0; i < SEGMENT_COUNT; i += 1) {
  const seg = document.createElement('span');
  seg.className = 'boot-seg';
  bootProgress.appendChild(seg);
  bootSegments.push(seg);
}

function renderBootProgress(progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  const litCount = Math.round(clamped * SEGMENT_COUNT);
  bootSegments.forEach((seg, index) => {
    seg.classList.toggle('is-on', index < litCount);
  });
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
  getAgentBridge: () => bridge,
});

createDesktop({
  registry,
  openApp: (appId, params) => wm.openApp(appId, params),
  playSound,
  showToast,
  onRefresh: () => themeManager.refresh(),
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
  bootScreen.classList.remove('is-leaving');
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

function enterDesktop() {
  showDesktop();
  state.booted = true;
  state.shuttingDown = false;
  emit('bootstate', { booted: true });
  themeManager.refresh();

  // 首屏焦点流程：约 200ms 自动打开 TimeCheck 2026；约 450ms 弹出托盘黄色气泡
  clearFocusTimers();
  focusTimers.push(window.setTimeout(() => {
    if (!state.booted || state.shuttingDown) return;
    wm.openApp('timecheck');
  }, 200));
  focusTimers.push(window.setTimeout(() => {
    if (!state.booted || state.shuttingDown) return;
    startMenu.showBubble({
      title: '检测到外部时间线已同步至 2026 年',
      text: '当年的 12 项未来预言已就绪，点击查看「TimeCheck 2026」现实对照。',
      duration: 8000,
      onClick: () => {
        wm.openApp('timecheck');
      },
    });
  }, 450));
}

function runBootFlow() {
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
    enterDesktop();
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
  runBootFlow();
});

// ---------- 首次进入判定 ----------

if (sessionGet() === '1') {
  // 同一标签页刷新：跳过开机画面，直接渲染桌面并进入首屏焦点流程
  bootScreen.hidden = true;
  enterDesktop();
} else {
  // 新开窗口 / 新标签页首次访问：播放开机动画
  runBootFlow();
}
