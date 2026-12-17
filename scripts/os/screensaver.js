// ============================================================
// BackToTheFuture OS 2026 — scripts/os/screensaver.js
// 3 款经典 3D 屏幕保护程序（原生 Canvas，零依赖）：
//   bubbles   折射玻璃大气泡（透明叠加桌面，漂浮 + 弹性碰撞 + 撞壁反弹）
//   pipes     经典 3D 彩色金属管道（纯黑底，空间网格随机 90° 拐弯，淡出重开）
//   starfield 3D 曲速星空 & 全息光环隧道（纯黑深空，透视拖尾 + 青蓝光环）
// 以及全屏管理器：空闲自动触发（localStorage 配置）、立即预览（延迟 250ms）、
// 鼠标移动超过 15px / 点击 / 任意键平滑退出，退出后取消全部 animationFrame。
// 依赖：state.js
// ============================================================

import { state } from './state.js';

export const SCREENSAVER_STORAGE_ID = 'btf_screensaver_id';
export const SCREENSAVER_STORAGE_WAIT = 'btf_screensaver_wait';

export const SCREENSAVER_OPTIONS = [
  {
    id: 'bubbles',
    name: '折射玻璃大气泡',
    desc: 'Frutiger Aero 折射玻璃大气泡：透明叠加在当前桌面之上，缓慢漂浮、互相弹性碰撞并撞壁反弹。',
  },
  {
    id: 'pipes',
    name: '经典 3D 彩色管道',
    desc: '经典 3D 彩色金属管道：纯黑背景，在空间网格中不断 90° 拐弯延伸，画满一轮后柔和淡出重开，偶尔亮起发光节点。',
  },
  {
    id: 'starfield',
    name: '3D 曲速星空隧道',
    desc: '3D 曲速星空与全息光环隧道：纯黑深空，带透视拖尾的 3D 星点与淡青蓝全息光环迎面高速飞掠。',
  },
  {
    id: 'none',
    name: '无',
    desc: '已关闭屏幕保护程序，空闲时不会自动启动。',
  },
];

export const SCREENSAVER_WAIT_OPTIONS = [
  { value: 0, label: '关闭自动启动' },
  { value: 1, label: '1 分钟' },
  { value: 3, label: '3 分钟' },
  { value: 5, label: '5 分钟' },
];

const ALL_IDS = SCREENSAVER_OPTIONS.map((item) => item.id);
const PLAYABLE_IDS = ['bubbles', 'pipes', 'starfield'];
const VALID_WAITS = SCREENSAVER_WAIT_OPTIONS.map((item) => item.value);
const DEFAULT_ID = 'bubbles';
const DEFAULT_WAIT = 3;

export function isValidScreensaverId(id) {
  return ALL_IDS.includes(id);
}

export function isValidPlayableSaver(id) {
  return PLAYABLE_IDS.includes(id);
}

/** 把 id 或中文/英文别名统一成可播放屏保 id（bubbles / pipes / starfield），无法识别返回 null */
export function normalizeScreensaverId(value) {
  const raw = String(value ?? '').trim().toLowerCase();
  if (!raw) return null;
  if (PLAYABLE_IDS.includes(raw)) return raw;
  if (/(气泡|bubble|soap|aero)/.test(raw)) return 'bubbles';
  if (/(管道|pipe|tube|拐弯)/.test(raw)) return 'pipes';
  if (/(星空|星域|曲速|隧道|star|warp|space|星舰)/.test(raw)) return 'starfield';
  return null;
}

export function getScreensaverName(id) {
  const meta = SCREENSAVER_OPTIONS.find((item) => item.id === id);
  return meta ? meta.name : '';
}

export function getScreensaverDesc(id) {
  const meta = SCREENSAVER_OPTIONS.find((item) => item.id === id);
  return meta ? meta.desc : '';
}

export function readScreensaverSettings() {
  let id = DEFAULT_ID;
  let wait = DEFAULT_WAIT;
  try {
    const savedId = localStorage.getItem(SCREENSAVER_STORAGE_ID);
    if (savedId && ALL_IDS.includes(savedId)) id = savedId;
    const savedWait = localStorage.getItem(SCREENSAVER_STORAGE_WAIT);
    if (savedWait !== null) {
      const n = Number(savedWait);
      if (VALID_WAITS.includes(n)) wait = n;
    }
  } catch { /* 隐私模式等场景使用默认值 */ }
  return { id, wait };
}

export function writeScreensaverSettings(patch = {}) {
  const current = readScreensaverSettings();
  const next = { ...current };
  if (patch && typeof patch === 'object') {
    if (patch.id !== undefined && ALL_IDS.includes(patch.id)) next.id = patch.id;
    if (patch.wait !== undefined) {
      const w = Number(patch.wait);
      if (VALID_WAITS.includes(w)) next.wait = w;
    }
  }
  try {
    localStorage.setItem(SCREENSAVER_STORAGE_ID, next.id);
    localStorage.setItem(SCREENSAVER_STORAGE_WAIT, String(next.wait));
  } catch { /* 忽略 */ }
  return next;
}

