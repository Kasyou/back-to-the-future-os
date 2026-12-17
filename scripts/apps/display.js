// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/display.js
// 显示属性：模拟显示器预览框 + 三套主题单选列表（点击立即预览切换）
// + 确定 / 取消 / 应用；直接同步全局主题
// 依赖：无（通过 ctx.setTheme / ctx.getTheme 与系统交互）
// ============================================================

const THEME_OPTIONS = [
  {
    id: 'luna',
    name: 'Luna 2001',
    year: '2001',
    tagline: '经典蓝天草坡 · XP 蓝',
    description: '晴空草坡、浮空生态城与翠绿开始按钮。2001 年出厂预设，负责怀旧的「真」。',
    wallpaper: 'assets/wallpapers/luna.jpg',
    fallback: '#2b6ed5',
    swatches: ['#245edb', '#3cb44a', '#ece9d8'],
  },
  {
    id: 'chrome',
    name: 'Chrome 2003',
    year: '2003',
    tagline: 'Y2K 液态铬金属 · 靛蓝银',
    description: '液态铬金属流线、轨道都市与靛蓝银光泽，未来程序的主视觉。',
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
    fallback: '#0c8fb5',
    swatches: ['#0fa3b1', '#7fe0c3', '#e6f7ff'],
  },
];

function getMeta(id) {
  return THEME_OPTIONS.find((theme) => theme.id === id) || THEME_OPTIONS[0];
}

export const app = {
  id: 'display',
  title: '显示属性',
  shortTitle: '显示属性',
  subtitle: '三套主题与壁纸预览',
  icon: 'assets/icons/display.svg',
  desktop: false,
  startMenu: 'right',
  defaultSize: { width: 520, height: 440 },
  minSize: { width: 380, height: 320 },

  mount(container, ctx) {
    const initialTheme = ctx.getTheme();
    let selected = initialTheme;

    const root = document.createElement('div');
    root.className = 'app-root dp-app';
    root.innerHTML = `
      <div class="dp-scroll">
      <div class="dp-preview" aria-hidden="true">
        <div class="dp-monitor">
          <div class="dp-screen" id="dp-screen">
            <div class="dp-mini-window">
              <div class="dp-mini-titlebar"><span></span><span class="dp-mini-dots"><i></i><i></i><i></i></span></div>
              <div class="dp-mini-body"><i></i><i></i><i></i></div>
            </div>
            <div class="dp-mini-taskbar"><i></i><i></i></div>
          </div>
          <div class="dp-monitor-chin"><span class="dp-monitor-led"></span><span>FUTUREVISION 17" · 全息显像管</span></div>
        </div>
        <div class="dp-monitor-stand"></div>
        <div class="dp-monitor-base"></div>
      </div>
      <div class="dp-caption" id="dp-caption"></div>
      <div class="dp-options" role="radiogroup" aria-label="桌面主题">
        ${THEME_OPTIONS.map((theme) => `
          <label class="dp-option" data-theme-id="${theme.id}">
            <input class="dp-radio" type="radio" name="dp-theme" value="${theme.id}">
            <span class="dp-option-text">
              <span class="dp-option-name">${theme.name} <em>${theme.year}</em></span>
              <span class="dp-option-tagline">${theme.tagline}</span>
              <span class="dp-option-desc">${theme.description}</span>
            </span>
            <span class="dp-swatches" aria-hidden="true">
              ${theme.swatches.map((color) => `<i style="background:${color}"></i>`).join('')}
            </span>
          </label>
        `).join('')}
      </div>
      </div>
      <div class="dp-actions">
        <button type="button" class="os-btn os-btn--primary dp-ok">确定</button>
        <button type="button" class="os-btn dp-cancel">取消</button>
        <button type="button" class="os-btn dp-apply">应用</button>
      </div>
    `;

    const screenEl = root.querySelector('#dp-screen');
    const captionEl = root.querySelector('#dp-caption');
    const options = [...root.querySelectorAll('.dp-option')];
    const radios = [...root.querySelectorAll('.dp-radio')];

    function syncUi(themeId) {
      const meta = getMeta(themeId);
      selected = meta.id;
      screenEl.style.backgroundColor = meta.fallback;
      screenEl.style.backgroundImage = `url("${meta.wallpaper}")`;
      captionEl.innerHTML = `预览：<b>${meta.name}</b> · ${meta.tagline} · 当前生效：<b>${getMeta(ctx.getTheme()).name}</b>`;
      options.forEach((label) => {
        const active = label.dataset.themeId === meta.id;
        label.classList.toggle('is-selected', active);
      });
      radios.forEach((radio) => {
        radio.checked = radio.value === meta.id;
      });
    }

    function selectTheme(themeId) {
      const meta = getMeta(themeId);
      if (meta.id === selected) return;
      ctx.playSound('click');
      ctx.setTheme(meta.id);
      syncUi(meta.id);
    }

    function applyTheme() {
      ctx.playSound('click');
      const meta = getMeta(selected);
      if (ctx.getTheme() !== meta.id) {
        ctx.setTheme(meta.id);
      }
      syncUi(meta.id);
      ctx.showToast(`显示设置已应用：${meta.name}`);
    }

    function confirmAndClose() {
      const meta = getMeta(selected);
      if (ctx.getTheme() !== meta.id) ctx.setTheme(meta.id);
      ctx.playSound('click');
      ctx.closeSelf();
    }

    function cancelAndClose() {
      if (ctx.getTheme() !== initialTheme) {
        ctx.setTheme(initialTheme);
      }
      ctx.playSound('click');
      ctx.closeSelf();
    }

    radios.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) selectTheme(radio.value);
      });
    });

    root.querySelector('.dp-apply').addEventListener('click', applyTheme);
    root.querySelector('.dp-ok').addEventListener('click', confirmAndClose);
    root.querySelector('.dp-cancel').addEventListener('click', cancelAndClose);

    // Esc = 取消：仅当显示属性是当前激活窗口、且没有系统对话框压在上面时生效
    const winEl = container.closest('.window');
    function onDocKeydown(event) {
      if (event.key !== 'Escape') return;
      if (!winEl || !winEl.classList.contains('is-active')) return;
      if (document.querySelector('.dialogs-layer .dialog-backdrop')) return;
      event.preventDefault();
      event.stopPropagation();
      cancelAndClose();
    }
    document.addEventListener('keydown', onDocKeydown, true);

    // 监听 <html data-theme> 变化（例如管家或外部 Agent 切换主题时保持单选同步）
    const observer = new MutationObserver(() => {
      const current = ctx.getTheme();
      if (current !== selected) syncUi(current);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    syncUi(initialTheme);
    container.appendChild(root);
    container.__dpCleanup = () => {
      observer.disconnect();
      document.removeEventListener('keydown', onDocKeydown, true);
    };
  },

  unmount(container) {
    if (typeof container.__dpCleanup === 'function') {
      container.__dpCleanup();
      delete container.__dpCleanup;
    }
    container.replaceChildren();
  },
};
