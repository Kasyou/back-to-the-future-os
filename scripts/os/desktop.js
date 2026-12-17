// ============================================================
// BackToTheFuture OS 2026 — scripts/os/desktop.js
// 桌面图标渲染、选中态（含橡皮筋蓝框多选）、桌面端自由拖拽与坐标记忆、
// 个人作品站 .lnk 快捷方式、移动端网格单击打开、桌面右键菜单
// 依赖：state.js（通过注入的 openApp 等回调与系统交互）、data/profile.js
// ============================================================

import profile from '../../data/profile.js';

const MOBILE_MAX_WIDTH = 768;
const DRAG_THRESHOLD = 6;
const RUBBER_THRESHOLD = 3;
const PAD_X = 10;
const PAD_Y = 12;
const GRID_W = 96;
const GRID_H = 98;
const ICON_W = 88;
const ICON_H = 92;
const POSITIONS_STORAGE_KEY = 'btf_desktop_icon_positions';

function isMobileViewport() {
  return window.innerWidth <= MOBILE_MAX_WIDTH;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function cellKey(col, row) {
  return `${col},${row}`;
}

function safeHttpUrl(value) {
  const raw = String(value || '').trim();
  return /^https?:\/\//i.test(raw) ? raw : '';
}

export function createDesktop({
  registry = [],
  openApp,
  playSound = () => {},
  showToast = () => {},
  onRefresh,
  getWidgetsVisible,
  toggleWidgets,
} = {}) {
  const desktopEl = document.getElementById('desktop');
  const iconsEl = document.getElementById('desktop-icons');
  if (!desktopEl || !iconsEl) throw new Error('[desktop] 找不到桌面容器');

  // 桌面 8 项固定顺序：常用 7 个应用 + 个人作品站 .lnk（portfolio）+ 回收站
  // 其余 5 个经典程序（butler / lunar-travel / skycar / futurenet / minesweeper）
  // 收纳进「2003 未来展厅」文件夹（showcase-folder），桌面不再直接铺满。
  const DESKTOP_ORDER = [
    'blog',
    'timecheck',
    'showcase-folder',
    'player',
    'holo-messenger',
    'guestbook',
    'portfolio',
    'recycle',
  ];

  const desktopAppMap = new Map(
    registry.filter((app) => app.desktop).map((app) => [app.id, app]),
  );
  const desktopItems = [];
  const portfolioUrl = safeHttpUrl(profile.portfolioUrl);
  const portfolioTitle = String(profile.portfolioTitle || '我的作品站').trim() || '我的作品站';

  for (const id of DESKTOP_ORDER) {
    if (id === 'portfolio') {
      if (portfolioUrl) {
        desktopItems.push({
          id: 'portfolio',
          appId: null,
          title: portfolioTitle,
          shortTitle: portfolioTitle,
          icon: 'assets/icons/portfolio.svg',
          externalUrl: portfolioUrl,
          shortcut: true,
        });
      }
      continue;
    }
    const app = desktopAppMap.get(id);
    if (!app) continue;
    desktopItems.push({
      id: app.id,
      appId: app.id,
      title: app.title,
      shortTitle: app.shortTitle || app.title,
      icon: app.icon,
      externalUrl: '',
      shortcut: false,
    });
    desktopAppMap.delete(id);
  }
  // 兜底：未来新增的 desktop: true 应用自动追加在末尾
  for (const app of desktopAppMap.values()) {
    desktopItems.push({
      id: app.id,
      appId: app.id,
      title: app.title,
      shortTitle: app.shortTitle || app.title,
      icon: app.icon,
      externalUrl: '',
      shortcut: false,
    });
  }

  let selectedIds = new Set();
  let contextMenuEl = null;
  let suppressClick = false;
  let positions = {};
  let dragInProgress = false;
  let marqueeEl = null;
  let lastPortfolioLaunch = 0;
  let refreshFlashTimer = 0;

  // ---------- 刷新微动效：120ms 经典轻微闪屏重绘 ----------

  function flashRefreshAnimation() {
    iconsEl.classList.remove('is-refreshing');
    void iconsEl.offsetWidth;
    iconsEl.classList.add('is-refreshing');
    if (refreshFlashTimer) window.clearTimeout(refreshFlashTimer);
    refreshFlashTimer = window.setTimeout(() => {
      refreshFlashTimer = 0;
      iconsEl.classList.remove('is-refreshing');
    }, 140);
  }

  // ---------- 选中态（支持多选） ----------

  function applySelectionClasses() {
    iconsEl.querySelectorAll('.desktop-icon').forEach((el) => {
      el.classList.toggle('is-selected', selectedIds.has(el.dataset.appId));
    });
  }

  function clearSelection() {
    selectedIds = new Set();
    applySelectionClasses();
  }

  function selectOnly(appId) {
    selectedIds = new Set([appId]);
    applySelectionClasses();
  }

  // ---------- 坐标记忆（localStorage） ----------

  function loadPositions() {
    const map = {};
    try {
      const raw = localStorage.getItem(POSITIONS_STORAGE_KEY);
      if (!raw) return map;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return map;
      const validIds = new Set(desktopItems.map((item) => item.id));
      for (const [id, pos] of Object.entries(data)) {
        if (!validIds.has(id) || !pos || typeof pos !== 'object') continue;
        const col = Number(pos.col);
        const row = Number(pos.row);
        if (Number.isFinite(col) && Number.isFinite(row)) {
          map[id] = { col: Math.round(col), row: Math.round(row) };
        }
      }
    } catch {
      return {};
    }
    return map;
  }

  function savePositions() {
    try {
      if (Object.keys(positions).length > 0) {
        localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(positions));
      } else {
        localStorage.removeItem(POSITIONS_STORAGE_KEY);
      }
    } catch { /* 隐私模式等场景忽略 */ }
  }

  function clearStoredPositions() {
    positions = {};
    try {
      localStorage.removeItem(POSITIONS_STORAGE_KEY);
    } catch { /* 忽略 */ }
  }

  // ---------- 网格与工作区（任务栏上方） ----------

  function workSize() {
    const w = Math.round(desktopEl.clientWidth || window.innerWidth || 1);
    const taskbar = document.getElementById('taskbar');
    const taskH = taskbar && taskbar.offsetHeight ? taskbar.offsetHeight : 42;
    const h = Math.round((desktopEl.clientHeight || window.innerHeight || 1) - taskH);
    return { w: Math.max(1, w), h: Math.max(1, h) };
  }

  function maxCell() {
    const { w, h } = workSize();
    return {
      maxCol: Math.max(0, Math.floor((w - PAD_X - ICON_W) / GRID_W)),
      maxRow: Math.max(0, Math.floor((h - PAD_Y - ICON_H) / GRID_H)),
    };
  }

  function cellToPx(cell) {
    return {
      left: PAD_X + cell.col * GRID_W,
      top: PAD_Y + cell.row * GRID_H,
    };
  }

  function defaultCell(index) {
    const { maxRow } = maxCell();
    const rows = maxRow + 1;
    return { col: Math.floor(index / rows), row: index % rows };
  }

  function findFreeCell(startCol, startRow, occupied, maxCol, maxRow) {
    if (!occupied.has(cellKey(startCol, startRow))) return { col: startCol, row: startRow };
    const maxRadius = Math.max(maxCol, maxRow);
    for (let radius = 1; radius <= maxRadius + 1; radius += 1) {
      let best = null;
      let bestDist = Infinity;
      for (let dc = -radius; dc <= radius; dc += 1) {
        for (let dr = -radius; dr <= radius; dr += 1) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== radius) continue;
          const col = startCol + dc;
          const row = startRow + dr;
          if (col < 0 || row < 0 || col > maxCol || row > maxRow) continue;
          if (occupied.has(cellKey(col, row))) continue;
          const dist = dc * dc + dr * dr;
          if (dist < bestDist || (dist === bestDist && best && (row < best.row || (row === best.row && col < best.col)))) {
            bestDist = dist;
            best = { col, row };
          }
        }
      }
      if (best) return best;
    }
    return { col: startCol, row: startRow };
  }

  /**
   * 计算每个图标的有效网格坐标：
   *  - 有自定义坐标的图标优先占位（越界收敛、碰撞时吸附到最近空位）
   *  - 其余图标沿用默认左侧纵列（按当前工作区高度自动换列），若与自定义坐标冲突同样让位到最近空位
   */
  function computeEffectiveCells(custom = {}) {
    const { maxCol, maxRow } = maxCell();
    const occupied = new Set();
    const result = new Map();

    const place = (item, desired) => {
      let cell = {
        col: clamp(Math.round(desired.col), 0, maxCol),
        row: clamp(Math.round(desired.row), 0, maxRow),
      };
      if (occupied.has(cellKey(cell.col, cell.row))) {
        cell = findFreeCell(cell.col, cell.row, occupied, maxCol, maxRow);
      }
      occupied.add(cellKey(cell.col, cell.row));
      result.set(item.id, cell);
    };

    for (const item of desktopItems) {
      const pos = custom[item.id];
      if (pos && Number.isFinite(pos.col) && Number.isFinite(pos.row)) {
        place(item, pos);
      }
    }
    desktopItems.forEach((item, index) => {
      if (result.has(item.id)) return;
      place(item, defaultCell(index));
    });
    return result;
  }

  /** 把当前网格布局换算成网格坐标快照（首次拖拽进入自由定位时使用） */
  function snapshotCurrentCells() {
    const containerRect = iconsEl.getBoundingClientRect();
    const { maxCol, maxRow } = maxCell();
    const map = new Map();
    iconsEl.querySelectorAll('.desktop-icon').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const left = rect.left - containerRect.left;
      const top = rect.top - containerRect.top;
      const col = clamp(Math.round((left - PAD_X) / GRID_W), 0, maxCol);
      const row = clamp(Math.round((top - PAD_Y) / GRID_H), 0, maxRow);
      map.set(el.dataset.appId, { col, row });
    });
    return map;
  }

  function enterFreeLayoutFromGrid() {
    const cells = snapshotCurrentCells();
    iconsEl.classList.add('is-free');
    for (const el of iconsEl.querySelectorAll('.desktop-icon')) {
      const cell = cells.get(el.dataset.appId);
      if (!cell) continue;
      const px = cellToPx(cell);
      el.style.left = `${px.left}px`;
      el.style.top = `${px.top}px`;
    }
    return cells;
  }

  function applyLayout() {
    const iconEls = [...iconsEl.querySelectorAll('.desktop-icon')];
    if (isMobileViewport()) {
      iconsEl.classList.remove('is-free');
      for (const el of iconEls) {
        el.style.left = '';
        el.style.top = '';
        el.classList.remove('is-dragging');
      }
      return;
    }
    const useFree = Object.keys(positions).length > 0 || iconsEl.classList.contains('is-free');
    if (!useFree) {
      iconsEl.classList.remove('is-free');
      for (const el of iconEls) {
        el.style.left = '';
        el.style.top = '';
      }
      return;
    }
    iconsEl.classList.add('is-free');
    const cells = computeEffectiveCells(positions);
    for (const el of iconEls) {
      const cell = cells.get(el.dataset.appId);
      if (!cell) continue;
      const px = cellToPx(cell);
      el.style.left = `${px.left}px`;
      el.style.top = `${px.top}px`;
    }
  }

  // ---------- 图标打开 / 选中动画 ----------

  function bounce(btn) {
    btn.classList.remove('is-bouncing');
    void btn.offsetWidth;
    btn.classList.add('is-bouncing');
    window.setTimeout(() => btn.classList.remove('is-bouncing'), 450);
  }

  function launchItem(item, btn) {
    if (item.appId) {
      openApp(item.appId);
      return;
    }
    if (item.externalUrl) {
      const now = performance.now();
      if (now - lastPortfolioLaunch < 350) return;
      lastPortfolioLaunch = now;
      playSound('click');
      window.open(item.externalUrl, '_blank', 'noopener,noreferrer');
      if (btn) bounce(btn);
    }
  }

  // ---------- 图标自由拖拽（移动超过 6px 才算拖拽） ----------

  function beginIconPointer(event, item, btn) {
    if (event.button !== undefined && event.button !== 0) return;
    if (isMobileViewport()) return;

    suppressClick = false;
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    let dragging = false;
    let cellsMap = null;
    let startLeft = 0;
    let startTop = 0;
    let lastLeft = 0;
    let lastTop = 0;

    function onMove(e) {
      if (e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging) {
        if (Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
        dragging = true;
        dragInProgress = true;
        suppressClick = true;
        closeContextMenu();
        selectOnly(item.id);
        if (!iconsEl.classList.contains('is-free')) {
          cellsMap = enterFreeLayoutFromGrid();
        } else {
          cellsMap = computeEffectiveCells(positions);
        }
        const cell = cellsMap.get(item.id) || { col: 0, row: 0 };
        const px = cellToPx(cell);
        startLeft = px.left;
        startTop = px.top;
        try {
          btn.setPointerCapture(pointerId);
        } catch { /* 忽略不支持的指针 */ }
        btn.classList.add('is-dragging');
        document.body.classList.add('is-icon-dragging');
      }
      const { w, h } = workSize();
      const left = clamp(startLeft + dx, 0, Math.max(0, w - ICON_W));
      const top = clamp(startTop + dy, 0, Math.max(0, h - ICON_H));
      lastLeft = left;
      lastTop = top;
      btn.style.left = `${Math.round(left)}px`;
      btn.style.top = `${Math.round(top)}px`;
      if (e.cancelable) e.preventDefault();
    }

    function onEnd(e) {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      if (!dragging) return;
      dragging = false;
      dragInProgress = false;
      try {
        btn.releasePointerCapture(pointerId);
      } catch { /* 忽略 */ }
      btn.classList.remove('is-dragging');
      document.body.classList.remove('is-icon-dragging');

      const { maxCol, maxRow } = maxCell();
      const rawCol = clamp(Math.round((lastLeft - PAD_X) / GRID_W), 0, maxCol);
      const rawRow = clamp(Math.round((lastTop - PAD_Y) / GRID_H), 0, maxRow);
      const occupied = new Set();
      if (cellsMap) {
        for (const [id, cell] of cellsMap) {
          if (id !== item.id) occupied.add(cellKey(cell.col, cell.row));
        }
      }
      let finalCell = { col: rawCol, row: rawRow };
      if (occupied.has(cellKey(rawCol, rawRow))) {
        finalCell = findFreeCell(rawCol, rawRow, occupied, maxCol, maxRow);
      }
      positions[item.id] = { col: finalCell.col, row: finalCell.row };
      savePositions();
      iconsEl.classList.add('is-free');
      applyLayout();
      selectOnly(item.id);
      playSound('click');
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  // ---------- 橡皮筋蓝框多选（仅桌面端） ----------

  function isEmptyDesktopTarget(target) {
    if (!(target instanceof Element)) return false;
    return !target.closest(
      '.desktop-icon, .window-frame, .window, .win-resize, .taskbar, .startmenu, .tray-bubble, .context-menu, .desktop-widgets, .net-holo, .dialog-backdrop, .bsod-screen',
    );
  }

  function startRubberBand(event) {
    const pointerId = event.pointerId;
    const startX = event.clientX;
    const startY = event.clientY;
    let active = false;
    let lastX = startX;
    let lastY = startY;
    let marquee = null;

    function clampPoint(x, y) {
      const { w, h } = workSize();
      return { x: clamp(x, 0, w), y: clamp(y, 0, h) };
    }

    function updateMarquee() {
      if (!marquee) return;
      const a = clampPoint(startX, startY);
      const b = clampPoint(lastX, lastY);
      const left = Math.min(a.x, b.x);
      const top = Math.min(a.y, b.y);
      const width = Math.abs(b.x - a.x);
      const height = Math.abs(b.y - a.y);
      const right = left + width;
      const bottom = top + height;
      marquee.style.left = `${left}px`;
      marquee.style.top = `${top}px`;
      marquee.style.width = `${width}px`;
      marquee.style.height = `${height}px`;

      const hits = new Set();
      iconsEl.querySelectorAll('.desktop-icon').forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top) {
          hits.add(el.dataset.appId);
        }
      });
      selectedIds = hits;
      applySelectionClasses();
    }

    function onMove(e) {
      if (e.pointerId !== pointerId) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!active) {
        if (Math.hypot(lastX - startX, lastY - startY) <= RUBBER_THRESHOLD) return;
        active = true;
        marquee = document.createElement('div');
        marquee.className = 'desktop-marquee';
        marquee.setAttribute('aria-hidden', 'true');
        desktopEl.appendChild(marquee);
        marqueeEl = marquee;
        document.body.classList.add('is-rubber-banding');
      }
      if (e.cancelable) e.preventDefault();
      updateMarquee();
    }

    function onUp(e) {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (active) {
        lastX = e.clientX;
        lastY = e.clientY;
        updateMarquee();
      } else {
        selectedIds = new Set();
        applySelectionClasses();
      }
      document.body.classList.remove('is-rubber-banding');
      if (marquee) {
        marquee.remove();
        marquee = null;
        marqueeEl = null;
      }
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  // ---------- 图标渲染 ----------

  function renderIcons({ animate = false } = {}) {
    positions = loadPositions();
    iconsEl.innerHTML = '';
    for (const item of desktopItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desktop-icon';
      btn.dataset.appId = item.id;
      btn.title = item.shortcut ? `${item.title}（快捷方式）` : item.title;
      if (item.shortcut) {
        btn.dataset.shortcut = 'true';
        btn.classList.add('desktop-icon--shortcut');
      }

      const img = document.createElement('img');
      img.src = item.icon;
      img.alt = '';
      img.draggable = false;

      const label = document.createElement('span');
      label.className = 'desktop-icon-label';
      label.textContent = item.shortTitle;

      btn.append(img, label);

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        if (suppressClick) {
          suppressClick = false;
          event.preventDefault();
          return;
        }
        closeContextMenu();
        if (isMobileViewport()) {
          launchItem(item, btn);
          return;
        }
        selectOnly(item.id);
      });

      btn.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        if (suppressClick) {
          suppressClick = false;
          event.preventDefault();
          return;
        }
        closeContextMenu();
        if (isMobileViewport()) return;
        launchItem(item, btn);
        if (item.appId) bounce(btn);
      });

      btn.addEventListener('pointerdown', (event) => beginIconPointer(event, item, btn));

      btn.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          launchItem(item, btn);
          if (item.appId) bounce(btn);
        }
      });

      iconsEl.appendChild(btn);
    }

    applyLayout();

    if (selectedIds.size) {
      const valid = new Set(desktopItems.map((item) => item.id));
      selectedIds = new Set([...selectedIds].filter((id) => valid.has(id)));
    }
    applySelectionClasses();

    if (animate) {
      iconsEl.querySelectorAll('.desktop-icon').forEach((el, index) => {
        window.setTimeout(() => {
          el.classList.add('is-bouncing');
          window.setTimeout(() => el.classList.remove('is-bouncing'), 450);
        }, index * 45);
      });
    }
  }

  // ---------- 排列图标（清除自定义位置，归位左侧默认纵列） ----------

  function arrangeIcons() {
    clearStoredPositions();
    iconsEl.classList.remove('is-free');
    clearSelection();
    renderIcons({ animate: true });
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

    const widgetsVisible = typeof getWidgetsVisible === 'function' ? Boolean(getWidgetsVisible()) : true;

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
          flashRefreshAnimation();
          if (typeof onRefresh === 'function') onRefresh();
          showToast('桌面已刷新 · 未来信号稳定');
        },
      }),
      makeMenuItem({
        label: '排列图标',
        glyph: '▦',
        action: () => {
          playSound('click');
          arrangeIcons();
          showToast('图标已归位到左侧默认纵列，自定义位置已清除');
        },
      }),
      makeMenuItem({
        label: widgetsVisible ? '隐藏未来挂件' : '显示未来挂件',
        glyph: '◈',
        action: () => {
          playSound('click');
          const nextVisible = typeof toggleWidgets === 'function' ? toggleWidgets() : !widgetsVisible;
          showToast(nextVisible ? '未来挂件已显示' : '未来挂件已隐藏');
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
    if (event.target.closest('.window-frame, .window, .win-resize, .taskbar, .startmenu, .tray-bubble, .dialog-backdrop, .context-menu, .desktop-widgets, .net-holo, .bsod-screen')) return;
    event.preventDefault();
    openContextMenu(event.clientX, event.clientY);
  });

  // 桌面空白处：取消选中 + 关闭右键菜单 + 桌面端启动橡皮筋蓝框
  desktopEl.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    if (!isEmptyDesktopTarget(event.target)) return;
    closeContextMenu();
    clearSelection();
    if (isMobileViewport()) return;
    startRubberBand(event);
  });

  // 阻止浏览器原生拖拽图标（图片已 draggable=false，这里兜底）
  iconsEl.addEventListener('dragstart', (event) => event.preventDefault());

  // 视口在桌面 / 移动端断点间切换时重算布局（保持移动端网格单击打开）
  window.addEventListener('resize', () => {
    if (isMobileViewport()) {
      clearSelection();
      applyLayout();
    } else if (!dragInProgress) {
      applyLayout();
    }
    if (marqueeEl) {
      marqueeEl.remove();
      marqueeEl = null;
      document.body.classList.remove('is-rubber-banding');
    }
  });

  renderIcons();

  return {
    renderIcons,
    arrangeIcons,
    clearSelection,
    closeContextMenu,
    applyLayout,
    getSelectedId: () => (selectedIds.size ? [...selectedIds][0] : null),
    getSelectedIds: () => [...selectedIds],
  };
}