// ============================================================
// 小工具
// ============================================================

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// ============================================================
// 场景 1：Frutiger Aero 折射玻璃大气泡（透明底）
// ============================================================

function createBubblesScene({ preview = false } = {}) {
  let bubbles = [];
  let width = 0;
  let height = 0;

  function makeSprite(radius, hue, phase) {
    const spriteScale = 2;
    const pad = Math.max(2, radius * 0.3);
    const sizeLogical = (radius + pad) * 2;
    const sizePx = Math.max(8, Math.ceil(sizeLogical * spriteScale));
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx;
    const g = canvas.getContext('2d');
    if (!g) return { canvas, size: sizeLogical };
    g.translate(sizePx / 2, sizePx / 2);
    g.scale(sizePx / sizeLogical, sizePx / sizeLogical);

    // 外圈柔和光晕
    const halo = g.createRadialGradient(-radius * 0.12, -radius * 0.16, radius * 0.52, 0, 0, radius * 1.26);
    halo.addColorStop(0, 'rgba(255,255,255,0)');
    halo.addColorStop(0.8, 'rgba(214,246,255,0.1)');
    halo.addColorStop(0.92, 'rgba(190,238,255,0.16)');
    halo.addColorStop(1, 'rgba(190,238,255,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, radius * 1.28, 0, Math.PI * 2);
    g.fill();

    // 玻璃泡体：中心通透、边缘带薄膜干涉色
    const body = g.createRadialGradient(-radius * 0.34, -radius * 0.38, radius * 0.04, 0, 0, radius);
    body.addColorStop(0, 'rgba(255,255,255,0.44)');
    body.addColorStop(0.24, `hsla(${(hue + 10) % 360}, 92%, 88%, 0.12)`);
    body.addColorStop(0.58, `hsla(${(hue + 55) % 360}, 95%, 72%, 0.055)`);
    body.addColorStop(0.84, `hsla(${(hue + 100) % 360}, 96%, 78%, 0.18)`);
    body.addColorStop(0.95, `hsla(${(hue + 140) % 360}, 100%, 86%, 0.44)`);
    body.addColorStop(1, `hsla(${(hue + 170) % 360}, 100%, 92%, 0.12)`);
    g.fillStyle = body;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.fill();

    // 彩虹薄膜干涉边缘
    const rim = g.createLinearGradient(-radius, -radius, radius, radius);
    rim.addColorStop(0, `hsla(${(hue + 165) % 360}, 100%, 84%, 0.86)`);
    rim.addColorStop(0.25, `hsla(${(hue + 15) % 360}, 100%, 82%, 0.58)`);
    rim.addColorStop(0.5, `hsla(${(hue + 105) % 360}, 100%, 82%, 0.86)`);
    rim.addColorStop(0.75, `hsla(${(hue + 220) % 360}, 100%, 84%, 0.56)`);
    rim.addColorStop(1, `hsla(${(hue + 285) % 360}, 100%, 86%, 0.8)`);
    g.strokeStyle = rim;
    g.lineWidth = Math.max(1, radius * 0.062);
    g.beginPath();
    g.arc(0, 0, radius * 0.955, 0, Math.PI * 2);
    g.stroke();

    // 内侧干涉弧
    g.save();
    g.rotate(phase);
    g.lineWidth = Math.max(0.8, radius * 0.048);
    g.strokeStyle = `hsla(${(hue + 45) % 360}, 100%, 88%, 0.56)`;
    g.beginPath();
    g.arc(0, 0, radius * 0.84, Math.PI * 1.08, Math.PI * 1.42);
    g.stroke();
    g.strokeStyle = `hsla(${(hue + 230) % 360}, 100%, 86%, 0.42)`;
    g.beginPath();
    g.arc(0, 0, radius * 0.86, Math.PI * 0.1, Math.PI * 0.38);
    g.stroke();
    g.restore();

    // 左上弧形高光
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = Math.max(1.3, radius * 0.09);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 0, radius * 0.72, Math.PI * 1.08, Math.PI * 1.42);
    g.stroke();

    // 镜面高光斑
    g.save();
    g.rotate(-0.55);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.ellipse(-radius * 0.32, -radius * 0.36, radius * 0.22, radius * 0.11, -0.5, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.arc(-radius * 0.2, -radius * 0.52, Math.max(1, radius * 0.055), 0, Math.PI * 2);
    g.fill();

    // 底部环境反光
    g.strokeStyle = 'rgba(214,246,255,0.48)';
    g.lineWidth = Math.max(0.9, radius * 0.05);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, 0, radius * 0.8, Math.PI * 0.16, Math.PI * 0.34);
    g.stroke();

    return { canvas, size: sizeLogical };
  }

  function populate(w, h) {
    width = w;
    height = h;
    const base = Math.min(w, h);
    const area = w * h;
    const count = preview
      ? 9
      : Math.max(20, Math.min(28, Math.round(20 + 8 * clamp(area / (1440 * 900), 0, 1))));
    const rMin = Math.max(2.2, base * (preview ? 0.052 : 0.024));
    const rMax = Math.max(rMin + 1, Math.min(base * (preview ? 0.16 : 0.095), preview ? 15 : 66));
    const speedScale = preview ? 1.5 : Math.max(0.72, base / 900);
    bubbles = [];
    for (let i = 0; i < count; i += 1) {
      const r = rand(rMin, rMax);
      const angle = rand(0, Math.PI * 2);
      const speed = rand(10, 28) * speedScale * (r < base * 0.045 ? 1.22 : 1);
      const hue = rand(0, 360);
      const b = {
        x: rand(r, Math.max(r + 1, w - r)),
        y: rand(r, Math.max(r + 1, h - r)),
        r,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        phase: rand(0, Math.PI * 2),
        spin: rand(-0.18, 0.18),
        sprite: makeSprite(r, hue, rand(0, Math.PI * 2)),
      };
      bubbles.push(b);
    }
  }

  function resize(w, h) {
    if (!w || !h) return;
    if (bubbles.length && Math.abs(w - width) <= 1 && Math.abs(h - height) <= 1) {
      width = w;
      height = h;
      return;
    }
    populate(w, h);
  }

  function render(ctx, w, h, dt, t) {
    if (!bubbles.length || Math.abs(w - width) > 1 || Math.abs(h - height) > 1) resize(w, h);
    ctx.clearRect(0, 0, w, h);

    // 移动 + 撞壁反弹
    for (const b of bubbles) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.phase += b.spin * dt;
      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
      else if (b.x + b.r > w) { b.x = w - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }
      else if (b.y + b.r > h) { b.y = h - b.r; b.vy = -Math.abs(b.vy); }
    }

    // 气泡之间弹性碰撞（质量按面积）
    for (let i = 0; i < bubbles.length; i += 1) {
      const a = bubbles[i];
      for (let j = i + 1; j < bubbles.length; j += 1) {
        const b = bubbles[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        const minDist = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= minDist * minDist) continue;
        let dist = Math.sqrt(d2);
        if (dist < 0.0001) { dx = 1; dy = 0; dist = 1; }
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = minDist - dist;
        const ma = a.r * a.r;
        const mb = b.r * b.r;
        const total = ma + mb;
        a.x -= nx * overlap * (mb / total);
        a.y -= ny * overlap * (mb / total);
        b.x += nx * overlap * (ma / total);
        b.y += ny * overlap * (ma / total);
        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const impulse = (-(1 + 0.92) * vn) / (1 / ma + 1 / mb);
          a.vx -= (impulse / ma) * nx;
          a.vy -= (impulse / ma) * ny;
          b.vx += (impulse / mb) * nx;
          b.vy += (impulse / mb) * ny;
        }
      }
    }

    for (const b of bubbles) {
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
      else if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
      else if (b.y > h - b.r) { b.y = h - b.r; b.vy = -Math.abs(b.vy); }
    }

    // 绘制预先渲染的玻璃气泡（性能友好）
    for (const b of bubbles) {
      const s = b.sprite;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.sin(b.phase + t * 0.08) * 0.16);
      ctx.drawImage(s.canvas, -s.size / 2, -s.size / 2, s.size, s.size);
      ctx.restore();
    }
  }

  return {
    resize,
    render,
    destroy() {
      bubbles = [];
    },
  };
}

