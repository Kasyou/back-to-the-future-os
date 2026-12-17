// ============================================================
// BackToTheFuture OS 2026 — scripts/os/state.js
// 全局状态树、事件订阅、主题/静音/窗口/appStates 内存持久化
// 依赖：无（最底层模块）
// ============================================================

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

// ---------- 轻量事件总线（模块间解耦，避免循环依赖） ----------

const listeners = new Map();

export function on(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  return () => {
    listeners.get(event)?.delete(handler);
  };
}

export function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  for (const handler of [...set]) {
    try {
      handler(payload);
    } catch (err) {
      console.error(`[state] 事件 "${event}" 的监听器出错：`, err);
    }
  }
}

// ---------- 应用状态（内存持久化） ----------

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

/**
 * 读取应用内存态。不存在时写入 fallback（可以是对象或工厂函数）并返回。
 */
export function getAppState(appId, fallback) {
  if (!state.appStates.has(appId)) {
    const initial = typeof fallback === 'function' ? fallback() : fallback;
    state.appStates.set(appId, initial === undefined ? {} : initial);
  }
  return state.appStates.get(appId);
}

/**
 * 更新应用内存态：
 *  - 传入纯对象且当前状态也是纯对象 → 浅合并（自动合并）
 *  - 其他情况（原始值、数组、当前不是对象）→ 直接覆盖
 */
export function setAppState(appId, patchOrNext) {
  const prev = state.appStates.get(appId);
  let next;
  if (isPlainObject(patchOrNext) && isPlainObject(prev)) {
    next = { ...prev, ...patchOrNext };
  } else {
    next = patchOrNext;
  }
  state.appStates.set(appId, next);
  emit('appstate', { appId, state: next });
  return next;
}

/** 仅清空运行态窗口表（重新通电时使用，appStates 仍保留在内存中） */
export function resetWindowRuntime() {
  state.windows.clear();
  state.activeAppId = null;
  state.zIndexCounter = 100;
  state.shuttingDown = false;
}
