// ============================================================
// BackToTheFuture OS 2026 — scripts/os/startmenu.js
// 任务栏、开始按钮、双栏开始菜单、运行中窗口任务按钮、托盘
// （音量开关 / 量子网络 / 2026 时钟）与首屏黄色气泡
// 依赖：state.js
// ============================================================

import { state, on } from './state.js';

const BUBBLE_DEFAULT_DURATION = 8000;

export function createStartMenu({
  registry = [],
  openApp,
  minimizeApp,
  setMuted,
  isMuted,
  playSound = () => {},
  showToast = () => {},
  shutdown = () => {},
} = {}) {
  const taskbar = document.getElementById('taskbar');
  const desktopEl = document.getElementById('desktop');
  if (!taskbar || !desktopEl) throw new Error('[startmenu] 找不到任务栏或桌面容器');

  const appMap = new Map(registry.map((app) => [app.id, app]));

  // ---------- 任务栏骨架 ----------

  taskbar.innerHTML = '';

  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.id = 'start-btn';
  startBtn.className = 'start-btn';
  startBtn.setAttribute('aria-haspopup', 'true');
  startBtn.setAttribute('aria-expanded', 'false');
  startBtn.setAttribute('aria-controls', 'startmenu');
  const startIcon = document.createElement('img');
  startIcon.src = 'assets/icons/start.svg';
  startIcon.alt = '';
  startIcon.draggable = false;
  const startText = document.createElement('span');
  startText.textContent = '开始';
  startBtn.append(startIcon, startText);

  const tasksEl = document.createElement('div');
  tasksEl.className = 'taskbar-tasks';
  tasksEl.id = 'taskbar-tasks';

  const tray = document.createElement('div');
  tray.className = 'taskbar-tray';

  const volumeBtn = document.createElement('button');
  volumeBtn.type = 'button';
  volumeBtn.className = 'tray-btn';
  volumeBtn.id = 'tray-volume';
  const volumeImg = document.createElement('img');
  volumeImg.src = 'assets/icons/volume-on.svg';
  volumeImg.alt = '';
  volumeImg.draggable = false;
  volumeBtn.appendChild(volumeImg);

  const networkBtn = document.createElement('button');
  networkBtn.type = 'button';
  networkBtn.className = 'tray-btn';
  networkBtn.id = 'tray-network';
  networkBtn.title = '量子网络已连接';
  networkBtn.setAttribute('aria-label', '量子网络已连接');
  const networkImg = document.createElement('img');
  networkImg.src = 'assets/icons/network.svg';
  networkImg.alt = '';
  networkImg.draggable = false;
  networkBtn.appendChild(networkImg);

  const clockBtn = document.createElement('button');
  clockBtn.type = 'button';
  clockBtn.className = 'tray-clock';
  clockBtn.id = 'tray-clock';
  const clockTime = document.createElement('span');
  clockTime.className = 'tray-clock-time';
  const clockDate = document.createElement('span');
  clockDate.className = 'tray-clock-date';
  clockBtn.append(clockTime, clockDate);

  tray.append(volumeBtn, networkBtn, clockBtn);
  taskbar.append(startBtn, tasksEl, tray);

  taskbar.addEventListener('contextmenu', (event) => event.preventDefault());

  // ---------- 开始菜单 ----------

  const startMenu = document.createElement('div');
  startMenu.className = 'startmenu';
  startMenu.id = 'startmenu';
  startMenu.setAttribute('role', 'menu');
  startMenu.setAttribute('aria-label', '开始菜单');
  startMenu.hidden = true;

  const header = document.createElement('div');
  header.className = 'startmenu-header';
  header.innerHTML = `
    <div class="startmenu-avatar"><img src="assets/icons/about.svg" alt="" draggable="false"></div>
    <div class="startmenu-user">
      <div class="startmenu-user-name">未来访客</div>
      <div class="startmenu-user-sub">BackToTheFuture OS 2026 · 时空概念机</div>
    </div>
  `;

  const body = document.createElement('div');
  body.className = 'startmenu-body';

  const leftCol = document.createElement('div');
  leftCol.className = 'startmenu-col startmenu-col--left';
  const leftTitle = document.createElement('div');
  leftTitle.className = 'startmenu-col-title';
  leftTitle.textContent = '未来程序';
  leftCol.appendChild(leftTitle);

  const rightCol = document.createElement('div');
  rightCol.className = 'startmenu-col startmenu-col--right';
  const rightTitle = document.createElement('div');
  rightTitle.className = 'startmenu-col-title';
  rightTitle.textContent = '我的时空';
  rightCol.appendChild(rightTitle);

  function makeStartItem({ appId, label, sub, icon, danger = false, onClick }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `startmenu-item${danger ? ' startmenu-item--danger' : ''}`;
    btn.setAttribute('role', 'menuitem');
    const img = document.createElement('img');
    img.src = icon;
    img.alt = '';
    img.draggable = false;
    const textWrap = document.createElement('span');
    textWrap.className = 'startmenu-item-text';
    const main = document.createElement('span');
    main.className = 'startmenu-item-main';
    main.textContent = label;
    textWrap.appendChild(main);
    if (sub) {
      const subEl = document.createElement('span');
      subEl.className = 'startmenu-item-sub';
      subEl.textContent = sub;
      textWrap.appendChild(subEl);
    }
    btn.append(img, textWrap);
    btn.addEventListener('click', () => {
      closeStartMenu();
      playSound('click');
      if (onClick) {
        onClick();
      } else if (appId) {
        openApp(appId);
      }
    });
    return btn;
  }

  for (const app of registry) {
    if (app.startMenu === 'left') {
      leftCol.appendChild(makeStartItem({
        appId: app.id,
        label: app.title,
        sub: app.subtitle || '',
        icon: app.icon,
      }));
    }
  }

  for (const app of registry) {
    if (app.startMenu === 'right') {
      rightCol.appendChild(makeStartItem({
        appId: app.id,
        label: app.title,
        sub: app.subtitle || '',
        icon: app.icon,
      }));
    }
  }

  rightCol.appendChild(makeStartItem({
    label: '关机',
    sub: '关闭时间机器',
    icon: 'assets/icons/power.svg',
    danger: true,
    onClick: () => shutdown(),
  }));

  body.append(leftCol, rightCol);

  const footer = document.createElement('div');
  footer.className = 'startmenu-footer';
  footer.innerHTML = '<span>BackToTheFuture OS · Version 2003</span><span>时间基准 2003 → 2026</span>';

  startMenu.append(header, body, footer);
  desktopEl.appendChild(startMenu);

  function openStartMenu() {
    if (!startMenu.hidden) return;
    startMenu.hidden = false;
    startBtn.classList.add('is-open');
    startBtn.setAttribute('aria-expanded', 'true');
    playSound('click');
  }

  function closeStartMenu() {
    if (startMenu.hidden) return;
    startMenu.hidden = true;
    startBtn.classList.remove('is-open');
    startBtn.setAttribute('aria-expanded', 'false');
  }

  startBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (startMenu.hidden) openStartMenu();
    else closeStartMenu();
  });

  document.addEventListener('pointerdown', (event) => {
    if (startMenu.hidden) return;
    if (event.target.closest('#startmenu, #start-btn')) return;
    closeStartMenu();
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !startMenu.hidden) {
      closeStartMenu();
      startBtn.focus({ preventScroll: true });
    }
  });

  // ---------- 运行中窗口任务按钮 ----------

  function renderTasks() {
    tasksEl.innerHTML = '';
    for (const [appId, rec] of state.windows) {
      const app = appMap.get(appId);
      if (!app) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'task-btn';
      btn.dataset.appId = appId;
      btn.title = app.title;
      const isActive = state.activeAppId === appId && !rec.isMinimized;
      btn.classList.toggle('is-active', isActive);
      btn.classList.toggle('is-minimized', Boolean(rec.isMinimized));
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.setAttribute('aria-label', `${app.title}${rec.isMinimized ? '（已最小化）' : ''}`);

      const img = document.createElement('img');
      img.src = app.icon;
      img.alt = '';
      img.draggable = false;
      const label = document.createElement('span');
      label.className = 'task-btn-label';
      label.textContent = app.shortTitle || app.title;
      btn.append(img, label);

      btn.addEventListener('click', () => {
        if (state.activeAppId === appId && !rec.isMinimized) {
          minimizeApp(appId);
        } else {
          playSound('click');
          openApp(appId);
        }
      });

      tasksEl.appendChild(btn);
    }
  }

  on('windowschange', renderTasks);

  // ---------- 托盘：音量 / 网络 / 时钟 ----------

  function syncVolume() {
    const muted = state.muted;
    volumeImg.src = muted ? 'assets/icons/volume-off.svg' : 'assets/icons/volume-on.svg';
    volumeBtn.classList.toggle('is-muted', muted);
    volumeBtn.title = muted ? '音量：已静音（点击开启）' : '音量：开启（点击静音）';
    volumeBtn.setAttribute('aria-label', volumeBtn.title);
    volumeBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  volumeBtn.addEventListener('click', () => {
    const next = !isMuted();
    setMuted(next);
    if (!next) playSound('click');
  });

  on('mutechange', syncVolume);
  syncVolume();

  networkBtn.addEventListener('click', () => {
    playSound('click');
    showBubble({
      title: '量子网络已连接',
      text: '延迟 0.3 纳秒 · 上游时间线：2026 年 12 月 · 证书由 2003 概念机签发。',
      duration: 5200,
    });
  });

  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    clockTime.textContent = `${hh}:${mm}`;
    // 系统版本停在 2003，时钟永远显示 2026
    clockDate.textContent = `2026/${month}/${day}`;
    clockBtn.title = `2026 年 ${month} 月 ${day} 日 ${hh}:${mm} · 时间同步基准 2003 → 2026`;
    clockBtn.setAttribute('aria-label', clockBtn.title);
  }

  clockBtn.addEventListener('click', () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    playSound('click');
    showToast(`时间基准 2003 → 2026 · 当前 ${hh}:${mm}:${ss}`);
  });

  updateClock();
  window.setInterval(updateClock, 1000);

  // ---------- 黄色托盘气泡 ----------

  let bubbleEl = null;
  let bubbleAutoTimer = 0;
  let bubbleLeaveTimer = 0;

  function removeBubbleNow() {
    window.clearTimeout(bubbleAutoTimer);
    window.clearTimeout(bubbleLeaveTimer);
    if (bubbleEl) {
      bubbleEl.remove();
      bubbleEl = null;
    }
  }

  function hideBubble() {
    if (!bubbleEl) return;
    window.clearTimeout(bubbleAutoTimer);
    window.clearTimeout(bubbleLeaveTimer);
    const el = bubbleEl;
    bubbleEl = null;
    el.classList.add('is-leaving');
    bubbleLeaveTimer = window.setTimeout(() => el.remove(), 340);
  }

  function showBubble({ title = '', text = '', onClick = null, duration = BUBBLE_DEFAULT_DURATION } = {}) {
    removeBubbleNow();
    const el = document.createElement('div');
    el.className = 'tray-bubble';
    el.setAttribute('role', 'status');

    const titleEl = document.createElement('div');
    titleEl.className = 'tray-bubble-title';
    titleEl.textContent = title;
    const textEl = document.createElement('div');
    textEl.className = 'tray-bubble-text';
    textEl.textContent = text;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'tray-bubble-close';
    closeBtn.setAttribute('aria-label', '关闭提示');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      hideBubble();
    });

    el.append(titleEl, textEl, closeBtn);
    el.addEventListener('click', () => {
      if (typeof onClick === 'function') onClick();
      hideBubble();
    });

    desktopEl.appendChild(el);
    bubbleEl = el;
    playSound('notify');

    if (duration > 0) {
      bubbleAutoTimer = window.setTimeout(() => hideBubble(), duration);
    }
  }

  // 关机 / 重开时清理界面浮层
  on('shutdownchange', ({ shuttingDown }) => {
    if (shuttingDown) {
      closeStartMenu();
      removeBubbleNow();
    }
  });

  return {
    renderTasks,
    openStartMenu,
    closeStartMenu,
    showBubble,
    hideBubble,
    removeBubble: removeBubbleNow,
    updateClock,
  };
}
