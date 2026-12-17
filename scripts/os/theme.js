// ============================================================
// BackToTheFuture OS 2026 — scripts/os/theme.js
// 主题切换（data-theme 绑定）、壁纸预加载、Canvas 轻量动态叠加层
// 依赖：state.js
// ============================================================

import { state, emit } from './state.js';

export const THEMES = [
  {
    id: 'luna',
    name: 'Luna 2001',
    year: '2001',
    tagline: '经典蓝天草坡 · XP 蓝',
    description: '晴空草坡、悬浮生态城与翠绿开始按钮。2001 年出厂预设，负责怀旧的「真」。',
    wallpaper: 'assets/wallpapers/luna.jpg',
    fallback: '#2b6ed5',
    swatches: ['#245edb', '#3cb44a', '#ece9d8'],
  },
  {
    id: 'chrome',
    name: 'Chrome 2003',
    year: '2003',
    tagline: 'Y2K 液态铬金属 · 靛蓝银',
    description: '液态铬金属流线、轨道都市与靛蓝银光泽。Y2K 时代对未来程序的主视觉。',
    wallpaper: 'assets/wallpapers/chrome.jpg',
    fallback: '#0f1d45',
    swatches: ['#4c6ef5', '#b44cff', '#e6f1ff'],
  },
  {
    id: 'aero',
    name: 'Aero 2006',
    year: '2006',
    tagline: 'Frutiger Aero 毛玻璃 · 碧水绿叶',
    description: '碧水、绿叶、通透气泡与生态穹顶。毛玻璃质感，生态乌托邦的梦。',
    wallpaper: 'assets/wallpapers/aero.jpg',
    fallback: '#0c7da3',
    swatches: ['#0fa3b1', '#7fe0c3', '#e6f7ff'],
  },
];

export function getThemeMeta(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES[0];
}

