// ============================================================
// BackToTheFuture OS 2026 — scripts/os/desktop.js
// 桌面图标渲染、选中态、移动端网格单击打开、桌面右键菜单
// 依赖：state.js（通过注入的 openApp 等回调与系统交互）
// ============================================================

const MOBILE_MAX_WIDTH = 768;

function isMobileViewport() {
  return window.innerWidth <= MOBILE_MAX_WIDTH;
}

export function createDesktop({ registry = [], openApp, playSound = () => {}, showToast = () => {}, onRefresh } = {}) {
  const desktopEl = document.getElementById('desktop');
  const iconsEl = document.getElementById('desktop-icons');
  if (!desktopEl || !iconsEl) throw new Error('[desktop] 找不到桌面容器');

  const desktopApps = registry.filter((app) => app.desktop);
  let selectedId = null;
  let contextMenuEl = null;

  // ---------- 选中态 ----------

  function clearSelection() {
    selectedId = null;
    iconsEl.querySelectorAll('.desktop-icon.is-selected').forEach((el) => el.classList.remove('is-selected'));
  }

  function select(appId) {
    selectedId = appId;
    iconsEl.querySelectorAll('.desktop-icon').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.appId === appId);
    });
  }

  // ---------- 图标渲染 ----------

  function renderIcons({ animate = false } = {}) {
    iconsEl.innerHTML = '';
    for (const app of desktopApps) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-icon';
      btn.dataset.appId = app.id;
      btn.title = app.title;

      const img = document.createElement('img');
      img.src = app.icon;
      img.alt = '';
      img.draggable = false;

      const label = document.createElement('span');
      label.className = 'desktop-icon-label';
      label.textContent = app.shortTitle || app.title;

      btn.append(img, label);

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        closeContextMenu();
        if (isMobileViewport()) {
          openApp(app.id);
          return;
        }
        select(app.id);
      });

      btn.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        closeContextMenu();
        if (isMobileViewport()) return;
        openApp(app.id);
        btn.classList.remove('is-bouncing');
        // 触发重排以重播动画
        void btn.offsetWidth;
        btn.classList.add('is-bouncing');
        window.setTimeout(() => btn.classList.remove('is-bouncing'), 450);
      });

      btn.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          openApp(app.id);
        }
      });

      iconsEl.appendChild(btn);
    }

    if (animate) {
      iconsEl.querySelectorAll('.desktop-icon').forEach((el, index) => {
        window.setTimeout(() => {
          el.classList.add('is-bouncing');
          window.setTimeout(() => el.classList.remove('is-bouncing'), 450);
        }, index * 45);
      });
    }

    if (selectedId && desktopApps.some((app) => app.id === selectedId)) {
      select(selectedId);
    } else {
      selectedId = null;
    }
  }

  // ---------- 右键菜单 ----------

  function closeContextMenu() {
    if (!contextMenuEl) return;
    contextMenuEl.remove();
    contextMenuEl = null;
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    document.removeEventListener('keydown', onMenuKeydown, true);
    window.removeEventListener('blur', closeContextMenu);
    window.removeEventListener('resize', closeContextMenu);
  }

  function onDocPointerDown(event) {
    if (contextMenuEl && !contextMenuEl.contains(event.target)) {
      closeContextMenu();
    }
  }

  function onMenuKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeContextMenu();
    }
  }

  function makeMenuItem({ label, glyph, icon, action, danger = false }) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'context-item';
    item.setAttribute('role', 'menuitem');
    if (icon) {
      const img = document.createElement('img');
      img.src = icon;
      img.alt = '';
      img.draggable = false;
      item.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.className = 'context-item-glyph';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = glyph || '';
      item.appendChild(span);
    }
    const text = document.createElement('span');
    text.textContent = label;
    item.appendChild(text);
    item.addEventListener('click', () => {
      closeContextMenu();
      action();
    });
    return item;
  }

  function openContextMenu(x, y) {
    closeContextMenu();
    clearSelection();

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', '桌面菜单');

    menu.append(
      makeMenuItem({
        label: '刷新',
        glyph: '↻',
        action: () => {
          playSound('click');
          renderIcons();
          if (typeof onRefresh === 'function') onRefresh();
          showToast('桌面已刷新 · 未来信号稳定');
        },
      }),
      makeMenuItem({
        label: '排列图标',
        glyph: '▦',
        action: () => {
          playSound('click');
          clearSelection();
          renderIcons({ animate: true });
          showToast('图标已按未来程序顺序对齐网格');
        },
      }),
    );

    const sep = document.createElement('div');
    sep.className = 'context-sep';
    sep.setAttribute('role', 'separator');
    menu.appendChild(sep);

    menu.append(
      makeMenuItem({
        label: '显示属性',
        icon: 'assets/icons/display.svg',
        action: () => {
          playSound('click');
          openApp('display');
        },
      }),
      makeMenuItem({
        label: '关于本机',
        icon: 'assets/icons/about.svg',
        action: () => {
          playSound('click');
          openApp('about');
        },
      }),
    );

    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    document.body.appendChild(menu);
    contextMenuEl = menu;

    // 视口边界收敛
    const rect = menu.getBoundingClientRect();
    const left = Math.max(4, Math.min(x, window.innerWidth - rect.width - 6));
    const top = Math.max(4, Math.min(y, window.innerHeight - rect.height - 6));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    // 延后注册外部点击监听，避免当前事件立即关闭菜单
    window.setTimeout(() => {
      if (!contextMenuEl) return;
      document.addEventListener('pointerdown', onDocPointerDown, true);
      document.addEventListener('keydown', onMenuKeydown, true);
      window.addEventListener('blur', closeContextMenu);
      window.addEventListener('resize', closeContextMenu);
    }, 0);
  }

  desktopEl.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.window-frame, .window, .win-resize, .taskbar, .startmenu, .tray-bubble, .dialog-backdrop, .context-menu')) return;
    event.preventDefault();
    openContextMenu(event.clientX, event.clientY);
  });

  // 点击桌面空白处取消选中 + 关闭右键菜单
  desktopEl.addEventListener('pointerdown', (event) => {
    if (event.button === 2) return;
    if (!event.target.closest('.desktop-icon, .window-frame, .window, .win-resize, .taskbar, .startmenu, .tray-bubble, .context-menu')) {
      clearSelection();
    }
  });

  // 视口在桌面/移动端断点间切换时重绘图标（保持行为一致）
  window.addEventListener('resize', () => {
    if (isMobileViewport()) clearSelection();
  });

  renderIcons();

  return {
    renderIcons,
    clearSelection,
    closeContextMenu,
    getSelectedId: () => selectedId,
  };
}
