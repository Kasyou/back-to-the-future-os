// ============================================================
// BackToTheFuture OS 2026 — scripts/os/widgets.js
// Longhorn 风格桌面右侧透明玻璃挂件：
//   1. 发光轨道指针大时钟（SVG 实时走针 + 2026 日期）
//   2. 时空视觉切换胶囊（2001 Luna / 2003 Chrome / 2006 Aero）
//   3. 2026 轨道气象 & 量子信号波形（Canvas 实时脉冲波）
//   4. 机主最新日志速览卡（读取 posts/index.json，点击直达文章）
// 显示 / 隐藏偏好持久化到 localStorage（btf_future_widgets_visible）
// 依赖：state.js（不直接依赖 wm / theme，通过注入回调操作）
// ============================================================

import { state, on } from './state.js';

const STORAGE_KEY = 'btf_future_widgets_visible';
const MOBILE_QUERY = '(max-width: 768px)';
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const WAVE_PALETTES = {
  luna: { a: '#5fe4ff', b: '#3f8cff', c: '#dcf7ff' },
  chrome: { a: '#8fe0ff', b: '#8a7dff', c: '#eef5ff' },
  aero: { a: '#6ff4e4', b: '#3bb9ff', c: '#e6fffb' },
};

function readVisiblePref() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return true;
    return raw !== '0';
  } catch {
    return true;
  }
}

function writeVisiblePref(visible) {
  try {
    localStorage.setItem(STORAGE_KEY, visible ? '1' : '0');
  } catch { /* 隐私模式等场景忽略 */ }
}