// ============================================================
// 场景 2：经典 3D 彩色金属管道（纯黑底）
// ============================================================

const PIPE_COLORS = [
  { base: '#ff4d55', light: '#ffd8da', dark: '#8a1620', deep: '#3d0810', outline: '#160307' },
  { base: '#3f8cff', light: '#d6e8ff', dark: '#153c94', deep: '#081a4a', outline: '#030b20' },
  { base: '#43d877', light: '#d4ffe0', dark: '#0f6e33', deep: '#052e16', outline: '#021208' },
  { base: '#ffc23d', light: '#fff2c2', dark: '#9a5f0a', deep: '#422604', outline: '#1c0f01' },
  { base: '#45e0e8', light: '#d6feff', dark: '#0b6d78', deep: '#04323a', outline: '#011318' },
];

function createPipesScene({ preview = false } = {}) {
  const NX = 6;
  const NY = 5;
  const NZ = 7;
  const CAM_Z = 3.1;
  const R3D = preview ? 0.19 : 0.135;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const tBuild = preview ? 0.075 : 0.085;
  const tHold = preview ? 0.55 : 0.9;
  const tFade = preview ? 0.45 : 0.8;
  const tGap = preview ? 0.14 : 0.24;

  let width = 0;
  let height = 0;
  let segments = [];
  let usedEdges = new Set();
  let current = null;
  let direction = null;
  let pipeColor = 0;
  let pipeLen = 0;
  let segmentCount = 0;
  let targetSegments = 54;
  let colorCursor = 0;
  let phase = 'building';
  let phaseTime = 0;
  let acc = 0;
  let alpha = 1;

  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  const inBounds = (c) => c.gx >= 0 && c.gx < NX && c.gy >= 0 && c.gy < NY && c.gz >= 0 && c.gz < NZ;
  const addCell = (c, d) => ({ gx: c.gx + d[0], gy: c.gy + d[1], gz: c.gz + d[2] });
  const edgeKey = (a, b) => {
    const ka = `${a.gx},${a.gy},${a.gz}`;
    const kb = `${b.gx},${b.gy},${b.gz}`;
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };

  function startNewPipe() {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const cell = {
        gx: Math.floor(Math.random() * NX),
        gy: Math.floor(Math.random() * NY),
        gz: Math.floor(Math.random() * NZ),
      };
      const dir = DIRS[Math.floor(Math.random() * DIRS.length)];
      const next = addCell(cell, dir);
      if (!inBounds(next)) continue;
      if (usedEdges.has(edgeKey(cell, next))) continue;
      current = cell;
      direction = dir;
      pipeLen = 0;
      return true;
    }
    return false;
  }

  function finishRound() {
    if (phase === 'building') {
      phase = 'hold';
      phaseTime = 0;
    }
  }

  function resetRound() {
    segments = [];
    usedEdges = new Set();
    current = null;
    direction = null;
    pipeLen = 0;
    segmentCount = 0;
    colorCursor = 0;
    targetSegments = preview ? 26 + Math.floor(Math.random() * 8) : 50 + Math.floor(Math.random() * 16);
    phase = 'building';
    phaseTime = 0;
    acc = 0;
    alpha = 1;
    startNewPipe();
    // 缩略预览先铺几段管道，避免刚打开预览框时一片纯黑
    if (preview) {
      for (let i = 0; i < 8 && phase === 'building'; i += 1) step();
      acc = 0;
    }
  }

  function step() {
    if (phase !== 'building') return;
    if (!current) {
      if (!startNewPipe()) finishRound();
      return;
    }
    const rev = [-direction[0], -direction[1], -direction[2]];
    const straight = direction;
    const candidates = DIRS.filter((d) => !same(d, rev));
    const valid = candidates.filter((d) => {
      const n = addCell(current, d);
      return inBounds(n) && !usedEdges.has(edgeKey(current, n));
    });
    if (!valid.length) {
      current = null;
      if (segmentCount >= targetSegments || !startNewPipe()) finishRound();
      return;
    }
    const straightValid = valid.find((d) => same(d, straight));
    const perpValid = valid.filter((d) => !same(d, straight));
    let chosen;
    if (straightValid && (Math.random() < 0.58 || perpValid.length === 0)) chosen = straightValid;
    else chosen = perpValid[Math.floor(Math.random() * perpValid.length)] || straightValid;

    // 经典多色切换：新管、每个 90° 弯头、以及每延伸 3 段后都切换到下一种金属色
    const turned = !same(chosen, straight);
    if (pipeLen === 0 || turned || pipeLen % 3 === 0) {
      pipeColor = colorCursor % PIPE_COLORS.length;
      colorCursor += 1;
    }

    const next = addCell(current, chosen);
    usedEdges.add(edgeKey(current, next));
    const glow = Math.random() < 0.1 && segments.length > 4;
    segments.push({ a: { ...current }, b: { ...next }, color: pipeColor, glow });
    current = next;
    direction = chosen;
    segmentCount += 1;
    pipeLen += 1;
    if (segmentCount >= targetSegments) {
      finishRound();
      return;
    }
    if (pipeLen >= 2 && Math.random() < 0.16) {
      current = null;
      pipeLen = 0;
    }
  }

  function resize(w, h) {
    width = w;
    height = h;
  }

  function render(ctx, w, h, dt, t) {
    if (w !== width || h !== height) resize(w, h);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    if (phase === 'building') {
      acc += dt;
      let guard = 0;
      while (acc >= tBuild && phase === 'building' && guard < 8) {
        acc -= tBuild;
        guard += 1;
        step();
      }
    } else if (phase === 'hold') {
      phaseTime += dt;
      if (phaseTime >= tHold) { phase = 'fade'; phaseTime = 0; }
    } else if (phase === 'fade') {
      phaseTime += dt;
      alpha = Math.max(0, 1 - phaseTime / tFade);
      if (phaseTime >= tFade) { phase = 'gap'; phaseTime = 0; alpha = 0; }
    } else if (phase === 'gap') {
      phaseTime += dt;
      if (phaseTime >= tGap) resetRound();
    }

    if (!segments.length || alpha <= 0.005) return;

    const focal = Math.min(w * 0.6, h * 0.7) * 0.96;
    const cx = w / 2;
    const cy = h / 2;
    const project = (c) => {
      const zc = c.gz + CAM_Z;
      const s = focal / zc;
      return {
        x: cx + (c.gx - (NX - 1) / 2) * s,
        y: cy - (c.gy - (NY - 1) / 2) * s,
        zc,
        s,
      };
    };

    const sorted = segments
      .map((seg, index) => ({ seg, index, depth: seg.a.gz + seg.b.gz }))
      .sort((p, q) => q.depth - p.depth || p.index - q.index);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const { seg, index } of sorted) {
      const A = project(seg.a);
      const B = project(seg.b);
      const c = PIPE_COLORS[seg.color % PIPE_COLORS.length];
      const rA = Math.max(1.2, R3D * A.s * 1.15);
      const rB = Math.max(1.2, R3D * B.s * 1.15);
      const r = (rA + rB) / 2;

      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const mx = (A.x + B.x) / 2;
      const my = (A.y + B.y) / 2;
      const grad = ctx.createLinearGradient(mx - nx * r, my - ny * r, mx + nx * r, my + ny * r);
      grad.addColorStop(0, c.dark);
      grad.addColorStop(0.2, c.base);
      grad.addColorStop(0.42, c.light);
      grad.addColorStop(0.56, c.base);
      grad.addColorStop(0.84, c.dark);
      grad.addColorStop(1, c.deep);

      ctx.strokeStyle = c.outline;
      ctx.lineWidth = r * 2 + Math.max(1.5, r * 0.24);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();

      ctx.strokeStyle = grad;
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();

      // 球形弯头 / 接头
      const sr = Math.max(1.6, R3D * A.s * 1.5);
      const sg = ctx.createRadialGradient(A.x - sr * 0.38, A.y - sr * 0.42, sr * 0.08, A.x, A.y, sr * 1.05);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.22, c.light);
      sg.addColorStop(0.62, c.base);
      sg.addColorStop(1, c.dark);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(A.x, A.y, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.outline;
      ctx.lineWidth = Math.max(1, sr * 0.12);
      ctx.stroke();

      // 偶尔刷出的发光节点
      if (seg.glow) {
        const N = project(seg.b);
        const pulse = 0.78 + 0.22 * Math.sin(t * 4 + index * 1.7);
        const gr = Math.max(8, R3D * N.s * 5.4 * pulse);
        const ng = ctx.createRadialGradient(N.x, N.y, 0, N.x, N.y, gr);
        ng.addColorStop(0, 'rgba(255,255,255,0.98)');
        ng.addColorStop(0.22, 'rgba(160,248,255,0.85)');
        ng.addColorStop(0.55, 'rgba(70,190,255,0.35)');
        ng.addColorStop(1, 'rgba(40,130,255,0)');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(N.x, N.y, gr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.96)';
        ctx.beginPath();
        ctx.arc(N.x, N.y, Math.max(1.6, sr * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  resetRound();

  return {
    resize,
    render,
    destroy() {
      segments = [];
      usedEdges = new Set();
      current = null;
    },
  };
}

// ============================================================
// 场景 3：3D 曲速星空 & 全息光环隧道（纯黑深空）
// ============================================================

function createStarfieldScene({ preview = false } = {}) {
  const STAR_COLORS = [
    'rgba(226,249,255,',
    'rgba(126,216,255,',
    'rgba(162,184,255,',
    'rgba(255,255,255,',
  ];
  const RING_PALETTES = [
    ['#6ff4ff', '#4aa8ff', '#a78bff'],
    ['#8ff8ff', '#3c9bff', '#7b8cff'],
    ['#b8fbff', '#55d6ff', '#7f9cff'],
  ];

  let width = 0;
  let height = 0;
  let stars = [];
  let rings = [];
  let nextRingAt = 0;
  let ringSeq = 0;

  function resetStar(star, initial) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 1.35 + 0.06;
    star.x = Math.cos(angle) * radius;
    star.y = Math.sin(angle) * radius;
    star.z = initial ? rand(0.12, 1.05) : rand(1.0, 1.12);
    star.color = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
  }

  function spawnRing(zOverride) {
    const ring = {
      id: (ringSeq += 1),
      z: zOverride === undefined ? 1.14 : zOverride,
      rot: rand(-0.22, 0.22),
      tilt: rand(0.28, 0.42),
      seed: rand(0, Math.PI * 2),
      palette: RING_PALETTES[ringSeq % RING_PALETTES.length],
      dir: Math.random() < 0.5 ? 1 : -1,
    };
    rings.push(ring);
    return ring;
  }

  function init(w, h) {
    width = w;
    height = h;
    const areaScale = clamp((w * h) / (1440 * 900), 0, 1);
    const baseCount = preview ? 70 : Math.round((130 + 150 * areaScale) * (w < 600 ? 0.82 : 1));
    stars = Array.from({ length: Math.max(60, baseCount) }, () => {
      const star = {};
      resetStar(star, true);
      return star;
    });
    rings = [];
    const ringCount = preview ? 3 : 6;
    for (let i = 0; i < ringCount; i += 1) {
      spawnRing(0.12 + (i / ringCount) * 1.0);
    }
    nextRingAt = 0.42;
  }

  function resize(w, h) {
    if (!stars.length || Math.abs(w - width) > 1 || Math.abs(h - height) > 1) init(w, h);
    else { width = w; height = h; }
  }

  function render(ctx, w, h, dt, t) {
    if (!stars.length || Math.abs(w - width) > 1 || Math.abs(h - height) > 1) resize(w, h);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.52;

    // 深空中心微光
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.52);
    glow.addColorStop(0, 'rgba(50,150,230,0.13)');
    glow.addColorStop(0.42, 'rgba(20,90,180,0.05)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // 透视拖尾星点
    const speed = preview ? 0.36 : 0.38;
    const trail = preview ? 0.045 : 0.05;
    ctx.save();
    ctx.lineCap = 'round';
    for (const s of stars) {
      s.z -= dt * speed * (0.62 + (1 - Math.min(1.2, Math.max(0, s.z))) * 0.9);
      if (s.z <= 0.05) {
        resetStar(s, false);
        s.z = 1.02;
      }
      const z = Math.max(0.045, s.z);
      const z2 = Math.min(1.25, z + trail);
      const sx = cx + (s.x * scale) / z;
      const sy = cy + (s.y * scale) / z;
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) {
        if (z < 0.22) resetStar(s, false);
        continue;
      }
      const sx2 = cx + (s.x * scale) / z2;
      const sy2 = cy + (s.y * scale) / z2;
      const near = 1 - Math.min(1, z);
      const a = Math.min(1, 0.28 + near * 1.05);
      ctx.strokeStyle = `${s.color}${a.toFixed(2)})`;
      ctx.lineWidth = Math.max(0.6, 0.55 + near * 2.5);
      ctx.beginPath();
      ctx.moveTo(sx2, sy2);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
    ctx.restore();

    // 全息光环隧道
    nextRingAt -= dt;
    if (nextRingAt <= 0) {
      const maxRings = preview ? 3 : 6;
      if (rings.length < maxRings) spawnRing(1.14);
      nextRingAt = preview ? 0.55 : 0.42;
    }
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      rings[i].z -= dt * (preview ? 0.27 : 0.3);
      if (rings[i].z <= 0.06) rings.splice(i, 1);
    }

    const sortedRings = [...rings].sort((a, b) => b.z - a.z);
    const diag = Math.hypot(w, h);
    for (const ring of sortedRings) {
      const z = Math.max(0.06, ring.z);
      const rx = (0.58 * scale) / z;
      const ry = rx * ring.tilt;
      if (rx > diag * 0.9) {
        const idx = rings.indexOf(ring);
        if (idx >= 0) rings.splice(idx, 1);
        continue;
      }
      const fadeIn = clamp((1.16 - z) * 1.8, 0, 1);
      const fadeOut = z < 0.16 ? clamp((z - 0.06) / 0.1, 0, 1) : 1;
      const alpha = fadeIn * fadeOut * 0.9;
      if (alpha <= 0.012) continue;

      const wobbleX = Math.sin(t * 0.5 + ring.seed) * Math.min(18, w * 0.015) * (0.4 + (1 - z) * 0.7);
      const wobbleY = Math.cos(t * 0.42 + ring.seed * 1.3) * Math.min(12, h * 0.012) * (0.4 + (1 - z) * 0.7);
      const rot = ring.rot + Math.sin(t * 0.3 + ring.seed) * 0.08 + t * 0.05 * ring.dir;

      ctx.save();
      ctx.translate(cx + wobbleX, cy + wobbleY);
      ctx.rotate(rot);
      const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
      grad.addColorStop(0, ring.palette[0]);
      grad.addColorStop(0.5, ring.palette[1]);
      grad.addColorStop(1, ring.palette[2]);

      ctx.strokeStyle = grad;
      ctx.globalAlpha = alpha * 0.22;
      ctx.lineWidth = Math.max(1.2, Math.min(5, rx * 0.035));
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.2, Math.min(3.2, rx * 0.022));
      ctx.setLineDash([Math.max(5, rx * 0.22), Math.max(3, rx * 0.11)]);
      ctx.lineDashOffset = -t * rx * 0.35 * ring.dir;
      ctx.shadowColor = ring.palette[0];
      ctx.shadowBlur = Math.min(16, rx * 0.18);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.shadowBlur = 0;

      ctx.globalAlpha = alpha * 0.42;
      ctx.lineWidth = Math.max(0.8, Math.min(1.6, rx * 0.012));
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 3; k += 1) {
        const ang = t * 0.55 * ring.dir + ring.seed + k * 2.094;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = ring.palette[0];
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.2, Math.min(3, rx * 0.018)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  return {
    resize,
    render,
    destroy() {
      stars = [];
      rings = [];
    },
  };
}

function createScene(id, { preview = false } = {}) {
  if (id === 'pipes') return createPipesScene({ preview });
  if (id === 'starfield') return createStarfieldScene({ preview });
  return createBubblesScene({ preview });
}

// ============================================================
// Canvas 控制器（全屏屏保与显示属性缩略预览共用）
// ============================================================

export function createScreensaverController({ canvas, id, preview = false } = {}) {
  if (!canvas) return null;
  const sceneId = normalizeScreensaverId(id);
  if (!sceneId) return null;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const scene = createScene(sceneId, { preview });

  let raf = 0;
  let running = false;
  let destroyed = false;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let canvasVisible = false;
  let last = 0;
  let elapsed = 0;

  function resize() {
    if (destroyed) return false;
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 2 || h < 2) {
      canvasVisible = false;
      return false;
    }
    canvasVisible = true;
    const nextDpr = Math.min(window.devicePixelRatio || 1, preview ? 1.5 : 2);
    if (w === cssW && h === cssH && nextDpr === dpr) return true;
    cssW = w;
    cssH = h;
    dpr = nextDpr;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.resize(w, h, dpr);
    return true;
  }

  function frame(now) {
    if (!running || destroyed) return;
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!document.hidden) elapsed += dt;
    resize();
    if (!canvasVisible || !cssW || !cssH) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.render(ctx, cssW, cssH, dt, elapsed);
  }

  function onWindowResize() {
    if (running) resize();
  }

  function start() {
    if (running || destroyed) return;
    running = true;
    last = 0;
    canvasVisible = false;
    window.addEventListener('resize', onWindowResize);
    resize();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    window.removeEventListener('resize', onWindowResize);
  }

  function destroy() {
    if (destroyed) return;
    stop();
    destroyed = true;
    scene.destroy?.();
  }

  return {
    id: sceneId,
    preview,
    start,
    stop,
    destroy,
    resize: () => {
      if (running && !destroyed) resize();
    },
    isRunning: () => running,
  };
}