export function isValidTheme(id) {
  return THEMES.some((theme) => theme.id === id);
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export function createThemeManager({ canvas } = {}) {
  const ctx = canvas ? canvas.getContext('2d') : null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let activeFx = '';
  let elapsed = 0;
  let lastTime = 0;
  let rafId = 0;

  /**
   * 壁纸按需加载：只把当前激活主题的壁纸 URL 写入 --os-wallpaper，
   * 首屏不会预加载其余两套主题壁纸；切换主题时再动态应用对应 URL。
   */
  function applyWallpaper(themeId) {
    const meta = getThemeMeta(themeId);
    const url = new URL(meta.wallpaper, document.baseURI).href;
    document.documentElement.style.setProperty('--os-wallpaper', `url("${url}")`);
  }

  // ---------- 粒子 ----------

  function seedParticles(themeId) {
    activeFx = themeId;
    particles = [];
    if (!width || !height) return;

    if (themeId === 'luna') {
      for (let i = 0; i < 11; i += 1) {
        particles.push({
          kind: 'bubble',
          x: rand(0, width),
          y: rand(0, height),
          r: rand(5, 20),
          vx: rand(5, 13),
          vy: rand(-11, -4),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.14, 0.32),
        });
      }
      for (let i = 0; i < 6; i += 1) {
        particles.push({
          kind: 'trail',
          x: rand(-width * 0.1, width),
          y: rand(height * 0.04, height * 0.52),
          len: rand(55, 125),
          speed: rand(95, 165),
          angle: rand(-0.24, -0.1),
          alpha: rand(0.28, 0.52),
        });
      }
    } else if (themeId === 'chrome') {
      const hues = [190, 210, 265];
      for (let i = 0; i < 18; i += 1) {
        particles.push({
          kind: 'spark',
          x: rand(0, width),
          y: rand(0, height),
          size: rand(2.4, 6.8),
          phase: rand(0, Math.PI * 2),
          twinkle: rand(1.1, 2.4),
          vx: rand(3, 9),
          vy: rand(-6, -2),
          hue: hues[i % hues.length],
        });
      }
    } else {
      for (let i = 0; i < 20; i += 1) {
        particles.push({
          kind: 'abubble',
          baseX: rand(0, width),
          x: rand(0, width),
          y: rand(-height * 0.1, height),
          r: rand(6, 26),
          vy: rand(10, 26),
          sway: rand(8, 22),
          phase: rand(0, Math.PI * 2),
          hue: rand(150, 320),
        });
      }
    }
  }

  // ---------- 各主题绘制 ----------

  function drawLuna(dt) {
    for (const p of particles) {
      if (p.kind === 'bubble') {
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(elapsed * 0.9 + p.phase) * 0.12;
        if (p.x - p.r > width + 10 || p.y + p.r < -10) {
          p.x = -p.r - rand(0, 40);
          p.y = rand(height * 0.35, height + p.r);
        }
        const grad = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.1, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(255,255,255,${p.alpha * 1.5})`);
        grad.addColorStop(0.45, `rgba(200,240,255,${p.alpha * 0.4})`);
        grad.addColorStop(1, `rgba(160,220,255,${p.alpha * 0.08})`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(255,255,255,${p.alpha + 0.08})`;
        ctx.stroke();
      } else {
        const cos = Math.cos(p.angle);
        const sin = Math.sin(p.angle);
        p.x += p.speed * cos * dt;
        p.y += p.speed * sin * dt;
        const tailX = p.x - cos * p.len;
        const tailY = p.y - sin * p.len;
        if (tailX > width + 20) {
          p.x = -rand(10, 120);
          p.y = rand(height * 0.04, height * 0.52);
        }
        const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.7, `rgba(255,255,255,${p.alpha * 0.65})`);
        grad.addColorStop(1, `rgba(255,255,255,${p.alpha})`);
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }

  function drawChrome(dt) {
    // 全息网格微光
    ctx.save();
    ctx.strokeStyle = 'rgba(130,180,255,0.055)';
    ctx.lineWidth = 1;
    const grid = 86;
    const offset = (elapsed * 9) % grid;
    for (let x = -grid + offset; x < width + grid; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, height * 0.45);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = height * 0.45 + offset; y < height; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    // 扫描光带
    const scanY = ((elapsed * 30) % (height + 180)) - 90;
    const band = ctx.createLinearGradient(0, scanY - 50, 0, scanY + 50);
    band.addColorStop(0, 'rgba(110,190,255,0)');
    band.addColorStop(0.5, 'rgba(130,205,255,0.13)');
    band.addColorStop(1, 'rgba(110,190,255,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, scanY - 50, width, 100);
    ctx.fillStyle = 'rgba(170,225,255,0.2)';
    ctx.fillRect(0, scanY, width, 1);

    // 星芒微粒
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x > width + 12) p.x = -12;
      if (p.y < -12) p.y = height + 12;
      const twinkle = 0.4 + 0.45 * Math.sin(elapsed * p.twinkle + p.phase);
      const s = p.size;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.phase * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.22, -s * 0.22);
      ctx.lineTo(s, 0);
      ctx.lineTo(s * 0.22, s * 0.22);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.22, s * 0.22);
      ctx.lineTo(-s, 0);
      ctx.lineTo(-s * 0.22, -s * 0.22);
      ctx.closePath();
      ctx.fillStyle = `hsla(${p.hue}, 100%, 88%, ${twinkle})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + twinkle * 0.4})`;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAero(dt) {
    for (const p of particles) {
      p.y -= p.vy * dt;
      p.x = p.baseX + Math.sin(elapsed * 0.8 + p.phase) * p.sway;
      if (p.y + p.r < -12) {
        p.baseX = rand(0, width);
        p.x = p.baseX;
        p.y = height + p.r + rand(0, 70);
        p.r = rand(6, 26);
        p.hue = rand(150, 320);
      }
      const hue = p.hue;
      const grad = ctx.createRadialGradient(p.x - p.r * 0.32, p.y - p.r * 0.32, p.r * 0.08, p.x, p.y, p.r);
      grad.addColorStop(0, 'rgba(255,255,255,0.55)');
      grad.addColorStop(0.22, `hsla(${hue}, 95%, 78%, 0.16)`);
      grad.addColorStop(0.68, `hsla(${hue + 45}, 90%, 68%, 0.09)`);
      grad.addColorStop(0.92, `hsla(${hue + 85}, 95%, 80%, 0.3)`);
      grad.addColorStop(1, `hsla(${hue + 95}, 100%, 90%, 0.5)`);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `hsla(${hue}, 100%, 92%, 0.5)`;
      ctx.stroke();
      // 高光弧
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.72, Math.PI * 1.08, Math.PI * 1.42);
      ctx.strokeStyle = 'rgba(255,255,255,0.78)';
      ctx.lineWidth = Math.max(1.2, p.r * 0.085);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // ---------- 主循环 ----------

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    if (!ctx || !width || !height || reducedMotion.matches) return;
    if (!particles.length) seedParticles(activeFx || state.theme);
    elapsed += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (activeFx === 'luna') drawLuna(dt);
    else if (activeFx === 'chrome') drawChrome(dt);
    else if (activeFx === 'aero') drawAero(dt);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(0, Math.round(rect.width));
    height = Math.max(0, Math.round(rect.height));
    if (!width || !height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 视口尺寸变化后按新尺寸重新播撒粒子
    seedParticles(activeFx || state.theme);
  }

  // ---------- 主题应用 ----------

  function applyTheme(themeId, { silent = false } = {}) {
    if (!isValidTheme(themeId)) return false;
    const changed = state.theme !== themeId;
    document.documentElement.dataset.theme = themeId;
    state.theme = themeId;
    applyWallpaper(themeId);
    if (changed || activeFx !== themeId) {
      seedParticles(themeId);
    }
    if (!silent) {
      emit('themechange', { theme: themeId });
    }
    return true;
  }

  function setTheme(themeId, options = {}) {
    if (!isValidTheme(themeId)) return false;
    if (state.theme === themeId) return true;
    return applyTheme(themeId, options);
  }

  /** 桌面重新可见（开机完成 / 窗口尺寸变化）后刷新画布尺寸 */
  function refresh() {
    resize();
  }

  function destroy() {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  }

  // 初始化：仅加载当前激活主题的壁纸
  document.documentElement.dataset.theme = state.theme;
  applyWallpaper(state.theme);
  window.addEventListener('resize', resize);
  resize();
  seedParticles(state.theme);
  rafId = requestAnimationFrame(frame);

  return {
    THEMES,
    getTheme: () => state.theme,
    getThemeMeta,
    applyTheme,
    setTheme,
    refresh,
    resize,
    destroy,
    getParticleCount: () => particles.length,
    getFxTheme: () => activeFx,
  };
}
