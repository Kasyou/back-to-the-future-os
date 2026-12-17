// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/showcase-folder.js
// 「2003 未来展厅」：经典 2003 资源管理器平铺视图文件夹，
// 收纳 5 个经典程序（月球国际旅行社 / 飞天汽车 4S 店 / 未来网 /
// 经典扫雷 · 量子排雷 2026 / 机器人管家），为桌面减负。
// 交互：桌面端单击选中、双击打开；移动端（≤768px）单击直接打开。
// 依赖：无（通过 ctx.openApp / ctx.playSound 与系统交互）
// ============================================================

const MOBILE_MAX_WIDTH = 768;

const EXHIBITS = [
  {
    id: 'lunar-travel',
    name: '月球国际旅行社',
    icon: 'assets/icons/lunar-travel.svg',
    kind: '旅行预订程序',
    tagline: '月海七日游、环形山蜜月与地球观测站，2003 年就开放预订的 2026 航季。',
  },
  {
    id: 'skycar',
    name: '飞天汽车 4S 店',
    icon: 'assets/icons/skycar.svg',
    kind: '车型配置器',
    tagline: '星云 S1 / 银翼 GT 2026 / 生态方舟 EcoVan，选装反重力引擎并实时计算月供。',
  },
  {
    id: 'futurenet',
    name: '未来网',
    icon: 'assets/icons/futurenet.svg',
    kind: '复古浏览器',
    tagline: '2003 年视角的 2026 门户：访客计数器、未来头条与「建站中」动画徽章。',
  },
  {
    id: 'minesweeper',
    name: '经典扫雷 · 量子排雷 2026',
    icon: 'assets/icons/minesweeper.svg',
    kind: '反物质排雷训练',
    tagline: '首击必安全、右键插旗与 Chording，三档难度挑战你的最佳秒数。',
  },
  {
    id: 'butler',
    name: '机器人管家',
    icon: 'assets/icons/butler.svg',
    kind: '本地规则引擎',
    tagline: '离线待命的家用机器人：一句话打开程序、切换主题或预览屏幕保护。',
  },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isMobileViewport() {
  return window.innerWidth <= MOBILE_MAX_WIDTH;
}

export const app = {
  id: 'showcase-folder',
  title: '2003 未来展厅',
  shortTitle: '2003 未来展厅',
  subtitle: '时空电脑资源管理器 · 5 个经典程序',
  icon: 'assets/icons/folder.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 780, height: 540 },
  minSize: { width: 440, height: 360 },

  mount(container, ctx) {
    let selectedId = null;

    const root = document.createElement('div');
    root.className = 'app-root sf-app';

    const cardsHtml = EXHIBITS.map((item) => `
      <button type="button" class="sf-item" data-exhibit="${escapeHtml(item.id)}" role="listitem" aria-label="${escapeHtml(item.name)}：${escapeHtml(item.tagline)}（双击或按回车打开）">
        <span class="sf-item-icon-wrap" aria-hidden="true">
          <img class="sf-item-icon" src="${escapeHtml(item.icon)}" alt="" loading="lazy" decoding="async" draggable="false">
        </span>
        <span class="sf-item-main">
          <span class="sf-item-kind">${escapeHtml(item.kind)}</span>
          <b class="sf-item-name">${escapeHtml(item.name)}</b>
          <span class="sf-item-desc">${escapeHtml(item.tagline)}</span>
        </span>
        <span class="sf-item-open" aria-hidden="true">打开 →</span>
      </button>
    `).join('');

    const listHtml = EXHIBITS.map((item) => `<li>${escapeHtml(item.name)}</li>`).join('');

    root.innerHTML = `
      <header class="sf-addressbar">
        <span class="sf-addr-label">地址(D)</span>
        <div class="sf-addr-box" aria-label="当前位置：时空电脑 &gt; 2003 未来展厅">
          <img class="sf-addr-icon" src="assets/icons/folder.svg" alt="" draggable="false">
          <span class="sf-crumb sf-crumb--root">时空电脑</span>
          <span class="sf-crumb-sep" aria-hidden="true">›</span>
          <span class="sf-crumb sf-crumb--current" aria-current="page">2003 未来展厅</span>
        </div>
      </header>
      <div class="sf-body">
        <aside class="sf-tasks" aria-label="展厅任务窗格">
          <section class="sf-task-card sf-task-card--hero">
            <span class="sf-task-kicker">2003 未来展厅</span>
            <h2 class="sf-task-title">桌面减负收纳盒</h2>
            <p class="sf-task-text">这里收纳了 5 个 2003 年幻想中的 2026 经典程序；桌面只保留常用入口，开始菜单与机器人管家仍可直达每一个程序。</p>
          </section>
          <section class="sf-task-card">
            <h3 class="sf-task-heading">打开方式</h3>
            <p class="sf-task-text">电脑端双击展品卡片即可打开；手机 / 平板单击即可；也可以对管家说「打开展厅」，或直接说出程序名。</p>
          </section>
          <section class="sf-task-card sf-task-card--meta">
            <h3 class="sf-task-heading">展品清单</h3>
            <ul class="sf-task-list">${listHtml}</ul>
          </section>
        </aside>
        <section class="sf-content" aria-label="展品列表">
          <div class="sf-grid" role="list" aria-label="2003 未来展厅展品">${cardsHtml}</div>
          <footer class="sf-statusbar">
            <span class="sf-status-left">5 个对象</span>
            <span class="sf-status-right">平铺视图 · 双击打开（移动端单击）</span>
          </footer>
        </section>
      </div>
    `;

    container.appendChild(root);

    const statusLeftEl = root.querySelector('.sf-status-left');
    const itemEls = [...root.querySelectorAll('.sf-item')];

    function exhibitById(id) {
      return EXHIBITS.find((item) => item.id === id) || null;
    }

    function selectItem(id) {
      selectedId = id;
      itemEls.forEach((el) => {
        el.classList.toggle('is-selected', el.dataset.exhibit === id);
      });
      const picked = exhibitById(id);
      if (statusLeftEl) {
        statusLeftEl.textContent = picked ? `已选择：${picked.name}` : `${EXHIBITS.length} 个对象`;
      }
    }

    function openExhibit(id) {
      const exhibit = exhibitById(id);
      if (!exhibit) return;
      ctx.playSound?.('click');
      selectItem(id);
      ctx.openApp(exhibit.id);
    }

    root.addEventListener('click', (event) => {
      const item = event.target.closest('.sf-item');
      if (!item) {
        if (!isMobileViewport() && selectedId) selectItem(null);
        return;
      }
      const id = item.dataset.exhibit;
      if (isMobileViewport()) {
        openExhibit(id);
        return;
      }
      selectItem(id);
    });

    root.addEventListener('dblclick', (event) => {
      const item = event.target.closest('.sf-item');
      if (!item || isMobileViewport()) return;
      event.preventDefault();
      openExhibit(item.dataset.exhibit);
    });

    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      const item = event.target.closest('.sf-item');
      if (!item) return;
      event.preventDefault();
      openExhibit(item.dataset.exhibit);
    });
  },

  unmount(container) {
    container.replaceChildren();
  },
};

export default app;