// ============================================================
// 全屏屏幕保护管理器
// ============================================================

export function createScreensaverManager({ isBlocked, minuteMs = 60000 } = {}) {
  let overlayEl = null;
  let controller = null;
  let activeId = null;
  let delayTimer = 0;
  let destroyed = false;
  let exitHandlersAttached = false;
  let anchor = null;
  let lastPointer = null;
  let lastActivity = Date.now();

  function blocked() {
    if (typeof isBlocked === 'function') {
      try { return Boolean(isBlocked()); } catch { return true; }
    }
    return false;
  }

  function rememberPointer(event) {
    if (typeof event.clientX === 'number' && typeof event.clientY === 'number') {
      lastPointer = { x: event.clientX, y: event.clientY };
    }
    if (!overlayEl) lastActivity = Date.now();
  }

  function onAnyPointerDown(event) {
    rememberPointer(event);
    if (!overlayEl) lastActivity = Date.now();
  }

  function onWindowKeyActivity() {
    if (!overlayEl) lastActivity = Date.now();
  }

  // ---------- 退出监听（鼠标移动 >15px / 点击 / 任意键） ----------

  function onOverlayPointerMove(event) {
    if (!overlayEl) return;
    if (!anchor) {
      const mx = Number(event.movementX) || 0;
      const my = Number(event.movementY) || 0;
      anchor = { x: event.clientX - mx, y: event.clientY - my };
    }
    if (Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y) > 15) {
      stop({ reason: 'move' });
    }
  }

  function onOverlayPointerDown(event) {
    if (!overlayEl) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    stop({ reason: 'pointer' });
  }

  function onOverlayClick(event) {
    if (!overlayEl) return;
    event.preventDefault();
    event.stopPropagation();
    stop({ reason: 'click' });
  }

  function onOverlayKeyDown(event) {
    if (!overlayEl) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    stop({ reason: 'key' });
  }

  function attachExitHandlers() {
    if (exitHandlersAttached) return;
    exitHandlersAttached = true;
    window.addEventListener('pointermove', onOverlayPointerMove, true);
    window.addEventListener('pointerdown', onOverlayPointerDown, true);
    window.addEventListener('mousedown', onOverlayPointerDown, true);
    window.addEventListener('touchstart', onOverlayPointerDown, { capture: true, passive: false });
    window.addEventListener('click', onOverlayClick, true);
    window.addEventListener('keydown', onOverlayKeyDown, true);
  }

  function detachExitHandlers() {
    if (!exitHandlersAttached) return;
    exitHandlersAttached = false;
    window.removeEventListener('pointermove', onOverlayPointerMove, true);
    window.removeEventListener('pointerdown', onOverlayPointerDown, true);
    window.removeEventListener('mousedown', onOverlayPointerDown, true);
    window.removeEventListener('touchstart', onOverlayPointerDown, true);
    window.removeEventListener('click', onOverlayClick, true);
    window.removeEventListener('keydown', onOverlayKeyDown, true);
  }

  // ---------- 启动 / 停止 ----------

  function openOverlay(id) {
    const meta = SCREENSAVER_OPTIONS.find((item) => item.id === id);
    const overlay = document.createElement('div');
    overlay.className = 'screensaver-overlay';
    overlay.id = 'screensaver-overlay';
    overlay.dataset.saver = id;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `屏幕保护程序：${meta ? meta.name : id}`);

    const canvas = document.createElement('canvas');
    canvas.className = 'screensaver-canvas';
    canvas.setAttribute('aria-hidden', 'true');

    const hint = document.createElement('div');
    hint.className = 'screensaver-hint';
    hint.textContent = `${meta ? meta.name : id} · 移动鼠标超过 15px、点击或按任意键退出`;

    overlay.append(canvas, hint);
    document.body.appendChild(overlay);
    overlayEl = overlay;
    activeId = id;
    document.body.classList.add('is-screensaver-active');
    anchor = lastPointer ? { x: lastPointer.x, y: lastPointer.y } : null;
    controller = createScreensaverController({ canvas, id, preview: false });
    if (controller) controller.start();
    attachExitHandlers();
    return true;
  }

  /**
   * 启动屏保。
   * @param {string} [id] 款式 id 或别名；省略时使用 localStorage 中保存的款式
   * @param {{ delay?: number, auto?: boolean }} [options]
   */
  function start(id, { delay = 0, auto = false } = {}) {
    if (destroyed) return false;
    if (!state.booted || state.shuttingDown) return false;

    let targetId;
    if (id === undefined || id === null || id === '') {
      const saved = readScreensaverSettings();
      targetId = saved.id === 'none' ? '' : saved.id;
    } else {
      targetId = normalizeScreensaverId(id);
    }
    if (!targetId || !isValidPlayableSaver(targetId)) return false;
    if (overlayEl) return false;

    if (delay > 0) {
      if (delayTimer) window.clearTimeout(delayTimer);
      delayTimer = window.setTimeout(() => {
        delayTimer = 0;
        if (!destroyed) start(targetId, { auto });
      }, Math.max(0, Number(delay) || 0));
      return true;
    }
    if (auto && blocked()) return false;
    return openOverlay(targetId);
  }

  function stop({ immediate = false } = {}) {
    if (delayTimer) {
      window.clearTimeout(delayTimer);
      delayTimer = 0;
    }
    if (!overlayEl) return false;
    const overlay = overlayEl;
    overlayEl = null;
    activeId = null;
    anchor = null;
    detachExitHandlers();
    if (controller) {
      controller.destroy();
      controller = null;
    }
    document.body.classList.remove('is-screensaver-active');
    lastActivity = Date.now();
    if (immediate) {
      overlay.remove();
    } else {
      overlay.classList.add('is-leaving');
      window.setTimeout(() => overlay.remove(), 240);
    }
    return true;
  }

  // ---------- 设置持久化 ----------

  function getSettings() {
    return readScreensaverSettings();
  }

  function setSettings(patch = {}) {
    const next = writeScreensaverSettings(patch);
    return next;
  }

  // ---------- 空闲自动触发 ----------

  const tickMs = Math.max(20, Math.min(1000, Math.floor(minuteMs / 2)));
  const idleTimer = window.setInterval(() => {
    if (destroyed || overlayEl || delayTimer) return;
    if (!state.booted || state.shuttingDown || blocked()) return;
    const settings = readScreensaverSettings();
    if (settings.wait <= 0 || settings.id === 'none') return;
    const waitMs = settings.wait * minuteMs;
    if (Date.now() - lastActivity >= waitMs) {
      start(settings.id, { auto: true });
    }
  }, Math.max(20, tickMs));

  window.addEventListener('pointermove', rememberPointer, { capture: true, passive: true });
  window.addEventListener('pointerdown', onAnyPointerDown, { capture: true, passive: true });
  window.addEventListener('keydown', onWindowKeyActivity, true);
  window.addEventListener('wheel', onWindowKeyActivity, { capture: true, passive: true });
  window.addEventListener('touchstart', onAnyPointerDown, { capture: true, passive: true });

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    window.clearInterval(idleTimer);
    stop({ immediate: true });
    window.removeEventListener('pointermove', rememberPointer, true);
    window.removeEventListener('pointerdown', onAnyPointerDown, true);
    window.removeEventListener('keydown', onWindowKeyActivity, true);
    window.removeEventListener('wheel', onWindowKeyActivity, true);
    window.removeEventListener('touchstart', onAnyPointerDown, true);
  }

  return {
    start,
    stop,
    getSettings,
    setSettings,
    isActive: () => Boolean(overlayEl),
    getActiveId: () => activeId,
    destroy,
  };
}
