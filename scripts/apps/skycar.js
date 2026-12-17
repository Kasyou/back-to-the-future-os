// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/skycar.js
// 飞天汽车 4S 店：3 款车型（配图切换）+ 车身颜色 + 选装配置
// 实时总价与 36 期分期月供 + 空中高速路况 + 预约试飞确认框
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

export const MODELS = [
  {
    id: 'nebula',
    name: '星云 S1',
    type: '家用悬浮轿车',
    image: 'assets/apps/skycar-nebula.jpg',
    fallback: '#dbe6f2',
    price: 268000,
    badge: '家庭首选',
    desc: '五座悬浮家轿，续航 1,200 公里，标配自动泊车（垂直入位），接送孩子再也不怕堵车。',
    specs: [['最高时速', '320 km/h'], ['续航', '1,200 km'], ['座位', '5 座'], ['飞行高度', '≤ 800 m']],
  },
  {
    id: 'silverwing',
    name: '银翼 GT 2026',
    type: '液态金属超跑',
    image: 'assets/apps/skycar-silverwing.jpg',
    fallback: '#c9d4e3',
    price: 888000,
    badge: '旗舰超跑',
    desc: '双座液态铬金属超跑，0 到 300 仅需 6.8 秒，鸥翼舱门，声浪可自定义（也可以选择静音模式不吵醒邻居）。',
    specs: [['最高时速', '520 km/h'], ['续航', '900 km'], ['座位', '2 座'], ['飞行高度', '≤ 1,200 m']],
  },
  {
    id: 'ecovan',
    name: '生态方舟 EcoVan',
    type: '家庭生态飞艇',
    image: 'assets/apps/skycar-ecovan.jpg',
    fallback: '#cde8df',
    price: 398000,
    badge: '绿色出行',
    desc: '七座生态飞艇，车顶苔藓空气净化舱，边飞边给地球充氧，是全家出游与环保主义者的共同答案。',
    specs: [['最高时速', '240 km/h'], ['续航', '1,500 km'], ['座位', '7 座'], ['飞行高度', '≤ 600 m']],
  },
];

export const COLORS = [
  { id: 'silver', name: '天际银', hex: '#c3ccd8' },
  { id: 'blue', name: '星云蓝', hex: '#2f6fed' },
  { id: 'green', name: '极光绿', hex: '#3ecf8e' },
  { id: 'orange', name: '熔岩橙', hex: '#ff7a45' },
  { id: 'white', name: '月岩白', hex: '#eef2f7' },
  { id: 'black', name: '午夜黑', hex: '#232a3d' },
];

export const OPTIONS = [
  { id: 'antigrav', name: '反重力静音引擎', price: 60000, desc: '怠速零噪音，悬停不吵邻居' },
  { id: 'parachute', name: '高空自动降落伞', price: 18000, desc: '万米高空安心兜底' },
  { id: 'nav2026', name: '2026 卫星自动导航', price: 32000, desc: '自动规划空中航线，避开雷雨云' },
  { id: 'hud', name: '全息投影仪表盘', price: 25000, desc: '路线、电量、天气悬浮在挡风玻璃前' },
];

export const TRAFFIC = [
  { name: '太平洋跨海空道', status: '畅通', level: 'ok', limit: '限高 800m', note: '飞行汽车优先 · 建议巡航高度 600m' },
  { name: '环城空中走廊', status: '缓行', level: 'warn', limit: '限高 600m', note: '悬浮车流较多 · 可绕行 2 号航线' },
  { name: '月球货运专线', status: '畅通', level: 'ok', limit: '限高 3,000m', note: '货运飞船专用 · 家用飞车请勿驶入' },
];

function formatPrice(value) {
  return `¥${Math.round(value).toLocaleString('zh-CN')}`;
}

function getModel(id) {
  return MODELS.find((m) => m.id === id) || MODELS[0];
}

function getColor(id) {
  return COLORS.find((c) => c.id === id) || COLORS[0];
}

function sanitizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const modelId = MODELS.some((m) => m.id === src.modelId) ? src.modelId : MODELS[0].id;
  const colorId = COLORS.some((c) => c.id === src.colorId) ? src.colorId : COLORS[0].id;
  const optionIds = Array.isArray(src.optionIds)
    ? src.optionIds.filter((id) => OPTIONS.some((o) => o.id === id))
    : [];
  const testDrive = src.testDrive && typeof src.testDrive === 'object' ? src.testDrive : null;
  return { modelId, colorId, optionIds: [...new Set(optionIds)], testDrive };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const app = {
  id: 'skycar',
  title: '飞天汽车 4S 店',
  shortTitle: '飞天汽车 4S 店',
  subtitle: '星云 S1 现车到店 · 预约试飞开放',
  icon: 'assets/icons/skycar.svg',
  desktop: false,
  startMenu: 'left',
  defaultSize: { width: 800, height: 560 },
  minSize: { width: 460, height: 380 },

  mount(container, ctx) {
    let st = sanitizeState(ctx.getState({ modelId: 'nebula', colorId: 'silver', optionIds: [], testDrive: null }));
    ctx.setState(st);

    const root = document.createElement('div');
    root.className = 'app-root sc-app';

    root.innerHTML = `
      <header class="sc-head">
        <div class="sc-brand">
          <img class="sc-brand-icon" src="assets/icons/skycar.svg" alt="" draggable="false">
          <div>
            <h2 class="sc-title">飞天汽车 4S 店</h2>
            <p class="sc-tagline">SKYCAR 4S · 2026 款现车到店 · 0 首付 · 36 期概念特惠</p>
          </div>
        </div>
        <span class="sc-head-chip">空中试飞预约开放中</span>
      </header>
      <div class="sc-scroll">
        <div class="sc-layout">
          <section class="sc-showroom" aria-label="车型展厅">
            <div class="sc-preview" id="sc-preview">
              <img id="sc-preview-img" src="" alt="" loading="lazy" decoding="async" draggable="false">
              <span class="sc-preview-badge" id="sc-preview-badge"></span>
              <span class="sc-preview-color" id="sc-preview-color"></span>
              <span class="sc-preview-gloss" aria-hidden="true"></span>
            </div>
            <div class="sc-model-tabs" role="tablist" aria-label="车型切换">
              ${MODELS.map((m) => `
                <button type="button" class="sc-model-tab" role="tab" data-model="${m.id}" aria-selected="false">
                  <span class="sc-model-tab-name">${escapeHtml(m.name)}</span>
                  <span class="sc-model-tab-type">${escapeHtml(m.type)}</span>
                  <span class="sc-model-tab-price">${formatPrice(m.price)} 起</span>
                </button>
              `).join('')}
            </div>
            <div class="sc-model-info" id="sc-model-info"></div>
          </section>
          <aside class="sc-config" aria-label="车辆配置器">
            <section class="sc-panel">
              <h3 class="sc-panel-title">车身颜色</h3>
              <div class="sc-colors" role="radiogroup" aria-label="车身颜色">
                ${COLORS.map((c) => `
                  <button type="button" class="sc-swatch" role="radio" data-color="${c.id}" aria-checked="false" aria-label="${escapeHtml(c.name)}" title="${escapeHtml(c.name)}" style="--swatch:${c.hex}"></button>
                `).join('')}
              </div>
              <div class="sc-color-name" id="sc-color-name"></div>
            </section>
            <section class="sc-panel">
              <h3 class="sc-panel-title">选装配置</h3>
              <div class="sc-options">
                ${OPTIONS.map((o) => `
                  <label class="sc-option">
                    <input type="checkbox" class="sc-option-input" data-option="${o.id}">
                    <span class="sc-option-main">
                      <span class="sc-option-name">${escapeHtml(o.name)} <b>+${formatPrice(o.price)}</b></span>
                      <span class="sc-option-desc">${escapeHtml(o.desc)}</span>
                    </span>
                  </label>
                `).join('')}
              </div>
            </section>
            <section class="sc-panel sc-price-panel">
              <div class="sc-price-row"><span>车型指导价</span><span id="sc-base"></span></div>
              <div class="sc-price-row"><span>选装合计</span><span id="sc-opt-total"></span></div>
              <div class="sc-price-row sc-price-total"><span>总价</span><b id="sc-total"></b></div>
              <div class="sc-installment">
                <div class="sc-installment-main"><span>36 期分期月供</span><b id="sc-monthly"></b></div>
                <span class="sc-installment-note">0 首付 · 0 利息 · 2003 概念特惠</span>
              </div>
              <button type="button" class="os-btn os-btn--primary sc-testdrive-btn" id="sc-testdrive-btn">预约试飞</button>
              <div class="sc-testdrive-note" id="sc-testdrive-note"></div>
            </section>
          </aside>
        </div>
        <section class="sc-traffic" aria-label="今日空中高速路况">
          <div class="sc-section-head">
            <h3>今日空中高速路况</h3>
            <span class="sc-section-sub">更新于 2026-12-17 09:30 · 数据来源：近地轨道港交通台</span>
          </div>
          <div class="sc-traffic-list">
            ${TRAFFIC.map((t) => `
              <div class="sc-traffic-item sc-traffic-item--${t.level}">
                <span class="sc-traffic-dot" aria-hidden="true"></span>
                <div class="sc-traffic-main">
                  <b>${escapeHtml(t.name)}</b>
                  <span>${escapeHtml(t.limit)} · ${escapeHtml(t.note)}</span>
                </div>
                <span class="sc-traffic-status">${escapeHtml(t.status)}</span>
              </div>
            `).join('')}
          </div>
        </section>
        <footer class="sc-foot">© 2003 飞天汽车概念厂（4S 店）· 所有车型、价格与空中高速均为 2003 年的未来想象，实际购车请以 2026 年现实为准。</footer>
      </div>
    `;

    const previewEl = root.querySelector('#sc-preview');
    const previewImg = root.querySelector('#sc-preview-img');
    const previewBadge = root.querySelector('#sc-preview-badge');
    const previewColor = root.querySelector('#sc-preview-color');
    const modelInfoEl = root.querySelector('#sc-model-info');
    const colorNameEl = root.querySelector('#sc-color-name');
    const baseEl = root.querySelector('#sc-base');
    const optTotalEl = root.querySelector('#sc-opt-total');
    const totalEl = root.querySelector('#sc-total');
    const monthlyEl = root.querySelector('#sc-monthly');
    const testDriveBtn = root.querySelector('#sc-testdrive-btn');
    const testDriveNote = root.querySelector('#sc-testdrive-note');
    const modelTabs = [...root.querySelectorAll('.sc-model-tab')];
    const swatches = [...root.querySelectorAll('.sc-swatch')];
    const optionInputs = [...root.querySelectorAll('.sc-option-input')];

    function persist() {
      ctx.setState({
        modelId: st.modelId,
        colorId: st.colorId,
        optionIds: [...st.optionIds],
        testDrive: st.testDrive,
      });
    }

    function bump(el) {
      el.classList.remove('is-bumping');
      void el.offsetWidth;
      el.classList.add('is-bumping');
      window.setTimeout(() => el.classList.remove('is-bumping'), 320);
    }

    function computeTotals() {
      const model = getModel(st.modelId);
      const selected = OPTIONS.filter((o) => st.optionIds.includes(o.id));
      const optionsTotal = selected.reduce((sum, o) => sum + o.price, 0);
      const total = model.price + optionsTotal;
      return { model, selected, optionsTotal, total, monthly: Math.round(total / 36) };
    }

    function renderShowroom() {
      const model = getModel(st.modelId);
      const color = getColor(st.colorId);
      previewEl.style.backgroundColor = model.fallback;
      previewImg.src = model.image;
      previewImg.alt = `${model.name}概念图`;
      previewBadge.textContent = `${model.badge} · ${model.type}`;
      previewColor.innerHTML = `<i style="background:${color.hex}"></i>车漆：${escapeHtml(color.name)} · 展车图仅供参考`;
      previewImg.classList.remove('is-switching');
      void previewImg.offsetWidth;
      previewImg.classList.add('is-switching');

      modelTabs.forEach((tab) => {
        const active = tab.dataset.model === model.id;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      modelInfoEl.innerHTML = `
        <h3 class="sc-model-name">${escapeHtml(model.name)} <span>${escapeHtml(model.type)}</span></h3>
        <p class="sc-model-desc">${escapeHtml(model.desc)}</p>
        <dl class="sc-specs">
          ${model.specs.map(([k, v]) => `<div class="sc-spec"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}
        </dl>
      `;
    }

    function renderColors() {
      const color = getColor(st.colorId);
      swatches.forEach((sw) => {
        const active = sw.dataset.color === color.id;
        sw.classList.toggle('is-active', active);
        sw.setAttribute('aria-checked', active ? 'true' : 'false');
      });
      colorNameEl.innerHTML = `已选车漆：<b>${escapeHtml(color.name)}</b> <i class="sc-color-dot" style="background:${color.hex}"></i>`;
      previewColor.innerHTML = `<i style="background:${color.hex}"></i>车漆：${escapeHtml(color.name)} · 展车图仅供参考`;
    }

    function renderOptions() {
      optionInputs.forEach((input) => {
        input.checked = st.optionIds.includes(input.dataset.option);
      });
    }

    function renderPrice({ animate = false } = {}) {
      const { model, optionsTotal, total, monthly } = computeTotals();
      baseEl.textContent = formatPrice(model.price);
      optTotalEl.textContent = `+${formatPrice(optionsTotal)}`;
      totalEl.textContent = formatPrice(total);
      monthlyEl.textContent = `${formatPrice(monthly)} / 月`;
      if (animate) {
        bump(totalEl);
        bump(monthlyEl);
      }
    }

    function renderTestDrive() {
      const model = getModel(st.modelId);
      if (st.testDrive) {
        const td = st.testDrive;
        testDriveBtn.textContent = '已预约试飞 · 点击重新预约';
        testDriveNote.innerHTML = `已预约试飞：<b>${escapeHtml(td.id || 'SKY-2026')}</b> · ${escapeHtml(td.modelName || model.name)}（${escapeHtml(td.colorName || '天际银')}）· 近地轨道港 3 号展厅`;
        testDriveNote.classList.add('is-booked');
      } else {
        testDriveBtn.textContent = '预约试飞';
        testDriveNote.textContent = '试飞地点：近地轨道港 3 号展厅 · 预计 45 分钟（含低空悬停体验）';
        testDriveNote.classList.remove('is-booked');
      }
    }

    function renderAll() {
      renderShowroom();
      renderColors();
      renderOptions();
      renderPrice();
      renderTestDrive();
    }

    // ---------- 事件 ----------

    modelTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const next = tab.dataset.model;
        if (!next || next === st.modelId || !MODELS.some((m) => m.id === next)) return;
        st.modelId = next;
        ctx.playSound('click');
        persist();
        renderShowroom();
        renderPrice();
      });
    });

    swatches.forEach((sw) => {
      sw.addEventListener('click', () => {
        const next = sw.dataset.color;
        if (!next || next === st.colorId || !COLORS.some((c) => c.id === next)) return;
        st.colorId = next;
        ctx.playSound('click');
        persist();
        renderColors();
      });
    });

    optionInputs.forEach((input) => {
      input.addEventListener('change', () => {
        const id = input.dataset.option;
        if (input.checked) {
          if (!st.optionIds.includes(id)) st.optionIds = [...st.optionIds, id];
        } else {
          st.optionIds = st.optionIds.filter((x) => x !== id);
        }
        ctx.playSound('click');
        persist();
        renderPrice({ animate: true });
      });
    });

    testDriveBtn.addEventListener('click', async () => {
      const { model, selected, total } = computeTotals();
      const color = getColor(st.colorId);
      ctx.playSound('click');
      const confirmed = await ctx.showDialog({
        title: '预约试飞',
        type: 'confirm',
        confirmText: '确认预约',
        cancelText: '再想想',
        message: `确认预约试飞【${model.name}】（车漆：${color.name} · 选装：${selected.length ? selected.map((o) => o.name).join('、') : '无'} · 总价 ${formatPrice(total)}）吗？\n\n试飞地点：近地轨道港 3 号展厅\n预计时长：45 分钟（含低空悬停体验）\n请携带您的纸质驾照（如有）。`,
      });
      if (!confirmed) return;
      const code = `SKY-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
      st.testDrive = {
        id: code,
        modelId: model.id,
        modelName: model.name,
        colorName: color.name,
        at: Date.now(),
      };
      persist();
      renderTestDrive();
      ctx.playSound('notify');
      ctx.showToast(`试飞预约成功：${code}`);
    });

    renderAll();
    container.appendChild(root);
    root.querySelector('.sc-scroll').scrollTop = 0;
  },

  unmount(container) {
    container.replaceChildren();
  },
};