function hexToRgba(hex, alpha) {
  const value = String(hex || '').replace('#', '').trim();
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num) || full.length !== 6) return `rgba(95, 228, 255, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildClockTicks() {
  let markup = '';
  for (let i = 0; i < 60; i += 1) {
    const major = i % 5 === 0;
    const inner = major ? 62 : 68.5;
    const outer = 73.5;
    const width = major ? 2.1 : 1;
    markup += `<line class="wg-tick${major ? ' wg-tick--major' : ''}" x1="100" y1="${100 - outer}" x2="100" y2="${100 - inner}" stroke-width="${width}" transform="rotate(${i * 6} 100 100)"/>`;
  }
  return markup;
}

export function createWidgets({ openApp = () => {}, setTheme = () => false, playSound = () => {} } = {}) {
  const container = document.getElementById('desktop-widgets');
  if (!container) throw new Error('[widgets] 找不到 #desktop-widgets 容器');

  let visible = readVisiblePref();
  let waveCtx = null;
  let waveW = 0;
  let waveH = 0;
  let waveDpr = 1;
  let rafId = 0;
  let lastNow = 0;
  let elapsed = 0;
  let lastDateKey = '';
  let latestPost = null;
  let destroyed = false;
  let wavePalette = WAVE_PALETTES[state.theme] || WAVE_PALETTES.luna;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMq = window.matchMedia(MOBILE_QUERY);

  // ---------- DOM 骨架 ----------

  container.innerHTML = `
    <div class="wg-stack">
      <section class="wg-card wg-clock" aria-label="发光轨道时钟">
        <div class="wg-head">
          <span class="wg-kicker"><span class="wg-live-dot" aria-hidden="true"></span>ORBIT CLOCK</span>
          <span class="wg-year">2026</span>
        </div>
        <div class="wg-clock-wrap">
          <svg class="wg-clock-svg" viewBox="0 0 200 200" role="img" aria-label="实时轨道时钟">
            <defs>
              <radialGradient id="wgDialGrad" cx=".38" cy=".3" r=".82">
                <stop offset="0" class="wg-stop-dial-a"/>
                <stop offset=".55" class="wg-stop-dial-b"/>
                <stop offset="1" class="wg-stop-dial-c"/>
              </radialGradient>
              <linearGradient id="wgBezelGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" class="wg-stop-bezel-a"/>
                <stop offset=".5" class="wg-stop-bezel-b"/>
                <stop offset="1" class="wg-stop-bezel-c"/>
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r="96" class="wg-clock-halo"/>
            <g transform="rotate(-24 100 100)">
              <ellipse cx="100" cy="100" rx="93" ry="35" class="wg-clock-orbit"/>
            </g>
            <circle cx="100" cy="100" r="88" class="wg-clock-bezel"/>
            <circle cx="100" cy="100" r="79" fill="url(#wgDialGrad)" class="wg-clock-dial"/>
            <circle cx="100" cy="100" r="72" class="wg-clock-inner-ring"/>
            <g class="wg-ticks">${buildClockTicks()}</g>
            <g class="wg-numerals">
              <text x="100" y="53" text-anchor="middle" dominant-baseline="central">12</text>
              <text x="148" y="100" text-anchor="middle" dominant-baseline="central">3</text>
              <text x="100" y="148" text-anchor="middle" dominant-baseline="central">6</text>
              <text x="52" y="100" text-anchor="middle" dominant-baseline="central">9</text>
            </g>
            <line class="wg-hand wg-hand-hour" x1="100" y1="109" x2="100" y2="61"/>
            <line class="wg-hand wg-hand-minute" x1="100" y1="112" x2="100" y2="43"/>
            <line class="wg-hand-glow wg-hand-second-glow" x1="100" y1="116" x2="100" y2="32"/>
            <line class="wg-hand wg-hand-second" x1="100" y1="116" x2="100" y2="32"/>
            <circle cx="100" cy="100" r="7.2" class="wg-pin-outer"/>
            <circle cx="100" cy="100" r="3.8" class="wg-pin-inner"/>
            <circle cx="100" cy="100" r="1.5" class="wg-pin-dot"/>
          </svg>
        </div>
        <div class="wg-clock-date">
          <span class="wg-date-main">2026 年 12 月 17 日</span>
          <span class="wg-date-sep" aria-hidden="true">·</span>
          <span class="wg-date-week">周四</span>
        </div>
      </section>

      <section class="wg-card wg-theme-switch" aria-label="时空视觉切换">
        <div class="wg-head">
          <span class="wg-title">时空视觉切换</span>
          <span class="wg-kicker">ONE-CLICK</span>
        </div>
        <div class="wg-theme-pill" role="group" aria-label="切换桌面主题">
          <button type="button" class="wg-theme-btn" data-wg-theme="luna" aria-pressed="false"><span class="wg-theme-year">2001</span> <span class="wg-theme-name">Luna</span></button>
          <button type="button" class="wg-theme-btn" data-wg-theme="chrome" aria-pressed="false"><span class="wg-theme-year">2003</span> <span class="wg-theme-name">Chrome</span></button>
          <button type="button" class="wg-theme-btn" data-wg-theme="aero" aria-pressed="false"><span class="wg-theme-year">2006</span> <span class="wg-theme-name">Aero</span></button>
        </div>
      </section>

      <section class="wg-card wg-weather" aria-label="2026 轨道气象与量子信号">
        <div class="wg-head">
          <span class="wg-title">2026 轨道气象</span>
          <span class="wg-quantum"><span class="wg-quantum-dot" aria-hidden="true"></span>量子信号</span>
        </div>
        <canvas class="wg-wave-canvas" width="220" height="44" aria-hidden="true"></canvas>
        <p class="wg-weather-line">晴 · 空中高架能见度 100% · 反重力风速 2 级</p>
      </section>

      <section class="wg-card wg-post" aria-label="机主最新日志">
        <div class="wg-head">
          <span class="wg-title">机主最新日志</span>
          <span class="wg-post-glyph" aria-hidden="true">↗</span>
        </div>
        <button type="button" class="wg-post-card" disabled>
          <span class="wg-post-meta"><span class="wg-post-cat">最新</span><span class="wg-post-date">2026</span></span>
          <span class="wg-post-title">正在读取日志索引…</span>
        </button>
      </section>
    </div>
  `;

  const clockEl = container.querySelector('.wg-clock');
  const hourHand = container.querySelector('.wg-hand-hour');
  const minuteHand = container.querySelector('.wg-hand-minute');
  const secondHand = container.querySelector('.wg-hand-second');
  const secondGlow = container.querySelector('.wg-hand-second-glow');
  const dateMainEl = container.querySelector('.wg-date-main');
  const dateWeekEl = container.querySelector('.wg-date-week');
  const themeBtns = [...container.querySelectorAll('.wg-theme-btn')];
  const waveCanvas = container.querySelector('.wg-wave-canvas');
  const postBtn = container.querySelector('.wg-post-card');
  const postCatEl = container.querySelector('.wg-post-cat');
  const postDateEl = container.querySelector('.wg-post-date');
  const postTitleEl = container.querySelector('.wg-post-title');
  if (waveCanvas) waveCtx = waveCanvas.getContext('2d');

  // ---------- 显示 / 隐藏（localStorage 持久化 + 移动端 CSS 自动隐藏） ----------

  function applyVisibility() {
    container.hidden = !visible;
    container.classList.toggle('is-widgets-hidden', !visible);
    container.setAttribute('aria-hidden', visible ? 'false' : 'true');
    if (!visible) {
      lastNow = 0;
    } else {
      resizeWave();
      if (waveW) drawWave(elapsed);
      updateClock();
    }
  }

  function setVisible(next) {
    visible = Boolean(next);
    applyVisibility();
    writeVisiblePref(visible);
    return visible;
  }

  function toggle() {
    return setVisible(!visible);
  }

  // ---------- 1. 时钟 ----------

  function formatDate(now) {
    // 概念机时钟永远停在 2026 年（与任务栏时钟一致）
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekday = WEEKDAYS[new Date(2026, now.getMonth(), now.getDate()).getDay()];
    return { main: `2026 年 ${month} 月 ${day} 日`, week: weekday, key: `${month}-${day}` };
  }

  function updateClock(nowMs = Date.now()) {
    const date = new Date(nowMs);
    const ms = reducedMotion.matches ? 0 : date.getMilliseconds();
    const sec = date.getSeconds() + ms / 1000;
    const min = date.getMinutes() + sec / 60;
    const hour = (date.getHours() % 12) + min / 60;
    const secDeg = (sec * 6).toFixed(2);
    const minDeg = (min * 6).toFixed(2);
    const hourDeg = (hour * 30).toFixed(2);
    secondHand.setAttribute('transform', `rotate(${secDeg} 100 100)`);
    secondGlow.setAttribute('transform', `rotate(${secDeg} 100 100)`);
    minuteHand.setAttribute('transform', `rotate(${minDeg} 100 100)`);
    hourHand.setAttribute('transform', `rotate(${hourDeg} 100 100)`);
    const info = formatDate(date);
    if (info.key !== lastDateKey) {
      lastDateKey = info.key;
      dateMainEl.textContent = info.main;
      dateWeekEl.textContent = info.week;
      clockEl.dataset.date = info.key;
    }
  }

  // ---------- 2. 主题切换胶囊 ----------

  function syncThemeButtons() {
    for (const btn of themeBtns) {
      const active = btn.dataset.wgTheme === state.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    container.dataset.theme = state.theme;
    wavePalette = WAVE_PALETTES[state.theme] || WAVE_PALETTES.luna;
  }

  function onThemeButtonClick(event) {
    const btn = event.currentTarget;
    const themeId = btn.dataset.wgTheme;
    if (!themeId) return;
    setTheme(themeId);
  }

  for (const btn of themeBtns) btn.addEventListener('click', onThemeButtonClick);

  // ---------- 3. 轨道气象 · 量子信号波形 ----------

  function resizeWave() {
    if (!waveCanvas || !waveCtx) return false;
    const rect = waveCanvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 2 || h < 2) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === waveW && h === waveH && dpr === waveDpr) return true;
    waveW = w;
    waveH = h;
    waveDpr = dpr;
    waveCanvas.width = Math.round(w * dpr);
    waveCanvas.height = Math.round(h * dpr);
    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function waveY(x, t, { amp, freq, speed, phase, base }) {
    return base
      + Math.sin(x * freq + t * speed + phase) * amp
      + Math.sin(x * freq * 1.9 - t * speed * 0.62 + phase * 1.4) * amp * 0.3;
  }

  function drawWaveLayer(t, opts) {
    const ctx = waveCtx;
    const { color, fillAlpha, width, alpha, glow, fill = true } = opts;
    const points = [];
    for (let x = 0; x <= waveW; x += 2) points.push([x, waveY(x, t, opts)]);
    if (fill) {
      const grad = ctx.createLinearGradient(0, 0, 0, waveH);
      grad.addColorStop(0, hexToRgba(color, fillAlpha));
      grad.addColorStop(1, hexToRgba(color, 0));
      ctx.beginPath();
      ctx.moveTo(0, waveH);
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.lineTo(waveW, waveH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.save();
    ctx.beginPath();
    points.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (glow) {
      ctx.shadowColor = hexToRgba(color, 0.85);
      ctx.shadowBlur = 8;
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawWave(t) {
    if (!waveCtx || !waveW || !waveH) return;
    const ctx = waveCtx;
    const p = wavePalette;
    const base = waveH * 0.56;
    ctx.setTransform(waveDpr, 0, 0, waveDpr, 0, 0);
    ctx.clearRect(0, 0, waveW, waveH);

    // 中线参考刻度
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 235, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(0, base + 0.5);
    ctx.lineTo(waveW, base + 0.5);
    ctx.stroke();
    ctx.restore();

    drawWaveLayer(t, { color: p.b, fillAlpha: 0.12, width: 1.2, alpha: 0.55, amp: 7, freq: 0.046, speed: 1.15, phase: 2.2, base: base + 3 });
    drawWaveLayer(t, { color: p.a, fillAlpha: 0.26, width: 1.8, alpha: 0.95, glow: true, amp: 9, freq: 0.036, speed: 1.75, phase: 0, base });
    drawWaveLayer(t, { color: p.c, fillAlpha: 0.05, width: 1, alpha: 0.55, fill: false, amp: 4, freq: 0.068, speed: 2.35, phase: 1.2, base: base - 1 });

    // 沿主波形移动的量子脉冲点
    const px = ((t * 26) % (waveW + 24)) - 12;
    const clampedX = Math.max(0, Math.min(waveW, px));
    const py = waveY(clampedX, t, { amp: 9, freq: 0.036, speed: 1.75, phase: 0, base });
    ctx.save();
    ctx.beginPath();
    ctx.arc(clampedX, py, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = p.a;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.restore();
  }

  // ---------- 4. 机主最新日志速览卡 ----------

  async function loadLatestPost() {
    try {
      const res = await fetch('posts/index.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const latest = data && Array.isArray(data.posts) ? data.posts[0] : null;
      if (!latest || typeof latest.slug !== 'string' || !latest.slug) throw new Error('文章索引为空');
      latestPost = {
        slug: latest.slug,
        title: latest.title || '未命名日志',
        date: latest.date || '2026',
        category: latest.category || '日志',
      };
      postCatEl.textContent = latestPost.category;
      postDateEl.textContent = latestPost.date;
      postTitleEl.textContent = latestPost.title;
      postBtn.disabled = false;
      postBtn.dataset.slug = latestPost.slug;
      postBtn.title = `打开最新日志：${latestPost.title}`;
      postBtn.setAttribute('aria-label', `打开机主最新日志：${latestPost.title}`);
    } catch {
      latestPost = null;
      postCatEl.textContent = '日志';
      postDateEl.textContent = '2026';
      postTitleEl.textContent = '日志索引暂时离线';
      postBtn.disabled = true;
    }
  }

  postBtn.addEventListener('click', () => {
    if (!latestPost) return;
    playSound('click');
    openApp('blog', { slug: latestPost.slug });
  });

  // ---------- 主循环（隐藏 / 移动端 / 关机时暂停绘制） ----------

  function isActive() {
    return !destroyed
      && visible
      && !container.hidden
      && !mobileMq.matches
      && !document.hidden
      && state.booted
      && !state.shuttingDown;
  }

  function frame(now) {
    if (destroyed) return;
    rafId = requestAnimationFrame(frame);
    if (!isActive()) {
      lastNow = 0;
      return;
    }
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    if (!reducedMotion.matches) elapsed += dt;
    updateClock();
    if (resizeWave()) drawWave(elapsed);
  }

  function handleResize() {
    if (!visible) return;
    if (resizeWave()) drawWave(elapsed);
  }

  function handleVisibilityChange() {
    if (document.hidden) lastNow = 0;
  }

  function handleThemeChange() {
    syncThemeButtons();
  }

  window.addEventListener('resize', handleResize);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  const offTheme = on('themechange', handleThemeChange);
  const offBoot = on('bootstate', () => {
    if (state.booted) {
      resizeWave();
      updateClock();
    }
  });

  // ---------- 初始化 ----------

  applyVisibility();
  syncThemeButtons();
  updateClock();
  resizeWave();
  drawWave(0);
  loadLatestPost();
  rafId = requestAnimationFrame(frame);

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    offTheme?.();
    offBoot?.();
    for (const btn of themeBtns) btn.removeEventListener('click', onThemeButtonClick);
  }

  return {
    isVisible: () => visible,
    setVisible,
    toggle,
    destroy,
    refreshPost: loadLatestPost,
  };
}
