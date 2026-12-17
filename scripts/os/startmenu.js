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
  networkBtn.setAttribute('aria-haspopup', 'dialog');
  networkBtn.setAttribute('aria-expanded', 'false');
  networkBtn.setAttribute('aria-controls', 'network-holo');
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
    closeNetworkHolo();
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

  // ---------- 托盘「量子网络」：全息地球仪连接浮窗 ----------

  const THEME_MATERIALS = {
    luna: 'Luna 2001 · 经典高光塑料',
    chrome: 'Chrome 2003 · 液态铬金属',
    aero: 'Aero 2006 · 全透水滴毛玻璃',
  };

  const HOLO_PALETTES = {
    luna: { a: '#67e3ff', b: '#3f8dff', c: '#d7f6ff', glow: 'rgba(86, 208, 255, 0.9)' },
    chrome: { a: '#8fd8ff', b: '#8a7dff', c: '#e9f1ff', glow: 'rgba(135, 165, 255, 0.9)' },
    aero: { a: '#6ff4e4', b: '#3bb9ff', c: '#e2fff9', glow: 'rgba(103, 240, 224, 0.9)' },
  };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const holoEl = document.createElement('div');
  holoEl.className = 'net-holo';
  holoEl.id = 'network-holo';
  holoEl.hidden = true;
  holoEl.setAttribute('role', 'dialog');
  holoEl.setAttribute('aria-label', '量子网络 · 全息链路');
  holoEl.innerHTML = `
    <div class="net-holo-head">
      <span class="net-holo-title"><i class="net-holo-dot" aria-hidden="true"></i>量子网络 · 全息链路</span>
      <button type="button" class="net-holo-close" aria-label="关闭量子网络浮窗">×</button>
    </div>
    <div class="net-holo-stage">
      <canvas class="net-holo-canvas" aria-hidden="true"></canvas>
      <span class="net-holo-tag">QUANTUM LINK · 2003 ↔ 2026</span>
      <span class="net-holo-corner net-holo-corner--tl" aria-hidden="true"></span>
      <span class="net-holo-corner net-holo-corner--br" aria-hidden="true"></span>
    </div>
    <div class="net-holo-info">
      <p class="net-holo-status"><b>时空链路状态：</b>2003 基准站 ↔ 2026 现实信号 · 量子同步在线</p>
      <dl class="net-holo-meta">
        <div><dt>延迟：</dt><dd>0.04 ms</dd></div>
        <div><dt>当前主题材质：</dt><dd class="net-holo-material">Luna 2001 · 经典高光塑料</dd></div>
      </dl>
    </div>
  `;
  desktopEl.appendChild(holoEl);

  const holoCanvas = holoEl.querySelector('.net-holo-canvas');
  const holoCtx = holoCanvas.getContext('2d');
  const holoMaterialEl = holoEl.querySelector('.net-holo-material');
  const holoCloseBtn = holoEl.querySelector('.net-holo-close');

  let holoOpen = false;
  let holoRaf = 0;
  let holoAngle = 0;
  let holoLast = 0;
  let holoW = 0;
  let holoH = 0;
  let holoDpr = 1;
  let holoPalette = HOLO_PALETTES[state.theme] || HOLO_PALETTES.luna;

  function syncNetworkTheme() {
    holoMaterialEl.textContent = THEME_MATERIALS[state.theme] || THEME_MATERIALS.luna;
    holoPalette = HOLO_PALETTES[state.theme] || HOLO_PALETTES.luna;
    if (holoOpen) {
      resizeHolo();
      drawHolo();
    }
  }

  function resizeHolo() {
    if (!holoCtx) return false;
    const rect = holoCanvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 2 || h < 2) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === holoW && h === holoH && dpr === holoDpr) return true;
    holoW = w;
    holoH = h;
    holoDpr = dpr;
    holoCanvas.width = Math.round(w * dpr);
    holoCanvas.height = Math.round(h * dpr);
    holoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function drawHolo() {
    if (!holoCtx || !holoW || !holoH) return;
    const ctx = holoCtx;
    const w = holoW;
    const h = holoH;
    const p = holoPalette;
    ctx.setTransform(holoDpr, 0, 0, holoDpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 + 3;
    const R = Math.max(30, Math.min(w, h) * 0.32);

    // 全息背景光晕
    const glow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 2.1);
    glow.addColorStop(0, 'rgba(80, 208, 255, 0.28)');
    glow.addColorStop(0.45, 'rgba(40, 130, 255, 0.12)');
    glow.addColorStop(1, 'rgba(4, 18, 52, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // 星点
    ctx.save();
    for (let i = 0; i < 18; i += 1) {
      const sx = (((i * 73 + 19) % 97) / 97) * w;
      const sy = (((i * 41 + 7) % 89) / 89) * h;
      const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(holoAngle * 1.7 + i * 1.3));
      ctx.fillStyle = `rgba(185, 238, 255, ${twinkle * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.4 : 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 球面正交投影（带轻微章动，增强全息立体感）
    const tiltX = -0.34 + Math.sin(holoAngle * 0.25) * 0.035;
    const tiltZ = -0.2;
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosZ = Math.cos(tiltZ);
    const sinZ = Math.sin(tiltZ);
    const project = (lat, lon) => {
      const cl = Math.cos(lat);
      const x0 = cl * Math.sin(lon);
      const y0 = Math.sin(lat);
      const z0 = cl * Math.cos(lon);
      const y1 = y0 * cosX - z0 * sinX;
      const z1 = y0 * sinX + z0 * cosX;
      const x2 = x0 * cosZ - y1 * sinZ;
      const y2 = x0 * sinZ + y1 * cosZ;
      return { x: cx + x2 * R, y: cy - y2 * R, z: z1 };
    };

    // 球体内部微光
    const core = ctx.createRadialGradient(cx - R * 0.24, cy - R * 0.24, 2, cx, cy, R);
    core.addColorStop(0, 'rgba(175, 240, 255, 0.18)');
    core.addColorStop(0.6, 'rgba(50, 150, 255, 0.06)');
    core.addColorStop(1, 'rgba(20, 80, 220, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // 绘制一条球面曲线：整条淡色（背面）+ 正面分段高亮发光
    const drawCurve = (getPoint, samples, opts) => {
      const pts = [];
      for (let i = 0; i <= samples; i += 1) pts.push(getPoint(i / samples));
      ctx.save();
      ctx.setLineDash([]);
      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.globalAlpha = 0.16 * opts.alpha;
      ctx.strokeStyle = opts.colorA;
      ctx.lineWidth = Math.max(0.7, opts.width * 0.72);
      ctx.stroke();

      ctx.globalAlpha = opts.alpha;
      ctx.strokeStyle = opts.colorB;
      ctx.lineWidth = opts.width;
      if (opts.glow) {
        ctx.shadowColor = p.glow;
        ctx.shadowBlur = 7;
      }
      ctx.beginPath();
      let penDown = false;
      for (const pt of pts) {
        if (pt.z > 0) {
          if (penDown) ctx.lineTo(pt.x, pt.y);
          else {
            ctx.moveTo(pt.x, pt.y);
            penDown = true;
          }
        } else {
          penDown = false;
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    // 纬线
    for (const latDeg of [-60, -30, 0, 30, 60]) {
      const lat = (latDeg * Math.PI) / 180;
      drawCurve(
        (t) => project(lat, t * Math.PI * 2 + holoAngle),
        48,
        {
          colorA: p.b,
          colorB: latDeg === 0 ? p.a : p.b,
          width: latDeg === 0 ? 1.55 : 1.05,
          alpha: latDeg === 0 ? 0.95 : 0.7,
          glow: latDeg === 0,
        },
      );
    }

    // 经线
    for (let k = 0; k < 12; k += 1) {
      const lon0 = (k / 12) * Math.PI * 2 + holoAngle;
      drawCurve(
        (t) => project((t - 0.5) * Math.PI, lon0),
        32,
        {
          colorA: p.b,
          colorB: k % 3 === 0 ? p.a : p.b,
          width: k % 3 === 0 ? 1.3 : 0.95,
          alpha: k % 3 === 0 ? 0.9 : 0.58,
          glow: k % 3 === 0,
        },
      );
    }

    // 球体边缘高光
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.strokeStyle = p.a;
    ctx.globalAlpha = 0.36;
    ctx.lineWidth = 1.4;
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 11;
    ctx.stroke();
    ctx.restore();

    // 全息轨道光环与卫星
    const rings = [
      { rx: R * 1.62, ry: R * 0.42, rot: -0.34, dash: [5, 5], alpha: 0.72, speed: 1.15, phase: 0.5, width: 1.15, color: p.a },
      { rx: R * 1.34, ry: R * 0.34, rot: 0.5, dash: [], alpha: 0.4, speed: -0.8, phase: 2.2, width: 1, color: p.b },
    ];
    for (const ring of rings) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.rx, ring.ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = ring.alpha;
      ctx.lineWidth = ring.width;
      ctx.setLineDash(ring.dash);
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.setLineDash([]);

      const t = holoAngle * ring.speed + ring.phase;
      const sx = Math.cos(t) * ring.rx;
      const sy = Math.sin(t) * ring.ry;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = p.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function holoFrame(now) {
    if (!holoOpen) {
      holoRaf = 0;
      return;
    }
    holoRaf = requestAnimationFrame(holoFrame);
    resizeHolo();
    const dt = holoLast ? Math.min(0.05, (now - holoLast) / 1000) : 0.016;
    holoLast = now;
    if (!reducedMotion.matches) holoAngle += dt * 0.92;
    drawHolo();
  }

  function startHoloLoop() {
    cancelAnimationFrame(holoRaf);
    holoRaf = 0;
    holoLast = 0;
    if (reducedMotion.matches) {
      resizeHolo();
      drawHolo();
      return;
    }
    holoRaf = requestAnimationFrame(holoFrame);
  }

  function openNetworkHolo() {
    if (holoOpen) return;
    closeStartMenu();
    hideBubble();
    holoOpen = true;
    holoEl.hidden = false;
    networkBtn.classList.add('is-open');
    networkBtn.setAttribute('aria-expanded', 'true');
    networkBtn.title = '量子网络已连接（点击关闭全息链路浮窗）';
    syncNetworkTheme();
    resizeHolo();
    startHoloLoop();
  }

  function closeNetworkHolo() {
    if (!holoOpen) return;
    holoOpen = false;
    cancelAnimationFrame(holoRaf);
    holoRaf = 0;
    holoEl.hidden = true;
    networkBtn.classList.remove('is-open');
    networkBtn.setAttribute('aria-expanded', 'false');
    networkBtn.title = '量子网络已连接';
  }

  function toggleNetworkHolo() {
    if (holoOpen) closeNetworkHolo();
    else openNetworkHolo();
  }

  networkBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    playSound('click');
    toggleNetworkHolo();
  });

  holoCloseBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    playSound('click');
    closeNetworkHolo();
    networkBtn.focus({ preventScroll: true });
  });

  document.addEventListener('pointerdown', (event) => {
    if (!holoOpen) return;
    if (event.target.closest && event.target.closest('#network-holo, #tray-network')) return;
    closeNetworkHolo();
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && holoOpen) {
      event.preventDefault();
      closeNetworkHolo();
      networkBtn.focus({ preventScroll: true });
    }
  });

  window.addEventListener('resize', () => {
    if (!holoOpen) return;
    if (resizeHolo()) drawHolo();
  });

  on('themechange', syncNetworkTheme);
  syncNetworkTheme();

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
      closeNetworkHolo();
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
