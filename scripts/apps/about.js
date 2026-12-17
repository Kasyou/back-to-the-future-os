// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/about.js
// 关于本机：系统属性小窗口（版本、虚构硬件规格、版权与制作说明）
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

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
            <div class="ab-spec"><dt>预装未来程序</dt><dd>8 个（v1 概念版）</dd></div>
            <div class="ab-spec"><dt>运行环境</dt><dd>现代浏览器 · 原生 HTML / CSS / ES Modules · 零依赖</dd></div>
          </dl>
        </section>
        <section class="ab-section">
          <h3 class="ab-section-title">版权与制作说明</h3>
          <p class="ab-copy">BackToTheFuture OS 2026 是一个原创概念作品：把网站做成一台 2003 年展出、号称专为 2026 年准备的未来概念机。界面、图标、壁纸、音效均为原创绘制、生成或实时合成，零第三方版权素材；不使用任何微软原版图像、图标、声音或商标。</p>
        </section>
      </div>
      <div class="ab-actions">
        <button type="button" class="os-btn os-btn--primary ab-open-tc">打开 TimeCheck 2026</button>
        <button type="button" class="os-btn ab-open-display">显示属性</button>
        <button type="button" class="os-btn ab-close">关闭</button>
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
    root.querySelector('.ab-close').addEventListener('click', () => {
      ctx.playSound('click');
      ctx.closeSelf();
    });

    container.appendChild(root);
  },

  unmount(container) {
    container.replaceChildren();
  },
};
