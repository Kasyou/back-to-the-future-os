// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/display.js
// 显示属性（经典 XP 双标签页属性窗）：
//   「主题与外观」：模拟显示器预览框 + 三套主题单选（点击立即预览切换）
//   「屏幕保护程序」：实时缩略预览 + 款式下拉（气泡 / 管道 / 星空 / 无）
//                    + 空闲等待时间（关闭 / 1 / 3 / 5 分钟）+ 立即预览
// + 确定 / 取消 / 应用；直接同步全局主题与屏保设置
// 依赖：无（通过 ctx.setTheme / ctx.getTheme / ctx.*Screensaver* 与系统交互）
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

const SAVER_OPTIONS = [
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

const WAIT_OPTIONS = [
  { value: 0, label: '关闭自动启动' },
  { value: 1, label: '1 分钟' },
  { value: 3, label: '3 分钟' },
  { value: 5, label: '5 分钟' },
];

function getMeta(id) {
  return THEME_OPTIONS.find((theme) => theme.id === id) || THEME_OPTIONS[0];
}

function getSaverMeta(id) {
  return SAVER_OPTIONS.find((item) => item.id === id) || SAVER_OPTIONS[0];
}

function buildMonitorHtml(screenId, withSaverCanvas = false) {
  return `
    <div class="dp-monitor">
      <div class="dp-screen" id="${screenId}">
        <div class="dp-mini-window">
          <div class="dp-mini-titlebar"><span></span><span class="dp-mini-dots"><i></i><i></i><i></i></span></div>
          <div class="dp-mini-body"><i></i><i></i><i></i></div>
        </div>
        <div class="dp-mini-taskbar"><i></i><i></i></div>
        ${withSaverCanvas ? '<canvas class="dp-saver-preview" id="dp-saver-preview" aria-label="屏幕保护程序实时预览" hidden></canvas>' : ''}
      </div>
      <div class="dp-monitor-chin"><span class="dp-monitor-led"></span><span>FUTUREVISION 17" · 全息显像管</span></div>
    </div>
    <div class="dp-monitor-stand"></div>
    <div class="dp-monitor-base"></div>
  `;
}

export const app = {
  id: 'display',
  title: '显示属性',
  shortTitle: '显示属性',
  subtitle: '主题外观与 3D 屏幕保护程序',
  icon: 'assets/icons/display.svg',
  desktop: false,
  startMenu: 'right',
  defaultSize: { width: 520, height: 440 },
  minSize: { width: 380, height: 320 },

  mount(container, ctx) {
    const initialTheme = ctx.getTheme();
    let selected = initialTheme;

    const rawSaver = typeof ctx.getScreensaverSettings === 'function' ? ctx.getScreensaverSettings() : {};
    const initialSaver = {
      id: SAVER_OPTIONS.some((item) => item.id === rawSaver.id) ? rawSaver.id : 'bubbles',
      wait: WAIT_OPTIONS.some((item) => item.value === Number(rawSaver.wait)) ? Number(rawSaver.wait) : 3,
    };
    let selectedSaver = initialSaver.id;
    let saverWait = initialSaver.wait;
    let activeTab = 'appearance';
    let previewCtrl = null;

    const root = document.createElement('div');
    root.className = 'app-root dp-app';
    root.dataset.tab = 'appearance';
    root.innerHTML = `
      <div class="dp-tabs" role="tablist" aria-label="显示属性分类">
        <button type="button" class="dp-tab is-active" id="dp-tab-appearance" role="tab" data-dp-tab="appearance" aria-selected="true" aria-controls="dp-panel-appearance">主题与外观</button>
        <button type="button" class="dp-tab" id="dp-tab-screensaver" role="tab" data-dp-tab="screensaver" aria-selected="false" aria-controls="dp-panel-screensaver" tabindex="-1">屏幕保护程序</button>
      </div>

      <div class="dp-panels">
        <section class="dp-tab-panel" id="dp-panel-appearance" role="tabpanel" aria-labelledby="dp-tab-appearance">
          <div class="dp-scroll">
            <div class="dp-preview" aria-hidden="true">
              ${buildMonitorHtml('dp-screen', false)}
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
        </section>

        <section class="dp-tab-panel" id="dp-panel-screensaver" role="tabpanel" aria-labelledby="dp-tab-screensaver" hidden>
          <div class="dp-scroll dp-saver-scroll">
            <div class="dp-preview dp-preview--saver">
              ${buildMonitorHtml('dp-saver-screen', true)}
            </div>
            <div class="dp-saver-form">
              <label class="dp-field">
                <span class="dp-field-label">屏幕保护程序(S)</span>
                <select class="os-select dp-saver-select" aria-label="屏幕保护程序款式">
                  ${SAVER_OPTIONS.map((item) => `<option value="${item.id}">${item.name}</option>`).join('')}
                </select>
              </label>
              <p class="dp-saver-desc" id="dp-saver-desc"></p>
              <label class="dp-field dp-field--wait">
                <span class="dp-field-label">等待(W)</span>
                <select class="os-select dp-saver-wait" aria-label="空闲自动启动等待时间">
                  ${WAIT_OPTIONS.map((item) => `<option value="${item.value}">${item.label}</option>`).join('')}
                </select>
              </label>
              <div class="dp-saver-row">
                <button type="button" class="os-btn dp-saver-preview-btn">立即预览</button>
                <span class="dp-saver-status" id="dp-saver-status" aria-live="polite"></span>
              </div>
              <p class="dp-saver-note">空闲到时会自动启动（开机 / 关机 / 蓝屏 / 专注阅读时不触发）。退出：移动鼠标超过 15px、点击或按任意键。</p>
            </div>
          </div>
        </section>
      </div>

      <div class="dp-actions">
        <button type="button" class="os-btn os-btn--primary dp-ok">确定</button>
        <button type="button" class="os-btn dp-cancel">取消</button>
        <button type="button" class="os-btn dp-apply">应用</button>
      </div>
    `;

    const tabs = [...root.querySelectorAll('.dp-tab')];
    const appearancePanel = root.querySelector('#dp-panel-appearance');
    const saverPanel = root.querySelector('#dp-panel-screensaver');
    const appearanceScreenEl = root.querySelector('#dp-screen');
    const saverScreenEl = root.querySelector('#dp-saver-screen');
    const captionEl = root.querySelector('#dp-caption');
    const options = [...root.querySelectorAll('.dp-option')];
    const radios = [...root.querySelectorAll('.dp-radio')];
    const saverSelect = root.querySelector('.dp-saver-select');
    const waitSelect = root.querySelector('.dp-saver-wait');
    const saverDescEl = root.querySelector('#dp-saver-desc');
    const saverStatusEl = root.querySelector('#dp-saver-status');
    const previewBtn = root.querySelector('.dp-saver-preview-btn');
    const previewCanvasEl = root.querySelector('#dp-saver-preview');

    // ---------- 主题与外观 ----------

    function syncUi(themeId) {
      const meta = getMeta(themeId);
      selected = meta.id;
      for (const screen of [appearanceScreenEl, saverScreenEl]) {
        if (!screen) continue;
        screen.style.backgroundColor = meta.fallback;
        screen.style.backgroundImage = `url("${meta.wallpaper}")`;
      }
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

    // ---------- 屏幕保护程序 ----------

    function waitLabelOf(value) {
      const found = WAIT_OPTIONS.find((item) => item.value === Number(value));
      return found ? found.label : '3 分钟';
    }

    function persistSaverSettings() {
      if (typeof ctx.setScreensaverSettings === 'function') {
        ctx.setScreensaverSettings({ id: selectedSaver, wait: saverWait });
      }
    }

    function updateSaverUi() {
      const meta = getSaverMeta(selectedSaver);
      saverSelect.value = selectedSaver;
      waitSelect.value = String(saverWait);
      saverDescEl.textContent = meta.desc;
      if (selectedSaver === 'none') {
        saverStatusEl.textContent = '当前：无 · 不会自动启动';
      } else if (saverWait === 0) {
        saverStatusEl.textContent = `当前：${meta.name} · 关闭自动启动（可点「立即预览」）`;
      } else {
        saverStatusEl.textContent = `当前：${meta.name} · 空闲 ${waitLabelOf(saverWait)}后自动启动`;
      }
      previewBtn.disabled = selectedSaver === 'none' || typeof ctx.startScreensaver !== 'function';
      previewBtn.title = previewBtn.disabled ? '未选择屏幕保护程序' : '延迟 250ms 全屏预览（移动鼠标超过 15px、点击或按任意键退出）';
    }

    function stopPreview() {
      if (previewCtrl) {
        previewCtrl.destroy();
        previewCtrl = null;
      }
    }

    function startPreview(id) {
      stopPreview();
      if (activeTab !== 'screensaver' || id === 'none') {
        previewCanvasEl.hidden = true;
        previewCanvasEl.removeAttribute('data-saver');
        return;
      }
      previewCanvasEl.hidden = false;
      previewCanvasEl.dataset.saver = id;
      if (typeof ctx.createScreensaverPreview !== 'function') return;
      previewCtrl = ctx.createScreensaverPreview(previewCanvasEl, id);
      if (previewCtrl) {
        previewCtrl.start();
      }
    }

    function setActiveTab(tab, { silent = false } = {}) {
      const next = tab === 'screensaver' ? 'screensaver' : 'appearance';
      activeTab = next;
      root.dataset.tab = next;
      for (const btn of tabs) {
        const active = btn.dataset.dpTab === next;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.tabIndex = active ? 0 : -1;
      }
      appearancePanel.hidden = next !== 'appearance';
      saverPanel.hidden = next !== 'screensaver';
      if (!silent) ctx.playSound('click');
      if (next === 'screensaver') startPreview(selectedSaver);
      else stopPreview();
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.dpTab === activeTab) return;
        setActiveTab(btn.dataset.dpTab);
      });
      btn.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const nextTab = activeTab === 'appearance' ? 'screensaver' : 'appearance';
        setActiveTab(nextTab);
        const nextBtn = tabs.find((b) => b.dataset.dpTab === nextTab);
        if (nextBtn) nextBtn.focus({ preventScroll: true });
      });
    });

    saverSelect.addEventListener('change', () => {
      const next = saverSelect.value;
      selectedSaver = SAVER_OPTIONS.some((item) => item.id === next) ? next : 'bubbles';
      ctx.playSound('click');
      persistSaverSettings();
      updateSaverUi();
      if (activeTab === 'screensaver') startPreview(selectedSaver);
    });

    waitSelect.addEventListener('change', () => {
      const next = Number(waitSelect.value);
      saverWait = WAIT_OPTIONS.some((item) => item.value === next) ? next : 3;
      ctx.playSound('click');
      persistSaverSettings();
      updateSaverUi();
    });

    previewBtn.addEventListener('click', () => {
      if (selectedSaver === 'none') return;
      ctx.playSound('click');
      if (typeof ctx.startScreensaver === 'function') {
        ctx.startScreensaver(selectedSaver, { delay: 250 });
      }
    });

    // ---------- 应用 / 确定 / 取消 ----------

    function applyAll({ toast = true } = {}) {
      const meta = getMeta(selected);
      if (ctx.getTheme() !== meta.id) {
        ctx.setTheme(meta.id);
      }
      persistSaverSettings();
      syncUi(meta.id);
      if (toast) {
        ctx.showToast(`显示设置已应用：${meta.name} · 屏保 ${getSaverMeta(selectedSaver).name}`);
      }
    }

    function confirmAndClose() {
      applyAll({ toast: false });
      ctx.playSound('click');
      ctx.closeSelf();
    }

    function cancelAndClose() {
      if (ctx.getTheme() !== initialTheme) {
        ctx.setTheme(initialTheme);
      }
      if ((selectedSaver !== initialSaver.id || saverWait !== initialSaver.wait) && typeof ctx.setScreensaverSettings === 'function') {
        ctx.setScreensaverSettings({ id: initialSaver.id, wait: initialSaver.wait });
      }
      ctx.playSound('click');
      ctx.closeSelf();
    }

    radios.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (radio.checked) selectTheme(radio.value);
      });
    });

    root.querySelector('.dp-apply').addEventListener('click', () => {
      ctx.playSound('click');
      applyAll({ toast: true });
    });
    root.querySelector('.dp-ok').addEventListener('click', confirmAndClose);
    root.querySelector('.dp-cancel').addEventListener('click', cancelAndClose);

    // Esc = 取消：仅当显示属性是当前激活窗口、且没有系统对话框 / 屏保压在上面时生效
    const winEl = container.closest('.window');
    function onDocKeydown(event) {
      if (event.key !== 'Escape') return;
      if (!winEl || !winEl.classList.contains('is-active')) return;
      if (document.querySelector('.dialogs-layer .dialog-backdrop')) return;
      if (document.querySelector('.screensaver-overlay')) return;
      event.preventDefault();
      event.stopPropagation();
      cancelAndClose();
    }
    document.addEventListener('keydown', onDocKeydown, true);

    // 监听 <html data-theme> 变化（例如管家 / 挂件 / 外部 Agent 切换主题时保持单选同步）
    const observer = new MutationObserver(() => {
      const current = ctx.getTheme();
      if (current !== selected) syncUi(current);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    syncUi(initialTheme);
    updateSaverUi();
    container.appendChild(root);

    // 初始化标签页状态（默认「主题与外观」，不启动缩略预览）
    setActiveTab('appearance', { silent: true });

    container.__dpCleanup = () => {
      stopPreview();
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
