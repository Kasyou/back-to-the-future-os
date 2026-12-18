// ============================================================
// BackToTheFuture OS 2026 — scripts/os/wm.js
// 窗口管理器：单例、聚焦、标题栏拖拽、8 向缩放、最小化/最大化/关闭、
// 关闭保留内存态 appStates、≤768px 移动端全屏
// 依赖：state.js（不直接依赖任何应用模块，registry 由外部注入）
// ============================================================

import { state, emit, getAppState, setAppState } from './state.js';

const MOBILE_MAX_WIDTH = 768;
const RESIZE_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function isMobileViewport() {
  return window.innerWidth <= MOBILE_MAX_WIDTH;
}

export function createWindowManager(deps) {
  const {
    registry = [],
    playSound = () => {},
    showDialog,
    showToast,
    setTheme,
    setMuted,
    shutdown,
    showBsod,
    startScreensaver,
    getScreensaverSettings,
    setScreensaverSettings,
    createScreensaverPreview,
    getAgentBridge,
  } = deps || {};

  const layer = document.getElementById('desktop-windows');
  if (!layer) throw new Error('[wm] 找不到 #desktop-windows 容器');

  const appMap = new Map(registry.map((app) => [app.id, app]));

  // ---------- 上下文 ----------

  function createAppContext(appId, params) {
    return {
      appId,
      params,
      getState: (fallback) => getAppState(appId, fallback),
      setState: (patchOrNext) => setAppState(appId, patchOrNext),
      openApp: (id, nextParams) => openApp(id, nextParams),
      closeSelf: () => closeApp(appId),
      setTheme: (themeId) => setTheme(themeId),
      getTheme: () => state.theme,
      setMuted: (bool) => setMuted(bool),
      isMuted: () => state.muted,
      shutdown: () => shutdown(),
      playSound: (type) => playSound(type),
      showDialog: (options) => showDialog(options),
      showToast: (text, duration) => showToast(text, duration),
      triggerBsod: () => (typeof showBsod === 'function' ? showBsod() : false),
      startScreensaver: (id, options) => (typeof startScreensaver === 'function' ? startScreensaver(id, options) : false),
      getScreensaverSettings: () => (typeof getScreensaverSettings === 'function' ? getScreensaverSettings() : { id: 'bubbles', wait: 3 }),
      setScreensaverSettings: (patch) => (typeof setScreensaverSettings === 'function' ? setScreensaverSettings(patch) : null),
      createScreensaverPreview: (canvas, id) => (typeof createScreensaverPreview === 'function' ? createScreensaverPreview(canvas, id) : null),
      agentBridge: typeof getAgentBridge === 'function' ? getAgentBridge() : null,
    };
  }

  // ---------- 几何工具 ----------

  function workArea() {
    const width = layer.clientWidth || window.innerWidth;
    const height = layer.clientHeight || Math.max(200, window.innerHeight - 42);
    return { width, height };
  }

  function applyBounds(rec) {
    const { left, top, width, height } = rec.bounds;
    // 外框 .window-frame 承载位置与尺寸；缩放热区挂在 frame 上，可向窗口外多探出 2px
    const target = rec.frame || rec.el;
    target.style.left = `${left}px`;
    target.style.top = `${top}px`;
    target.style.width = `${width}px`;
    target.style.height = `${height}px`;
  }

  // ---------- 拖拽 / 缩放期间禁止选中文字（整页级别） ----------

  function beginWindowInteraction(mode, dir) {
    document.body.classList.add('is-window-interacting');
    if (mode === 'resize' && dir) {
      document.body.dataset.resizeDir = dir;
    }
  }

  function endWindowInteraction() {
    document.body.classList.remove('is-window-interacting');
    delete document.body.dataset.resizeDir;
  }

  function clampBounds(bounds, minW, minH) {
    const work = workArea();
    const width = Math.max(Math.min(minW, work.width), Math.min(bounds.width, work.width));
    const height = Math.max(Math.min(minH, work.height), Math.min(bounds.height, work.height));
    const left = Math.min(Math.max(0, bounds.left), Math.max(0, work.width - width));
    const top = Math.min(Math.max(0, bounds.top), Math.max(0, work.height - height));
    return { left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
  }

  function minSizeOf(rec) {
    const app = appMap.get(rec.id);
    return {
      width: app?.minSize?.width ?? 320,
      height: app?.minSize?.height ?? 240,
    };
  }

  // ---------- 激活态 ----------

  function applyActiveClasses(activeId) {
    for (const [id, rec] of state.windows) {
      rec.el.classList.toggle('is-active', id === activeId);
    }
  }

  function topMostOpenId(excludeId = null) {
    let bestId = null;
    let bestZ = -Infinity;
    for (const [id, rec] of state.windows) {
      if (id === excludeId || rec.isMinimized) continue;
      const z = rec.zIndex ?? Number(rec.frame?.style.zIndex) ?? 0;
      if (z > bestZ) {
        bestZ = z;
        bestId = id;
      }
    }
    return bestId;
  }

  function clearMinimizeTimer(rec) {
    if (rec && rec.minimizeTimer) {
      window.clearTimeout(rec.minimizeTimer);
      rec.minimizeTimer = 0;
    }
  }

  /**
   * 最小化 → 还原（约 160ms transform + opacity 过渡）：
   * 取消待执行的隐藏定时器，先让窗口重新显示并处于「最小化视觉态」，
   * 再移除 .is-minimizing 触发回到原尺寸与不透明的平滑过渡。
   */
  function restoreMinimizedWindow(rec) {
    clearMinimizeTimer(rec);
    rec.isMinimized = false;
    rec.frame.classList.remove('is-minimized');
    rec.el.classList.remove('is-minimized');
    rec.frame.classList.add('is-minimizing');
    void rec.frame.offsetWidth;
    rec.frame.classList.remove('is-minimizing');
  }

  function focusApp(appId) {
    const rec = state.windows.get(appId);
    if (!rec) return false;
    if (rec.isMinimized) {
      restoreMinimizedWindow(rec);
    }
    state.zIndexCounter += 1;
    rec.zIndex = state.zIndexCounter;
    if (rec.frame) rec.frame.style.zIndex = String(state.zIndexCounter);
    state.activeAppId = appId;
    applyActiveClasses(appId);
    emit('windowschange');
    return true;
  }

  // ---------- 标题栏拖拽 ----------

  function attachTitlebarDrag(bar, rec) {
    bar.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      if (event.target.closest('.window-controls')) return;
      if (isMobileViewport()) return;
      event.preventDefault();
      if (state.activeAppId !== rec.id) focusApp(rec.id);

      // 最大化状态下：只有真正开始拖动（位移超过阈值）才自动还原并跟随鼠标，
      // 单纯单击 / 双击标题栏不会误还原。
      let wasMaximized = rec.isMaximized;
      let startX = event.clientX;
      let startY = event.clientY;
      let startLeft = rec.bounds.left;
      let startTop = rec.bounds.top;
      let moved = false;

      try {
        bar.setPointerCapture(event.pointerId);
      } catch { /* 忽略不支持的指针 */ }
      rec.el.classList.add('is-dragging');
      beginWindowInteraction('move');

      const restoreFromMaximized = (e) => {
        const work = workArea();
        const prev = rec.restoreBounds || {
          width: Math.round(work.width * 0.72),
          height: Math.round(work.height * 0.72),
        };
        const min = minSizeOf(rec);
        const width = Math.max(min.width, Math.min(prev.width, work.width));
        const height = Math.max(min.height, Math.min(prev.height, work.height));
        const ratio = Math.min(0.9, Math.max(0.1, e.clientX / Math.max(1, work.width)));
        rec.isMaximized = false;
        rec.el.classList.remove('is-maximized');
        rec.frame?.classList.remove('is-maximized');
        updateMaxButton(rec);
        const left = Math.round(e.clientX - width * ratio);
        const top = Math.max(0, Math.round(e.clientY - 16));
        rec.bounds = clampBounds({ left, top, width, height }, min.width, min.height);
        applyBounds(rec);
        startX = e.clientX;
        startY = e.clientY;
        startLeft = rec.bounds.left;
        startTop = rec.bounds.top;
        wasMaximized = false;
      };

      const onMove = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (wasMaximized) {
          if (Math.abs(dx) + Math.abs(dy) < 4) return;
          restoreFromMaximized(e);
          moved = true;
          return;
        }
        const work = workArea();
        const width = rec.bounds.width;
        let left = startLeft + dx;
        let top = startTop + dy;
        // 顶部不允许拖出视口；水平方向至少保留 40px 标题栏在视口内
        left = Math.min(Math.max(-(width - 40), left), work.width - 40);
        top = Math.min(Math.max(0, top), Math.max(0, work.height - 32));
        rec.bounds.left = Math.round(left);
        rec.bounds.top = Math.round(top);
        applyBounds(rec);
        moved = true;
      };

      const onUp = (e) => {
        bar.removeEventListener('pointermove', onMove);
        bar.removeEventListener('pointerup', onUp);
        bar.removeEventListener('pointercancel', onUp);
        rec.el.classList.remove('is-dragging');
        endWindowInteraction();
        try {
          bar.releasePointerCapture(e.pointerId);
        } catch { /* 忽略 */ }
        if (moved) emit('windowschange');
      };

      bar.addEventListener('pointermove', onMove);
      bar.addEventListener('pointerup', onUp);
      bar.addEventListener('pointercancel', onUp);
    });
  }

  // ---------- 8 向缩放 ----------

  function attachResizeHandle(handle, rec) {
    const dir = handle.dataset.dir;
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      if (isMobileViewport() || rec.isMaximized) return;
      event.preventDefault();
      event.stopPropagation();
      if (state.activeAppId !== rec.id) focusApp(rec.id);

      const startX = event.clientX;
      const startY = event.clientY;
      const start = { ...rec.bounds };
      const min = minSizeOf(rec);

      try {
        handle.setPointerCapture(event.pointerId);
      } catch { /* 忽略 */ }
      rec.el.classList.add('is-resizing');
      beginWindowInteraction('resize', dir);

      const onMove = (e) => {
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const work = workArea();
        let { left, top, width, height } = start;

        if (dir.includes('e')) {
          width = Math.min(work.width - start.left, Math.max(min.width, start.width + dx));
        }
        if (dir.includes('s')) {
          height = Math.min(work.height - start.top, Math.max(min.height, start.height + dy));
        }
        if (dir.includes('w')) {
          const right = start.left + start.width;
          const newLeft = Math.min(Math.max(0, start.left + dx), right - min.width);
          left = newLeft;
          width = right - newLeft;
        }
        if (dir.includes('n')) {
          const bottom = start.top + start.height;
          const newTop = Math.min(Math.max(0, start.top + dy), bottom - min.height);
          top = newTop;
          height = bottom - newTop;
        }

        // 边界兜底约束
        width = Math.max(min.width, Math.min(width, work.width - left));
        height = Math.max(min.height, Math.min(height, work.height - top));

        rec.bounds = {
          left: Math.round(left),
          top: Math.round(top),
          width: Math.round(width),
          height: Math.round(height),
        };
        applyBounds(rec);
      };

      const onUp = (e) => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        rec.el.classList.remove('is-resizing');
        endWindowInteraction();
        try {
          handle.releasePointerCapture(e.pointerId);
        } catch { /* 忽略 */ }
        emit('windowschange');
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  }

  // ---------- 窗口 DOM ----------

  function updateMaxButton(rec) {
    if (!rec.btnMax) return;
    const label = rec.isMaximized ? '还原' : '最大化';
    rec.btnMax.title = label;
    rec.btnMax.setAttribute('aria-label', label);
  }

  function makeControlButton(className, label) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `win-btn ${className}`;
    btn.title = label;
    btn.setAttribute('aria-label', label);
    return btn;
  }

  function buildWindowDom(app) {
    // 外框：定位 / 层级 / 缩放热区宿主，本身不拦截指针事件（pointer-events: none）
    const frame = document.createElement('div');
    frame.className = 'window-frame';
    frame.dataset.windowFrame = app.id;

    const el = document.createElement('section');
    el.className = 'window';
    el.dataset.appId = app.id;
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', app.title);

    const bar = document.createElement('header');
    bar.className = 'window-titlebar';

    const icon = document.createElement('img');
    icon.className = 'window-title-icon';
    icon.src = app.icon;
    icon.alt = '';
    icon.draggable = false;

    const title = document.createElement('span');
    title.className = 'window-title';
    title.textContent = app.title;

    const controls = document.createElement('div');
    controls.className = 'window-controls';
    const btnMin = makeControlButton('win-btn-min', '最小化');
    const btnMax = makeControlButton('win-btn-max', '最大化');
    const btnClose = makeControlButton('win-btn-close', '关闭');
    controls.append(btnMin, btnMax, btnClose);
    bar.append(icon, title, controls);

    const body = document.createElement('div');
    body.className = 'window-body';

    el.append(bar, body);

    // 8 向缩放热区挂在 frame 上（不在 .window 内部），因此可以向外探出 2px 而不被圆角裁剪
    for (const dir of RESIZE_DIRS) {
      const handle = document.createElement('div');
      handle.className = 'win-resize';
      handle.dataset.dir = dir;
      frame.appendChild(handle);
    }

    frame.appendChild(el);

    return { frame, el, bar, body, btnMin, btnMax, btnClose };
  }

  // ---------- 打开 / 关闭 / 最小化 / 最大化 ----------

  function openApp(appId, params) {
    const app = appMap.get(appId);
    if (!app) {
      console.warn(`[wm] 未知应用：${appId}`);
      return false;
    }

    // 单例：已存在窗口 → 还原（由 focusApp 统一处理 160ms 还原过渡）+ 聚焦（有 params 时通知应用）
    const existing = state.windows.get(appId);
    if (existing) {
      focusApp(appId);
      if (params !== undefined && typeof app.onParams === 'function') {
        try {
          app.onParams(existing.bodyEl, params, existing.ctx);
        } catch (err) {
          console.error(`[wm] 应用 ${appId} onParams 出错：`, err);
        }
      }
      return true;
    }

    const mobile = isMobileViewport();
    const work = workArea();
    const min = {
      width: app.minSize?.width ?? 320,
      height: app.minSize?.height ?? 240,
    };
    const defaultW = app.defaultSize?.width ?? 640;
    const defaultH = app.defaultSize?.height ?? 460;

    // 桌面端自适应默认尺寸：defaultRatio 以 defaultSize 为下限，
    // 按工作区宽高比例放大，并受 maxWidth / maxHeight 上限约束；小工具窗口不设 defaultRatio，保持原尺寸。
    const ratio = app.defaultRatio && typeof app.defaultRatio === 'object' ? app.defaultRatio : null;
    let targetW = defaultW;
    let targetH = defaultH;
    if (!mobile && ratio) {
      const widthRatio = Number(ratio.widthRatio);
      const heightRatio = Number(ratio.heightRatio);
      const maxWidth = Number(ratio.maxWidth);
      const maxHeight = Number(ratio.maxHeight);
      if (Number.isFinite(widthRatio) && widthRatio > 0) targetW = Math.max(defaultW, work.width * widthRatio);
      if (Number.isFinite(heightRatio) && heightRatio > 0) targetH = Math.max(defaultH, work.height * heightRatio);
      if (Number.isFinite(maxWidth) && maxWidth > 0) targetW = Math.min(targetW, maxWidth);
      if (Number.isFinite(maxHeight) && maxHeight > 0) targetH = Math.min(targetH, maxHeight);
    }

    let width = Math.max(Math.min(min.width, work.width), Math.min(targetW, work.width - (mobile ? 0 : 16)));
    let height = Math.max(Math.min(min.height, work.height), Math.min(targetH, work.height - (mobile ? 0 : 16)));
    width = Math.round(width);
    height = Math.round(height);
    let left = 0;
    let top = 0;

    if (mobile) {
      width = work.width;
      height = work.height;
    } else {
      const cascade = (state.windows.size % 7) * 28;
      if (ratio) {
        // 主内容窗口：落在左侧桌面图标与右侧未来挂件（246px + 边距）之间，
        // 可用区居中后略向右偏 20px 平衡右侧挂件留白，并避免侵入挂件区域。
        const leftZone = 110;
        const rightZone = work.width - 280;
        const usableW = rightZone - leftZone;
        let desiredLeft;
        if (usableW >= width) {
          desiredLeft = leftZone + (usableW - width) / 2 + 20 + cascade;
          desiredLeft = Math.min(desiredLeft, rightZone - width);
        } else {
          desiredLeft = (work.width - width) / 2 - 40 + cascade;
        }
        const desiredTop = (work.height - height) / 2 - 24 + cascade;
        left = Math.round(Math.max(8, Math.min(work.width - width - 8, desiredLeft)));
        top = Math.round(Math.max(8, Math.min(work.height - height - 8, desiredTop)));
      } else {
        left = Math.round(Math.max(8, Math.min(work.width - width - 8, (work.width - width) / 2 - 40 + cascade)));
        top = Math.round(Math.max(8, Math.min(work.height - height - 8, (work.height - height) / 2 - 34 + cascade)));
      }
    }

    const dom = buildWindowDom(app);
    state.zIndexCounter += 1;
    dom.frame.style.zIndex = String(state.zIndexCounter);

    const rec = {
      id: appId,
      frame: dom.frame,
      el: dom.el,
      bodyEl: dom.body,
      bar: dom.bar,
      btnMin: dom.btnMin,
      btnMax: dom.btnMax,
      btnClose: dom.btnClose,
      zIndex: state.zIndexCounter,
      isMinimized: false,
      isMaximized: false,
      bounds: { left, top, width, height },
      restoreBounds: null,
      minimizeTimer: 0,
      ctx: null,
    };
    rec.ctx = createAppContext(appId, params);
    state.windows.set(appId, rec);
    applyBounds(rec);
    layer.appendChild(dom.frame);

    // 交互事件
    dom.el.addEventListener('pointerdown', () => {
      if (state.activeAppId !== appId) focusApp(appId);
    }, true);

    dom.btnMin.addEventListener('pointerdown', (e) => e.stopPropagation());
    dom.btnMax.addEventListener('pointerdown', (e) => e.stopPropagation());
    dom.btnClose.addEventListener('pointerdown', (e) => e.stopPropagation());
    dom.btnMin.addEventListener('click', (e) => {
      e.stopPropagation();
      minimizeApp(appId);
    });
    dom.btnMax.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMaximize(appId);
    });
    dom.btnClose.addEventListener('click', (e) => {
      e.stopPropagation();
      closeApp(appId);
    });

    attachTitlebarDrag(dom.bar, rec);
    dom.bar.addEventListener('dblclick', (e) => {
      if (e.target.closest('.window-controls')) return;
      if (isMobileViewport()) return;
      toggleMaximize(appId);
    });
    dom.frame.querySelectorAll('.win-resize').forEach((handle) => attachResizeHandle(handle, rec));

    // 挂载应用
    try {
      app.mount(dom.body, rec.ctx);
    } catch (err) {
      console.error(`[wm] 应用 ${appId} 挂载失败：`, err);
      dom.frame.remove();
      state.windows.delete(appId);
      return false;
    }

    focusApp(appId);
    playSound('open');
    return true;
  }

  function closeApp(appId, { silent = false } = {}) {
    const rec = state.windows.get(appId);
    if (!rec) return false;
    clearMinimizeTimer(rec);
    const app = appMap.get(appId);
    try {
      app?.unmount?.(rec.bodyEl);
    } catch (err) {
      console.error(`[wm] 应用 ${appId} unmount 出错：`, err);
    }
    rec.frame.remove();
    state.windows.delete(appId);
    if (!silent) playSound('close');

    if (state.activeAppId === appId) {
      const nextId = topMostOpenId(appId);
      if (nextId) {
        focusApp(nextId);
      } else {
        state.activeAppId = null;
        applyActiveClasses(null);
        emit('windowschange');
      }
    } else {
      emit('windowschange');
    }
    return true;
  }

  function minimizeApp(appId) {
    const rec = state.windows.get(appId);
    if (!rec || rec.isMinimized) return false;
    rec.isMinimized = true;
    playSound('minimize');

    // 约 160ms 的缩小 + 淡出过渡：先加 .is-minimizing 播放过渡，
    // 结束后再加 .is-minimized 隐藏（DOM 与应用状态完整保留）。
    clearMinimizeTimer(rec);
    rec.frame.classList.remove('is-minimized');
    rec.el.classList.remove('is-minimized');
    rec.frame.classList.remove('is-minimizing');
    void rec.frame.offsetWidth;
    rec.frame.classList.add('is-minimizing');
    rec.minimizeTimer = window.setTimeout(() => {
      rec.minimizeTimer = 0;
      if (!rec.isMinimized) return;
      rec.frame.classList.add('is-minimized');
      rec.el.classList.add('is-minimized');
      rec.frame.classList.remove('is-minimizing');
    }, 170);

    if (state.activeAppId === appId) {
      const nextId = topMostOpenId(appId);
      if (nextId) {
        focusApp(nextId);
      } else {
        state.activeAppId = null;
        applyActiveClasses(null);
        emit('windowschange');
      }
    } else {
      emit('windowschange');
    }
    return true;
  }

  function toggleMaximize(appId) {
    const rec = state.windows.get(appId);
    if (!rec) return false;
    if (isMobileViewport()) return false;
    const min = minSizeOf(rec);
    if (!rec.isMaximized) {
      rec.restoreBounds = { ...rec.bounds };
      rec.isMaximized = true;
      rec.el.classList.add('is-maximized');
      rec.frame.classList.add('is-maximized');
    } else {
      rec.isMaximized = false;
      rec.el.classList.remove('is-maximized');
      rec.frame.classList.remove('is-maximized');
      if (rec.restoreBounds) {
        rec.bounds = clampBounds(rec.restoreBounds, min.width, min.height);
      }
      applyBounds(rec);
    }
    updateMaxButton(rec);
    focusApp(appId);
    return true;
  }

  function closeAll({ silent = true } = {}) {
    for (const id of [...state.windows.keys()]) {
      closeApp(id, { silent });
    }
    state.activeAppId = null;
    applyActiveClasses(null);
    emit('windowschange');
  }

  // ---------- 视口变化：把窗口拉回工作区 ----------

  window.addEventListener('resize', () => {
    if (isMobileViewport()) return;
    for (const rec of state.windows.values()) {
      if (rec.isMaximized) continue;
      const min = minSizeOf(rec);
      rec.bounds = clampBounds(rec.bounds, min.width, min.height);
      applyBounds(rec);
    }
  });

  // ---------- 对外接口 ----------

  return {
    openApp,
    closeApp,
    minimizeApp,
    toggleMaximize,
    focusApp,
    closeAll,
    getOpenAppIds: () => [...state.windows.keys()],
    isAppOpen: (appId) => state.windows.has(appId),
    getActiveAppId: () => state.activeAppId,
    getWindowRecord: (appId) => state.windows.get(appId) || null,
  };
}
