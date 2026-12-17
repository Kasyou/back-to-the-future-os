// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/about.js
// 关于本机：系统属性小窗口（版本、虚构硬件规格、当前机主 About Me、版权说明）
// 机主信息读取 data/profile.js（只改 profile.js 即可全站更新）
// 依赖：data/profile.js（通过 ctx 调用系统能力）
// ============================================================

import profile from '../../data/profile.js';

function escapeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeExternal(url) {
  const value = String(url ?? '').trim();
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
  return '#';
}

function buildOwnerHtml() {
  const nickname = escapeText(profile.nickname || 'Jamie');
  const signature = escapeText(profile.signature || '');
  const avatar = escapeText(profile.avatar || 'assets/icons/avatar-default.svg');
  const paragraphs = String(profile.about || '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => `<p class="ab-owner-bio">${escapeText(part).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const socials = (Array.isArray(profile.socials) ? profile.socials : [])
    .map((item) => {
      const url = escapeText(safeExternal(item.url));
      const blank = /^https?:/i.test(String(item.url || '')) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="ab-owner-link" href="${url}"${blank}>${escapeText(item.label || 'Link')}</a>`;
    })
    .join('');
  const portfolioRaw = String(profile.portfolioUrl || '').trim();
  const portfolioHref = /^https?:\/\//i.test(portfolioRaw) ? escapeText(portfolioRaw) : '';
  const portfolioTitle = escapeText(profile.portfolioTitle || '我的作品站');
  const portfolioLink = portfolioHref
    ? `<a class="ab-owner-link ab-owner-portfolio" href="${portfolioHref}" target="_blank" rel="noopener noreferrer" title="在新标签打开个人作品站">${portfolioTitle} ↗</a>`
    : '';

  return `
    <section class="ab-section ab-owner" aria-label="当前机主 About Me">
      <h3 class="ab-section-title">当前机主 · About Me</h3>
      <div class="ab-owner-head">
        <img class="ab-owner-avatar" src="${avatar}" alt="${nickname} 的头像" loading="lazy" decoding="async" draggable="false">
        <div class="ab-owner-id">
          <b class="ab-owner-name">${nickname}</b>
          <span class="ab-owner-sign">${signature}</span>
          <div class="ab-owner-links">
            ${socials}
            ${portfolioLink}
            <button type="button" class="os-btn ab-owner-blog">阅读我的日志 →</button>
          </div>
        </div>
      </div>
      ${paragraphs}
    </section>
  `;
}

// 版本号连点彩蛋：连续点击 5 次触发时空悖论蓝屏
const VERSION_CLICK_RESET_MS = 1300;
let versionClickCount = 0;
let versionClickTimer = 0;

function resetVersionClicks() {
  versionClickCount = 0;
  if (versionClickTimer) {
    window.clearTimeout(versionClickTimer);
    versionClickTimer = 0;
  }
}

export const app = {
  id: 'about',
  title: '关于本机',
  shortTitle: '关于本机',
  subtitle: '2003 设计 · 2026 运行',
  icon: 'assets/icons/about.svg',
  desktop: false,
  startMenu: 'right',
  defaultSize: { width: 460, height: 380 },
  minSize: { width: 340, height: 300 },

  mount(container, ctx) {
    const root = document.createElement('div');
    root.className = 'app-root ab-app';
    root.innerHTML = `
      <header class="ab-head">
        <img class="ab-logo" src="assets/icons/start.svg" alt="" draggable="false">
        <div class="ab-head-text">
          <h2 class="ab-title">BackToTheFuture OS</h2>
          <p class="ab-version">Version 2003 (Build 2026.12)</p>
          <p class="ab-tagline">2003 设计 · 2026 运行 · 回到过去我们想象中的未来</p>
        </div>
      </header>
      <div class="ab-scroll">
        <section class="ab-section">
          <h3 class="ab-section-title">系统规格（虚构硬件）</h3>
          <dl class="ab-specs">
            <div class="ab-spec"><dt>处理器</dt><dd>量子光核处理器 12.8 THz</dd></div>
            <div class="ab-spec"><dt>显存</dt><dd>全息显存 64 GB</dd></div>
            <div class="ab-spec"><dt>时间同步基准</dt><dd>2003 → 2026</dd></div>
            <div class="ab-spec"><dt>现实校验模块</dt><dd>已接入（TimeCheck 2026）</dd></div>
            <div class="ab-spec"><dt>量子网络</dt><dd>已连接 · 延迟 0.3 纳秒</dd></div>
            <div class="ab-spec"><dt>预装未来程序</dt><dd>14 个（含「我的日志」「千禧随身听 2003」「全息通讯 2003」「2003 未来展厅」等）</dd></div>
            <div class="ab-spec"><dt>运行环境</dt><dd>现代浏览器 · 原生 HTML / CSS / ES Modules · 零依赖</dd></div>
          </dl>
        </section>
        ${buildOwnerHtml()}
        <section class="ab-section">
          <h3 class="ab-section-title">版权与制作说明</h3>
          <p class="ab-copy">BackToTheFuture OS 2026 是一个原创概念作品：把网站做成一台 2003 年展出、号称专为 2026 年准备的未来概念机。界面、图标、壁纸、音效均为原创绘制、生成或实时合成，零第三方版权素材；不使用任何微软原版图像、图标、声音或商标。</p>
        </section>
      </div>
      <div class="ab-actions">
        <button type="button" class="os-btn os-btn--primary ab-open-tc">打开 TimeCheck 2026</button>
        <button type="button" class="os-btn ab-open-display">显示属性</button>
        <button type="button" class="os-btn ab-ok">确定</button>
      </div>
    `;

    root.querySelector('.ab-open-tc').addEventListener('click', () => {
      ctx.playSound('click');
      ctx.openApp('timecheck');
    });
    root.querySelector('.ab-open-display').addEventListener('click', () => {
      ctx.playSound('click');
      ctx.openApp('display');
    });
    root.querySelector('.ab-ok').addEventListener('click', () => {
      ctx.playSound('click');
      ctx.closeSelf();
    });
    root.querySelector('.ab-owner-blog').addEventListener('click', () => {
      ctx.playSound('click');
      ctx.openApp('blog');
    });

    // 连续点击版本号 5 次 → 时空悖论蓝屏彩蛋
    resetVersionClicks();
    const versionEl = root.querySelector('.ab-version');
    if (versionEl) {
      versionEl.addEventListener('click', () => {
        versionClickCount += 1;
        if (versionClickTimer) {
          window.clearTimeout(versionClickTimer);
          versionClickTimer = 0;
        }
        if (versionClickCount >= 5) {
          resetVersionClicks();
          if (typeof ctx.triggerBsod === 'function') ctx.triggerBsod();
          return;
        }
        versionClickTimer = window.setTimeout(() => {
          versionClickCount = 0;
          versionClickTimer = 0;
        }, VERSION_CLICK_RESET_MS);
      });
    }

    container.appendChild(root);
  },

  unmount(container) {
    resetVersionClicks();
    container.replaceChildren();
  },
};
