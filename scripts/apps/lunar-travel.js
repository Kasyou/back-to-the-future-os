// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/lunar-travel.js
// 月球国际旅行社：3 个未来旅行套餐（配图）、2003 年网友评价、
// 假在线预订流程与 ctx.showDialog 确认弹窗
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

export const PACKAGES = [
  {
    id: 'sea',
    name: '月海七日游',
    subtitle: '静海基地 · 7 天 6 晚',
    image: 'assets/apps/lunar-sea.jpg',
    fallback: '#121826',
    badge: '人气之选',
    price: 199999,
    unit: '/ 人',
    desc: '住进静海基地观星舱，乘月球车穿越月海，在低重力里学会走路，再用一顿早餐迎接地球升起。',
    highlights: ['静海基地观星舱 6 晚', '月球车穿越月海 · 含随车讲解', '低重力漫步体验课（发结业证书）', '地球升起早餐 · 每日限量'],
  },
  {
    id: 'honeymoon',
    name: '环形山蜜月',
    subtitle: '第谷环形山 · 5 天 4 晚 · 双人',
    image: 'assets/apps/lunar-honeymoon.jpg',
    fallback: '#1b1f2a',
    badge: '情侣限定',
    price: 260013,
    unit: '/ 人 · 双人 ¥520,026',
    desc: '第谷环形山景观套房、双人低重力共舞、月面许愿舱——把「月亮代表我的心」变成字面意思。',
    highlights: ['第谷环形山景观套房 4 晚', '双人低重力共舞私教课', '月面许愿舱 · 刻名纪念牌', '无重力香槟一瓶（开瓶需谨慎）'],
  },
  {
    id: 'observatory',
    name: '地球观测站',
    subtitle: '月球背面 · 3 天 2 晚 · 科普研学',
    image: 'assets/apps/lunar-observatory.jpg',
    fallback: '#102033',
    badge: '科普研学',
    price: 88888,
    unit: '/ 人',
    desc: '在月球背面看地球永远不会落下：参观射电望远镜、住进地球全景观测穹顶，每天一次「看家乡」时刻。',
    highlights: ['地球全景观测穹顶 2 晚', '月球背面射电望远镜参观', '每日「看家乡」时刻 · 地球不落', '青少年太空研学证书'],
  },
];

export const CABINS = [
  { id: 'economy', name: '经济舱', multiplier: 1, note: '标准悬浮座椅 · 共享观景舷窗' },
  { id: 'view', name: '观景舱', multiplier: 1.35, note: '全景落地舷窗 · 正对地球' },
  { id: 'zero', name: '零重力套房', multiplier: 2.2, note: '独立睡眠舱 · 漂浮入梦' },
];

export const DEPARTURE_DATES = [
  { value: '2026-05', label: '2026-05（五一航季）' },
  { value: '2026-08', label: '2026-08（暑期航季）' },
  { value: '2026-10', label: '2026-10（国庆航季）' },
  { value: '2026-12', label: '2026-12（跨年航季）' },
];

export const REVIEWS = [
  { name: '星空漫游者_2003', date: '2003-11-08', stars: 5, text: '客服说 2026 年 5 月出发，我先把压岁钱存好了。请问月球上能拨号上网吗？' },
  { name: '像素小海豚', date: '2003-11-15', stars: 5, text: '已经预订了环形山蜜月，未婚妻说只要不堵车就行。看行程单应该不堵——毕竟没有路。' },
  { name: '奔腾四号', date: '2003-12-02', stars: 4, text: '整体好评！唯一担心的是行李限重，我的台式机和 17 寸显示器可能带不上飞船。' },
  { name: '小霸王学习机', date: '2003-12-19', stars: 5, text: '给爸妈订了地球观测站，他们说终于可以不用望远镜看地球了。客服回信很快，赞一个！' },
  { name: '蓝屏骑士', date: '2003-12-26', stars: 4, text: '订金已通过邮局汇款，请查收。希望 2026 年的月球调度中心还记得我的订单编号。' },
];

function formatPrice(value) {
  return `¥${Math.round(value).toLocaleString('zh-CN')}`;
}

function getPackage(pkgId) {
  return PACKAGES.find((pkg) => pkg.id === pkgId) || null;
}

function getCabin(cabinId) {
  return CABINS.find((cabin) => cabin.id === cabinId) || CABINS[0];
}

function computeTotal(pkg, draft) {
  const cabin = getCabin(draft.cabin);
  const travelers = Math.min(6, Math.max(1, Number(draft.travelers) || 1));
  return Math.round(pkg.price * travelers * cabin.multiplier);
}

function sanitizeDraft(raw) {
  const draft = raw && typeof raw === 'object' ? raw : {};
  const date = DEPARTURE_DATES.some((d) => d.value === draft.date) ? draft.date : DEPARTURE_DATES[0].value;
  const cabin = CABINS.some((c) => c.id === draft.cabin) ? draft.cabin : CABINS[0].id;
  const travelers = Math.min(6, Math.max(1, Math.round(Number(draft.travelers) || 1)));
  return { date, travelers, cabin };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const app = {
  id: 'lunar-travel',
  title: '月球国际旅行社',
  shortTitle: '月球国际旅行社',
  subtitle: '2026 航季开放预订',
  icon: 'assets/icons/lunar-travel.svg',
  desktop: false,
  startMenu: 'left',
  defaultSize: { width: 760, height: 540 },
  minSize: { width: 440, height: 360 },

  mount(container, ctx) {
    const initial = ctx.getState({
      selectedPackage: null,
      draft: { date: DEPARTURE_DATES[0].value, travelers: 1, cabin: CABINS[0].id },
      bookings: [],
    });

    let draft = sanitizeDraft(initial.draft);
    let bookings = Array.isArray(initial.bookings) ? initial.bookings : [];
    let selectedPackage = PACKAGES.some((p) => p.id === initial.selectedPackage) ? initial.selectedPackage : null;
    // 规范化内存态
    ctx.setState({ draft, bookings, selectedPackage });

    const root = document.createElement('div');
    root.className = 'app-root lt-app';

    const cardsHtml = PACKAGES.map((pkg) => `
      <article class="lt-card" data-id="${pkg.id}">
        <div class="lt-card-media" style="background-color:${pkg.fallback}">
          <img src="${pkg.image}" alt="${escapeHtml(pkg.name)}概念图" loading="lazy" decoding="async" draggable="false">
          <span class="lt-card-badge">${escapeHtml(pkg.badge)}</span>
        </div>
        <div class="lt-card-body">
          <div class="lt-card-top">
            <h3 class="lt-card-name">${escapeHtml(pkg.name)}</h3>
            <span class="lt-card-sub">${escapeHtml(pkg.subtitle)}</span>
          </div>
          <p class="lt-card-desc">${escapeHtml(pkg.desc)}</p>
          <ul class="lt-card-list">
            ${pkg.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <div class="lt-card-foot">
            <div class="lt-price"><b>${formatPrice(pkg.price)}</b><span>${escapeHtml(pkg.unit)}</span></div>
            <button type="button" class="os-btn os-btn--primary lt-book-btn" data-id="${pkg.id}">立即预订</button>
          </div>
        </div>
      </article>
    `).join('');

    const reviewsHtml = REVIEWS.map((review) => `
      <article class="lt-review">
        <div class="lt-review-avatar" aria-hidden="true">${escapeHtml(review.name.slice(0, 1))}</div>
        <div class="lt-review-main">
          <div class="lt-review-head">
            <b class="lt-review-name">${escapeHtml(review.name)}</b>
            <span class="lt-review-stars" aria-label="${review.stars} 星评价">${'★'.repeat(review.stars)}${'☆'.repeat(5 - review.stars)}</span>
            <span class="lt-review-date">${escapeHtml(review.date)}</span>
          </div>
          <p class="lt-review-text">${escapeHtml(review.text)}</p>
        </div>
      </article>
    `).join('');

    root.innerHTML = `
      <header class="lt-head">
        <div class="lt-brand">
          <img class="lt-brand-icon" src="assets/icons/lunar-travel.svg" alt="" draggable="false">
          <div>
            <h2 class="lt-title">月球国际旅行社</h2>
            <p class="lt-tagline">LUNAR INTERNATIONAL TRAVEL · 2003 年获批筹建 · 2026 航季梦想启航</p>
          </div>
        </div>
        <div class="lt-head-right">
          <span class="lt-head-chip">新世纪太空币 / 人民币双币结算</span>
          <span class="lt-head-note">登月前 3 天请前往近地轨道港领取纸质船票</span>
        </div>
      </header>
      <div class="lt-scroll">
        <section class="lt-grid" aria-label="旅行套餐">${cardsHtml}</section>
        <section class="lt-bookings" aria-label="我的预订记录">
          <div class="lt-section-head"><h3>我的登月舱票</h3><span class="lt-section-sub">预订记录保存在本机内存中，关闭窗口再打开也不会丢</span></div>
          <div class="lt-bookings-list" id="lt-bookings"></div>
        </section>
        <section class="lt-reviews" aria-label="2003 年网友评价">
          <div class="lt-section-head"><h3>2003 年网友评价</h3><span class="lt-section-sub">摘自当年的「未来网」留言板</span></div>
          <div class="lt-reviews-list">${reviewsHtml}</div>
        </section>
        <footer class="lt-foot">© 2003 月球国际旅行社（概念）· 本社所有行程均为 2003 年的美好想象，实际登月请以 2026 年现实为准。</footer>
      </div>
      <div class="lt-modal" id="lt-modal" hidden></div>
    `;

    const scrollEl = root.querySelector('.lt-scroll');
    const bookingsEl = root.querySelector('#lt-bookings');
    const modalEl = root.querySelector('#lt-modal');

    // ---------- 我的预订记录 ----------

    function renderBookings() {
      if (!bookings.length) {
        bookingsEl.innerHTML = '<p class="lt-empty">还没有预订记录。选一个心动的套餐，点「立即预订」登记您的登月请求吧！</p>';
        return;
      }
      bookingsEl.innerHTML = bookings.map((b) => `
        <div class="lt-booking">
          <span class="lt-booking-id">${escapeHtml(b.id)}</span>
          <span class="lt-booking-name">${escapeHtml(b.packageName)}</span>
          <span class="lt-booking-meta">${escapeHtml(b.date)} · ${b.travelers} 人 · ${escapeHtml(b.cabinName)}</span>
          <b class="lt-booking-total">${formatPrice(b.total)}</b>
        </div>
      `).join('');
    }

    // ---------- 预订弹窗 ----------

    function persist() {
      ctx.setState({ selectedPackage, draft, bookings });
    }

    function updateTotalDisplay() {
      const totalEl = modalEl.querySelector('#lt-total');
      if (!totalEl) return;
      const pkg = getPackage(selectedPackage);
      if (!pkg) return;
      const cabin = getCabin(draft.cabin);
      totalEl.innerHTML = `
        <span class="lt-total-label">合计（${draft.travelers} 人 · ${escapeHtml(cabin.name)}）</span>
        <b class="lt-total-value">${formatPrice(computeTotal(pkg, draft))}</b>
      `;
    }

    function closeModal() {
      selectedPackage = null;
      modalEl.hidden = true;
      modalEl.innerHTML = '';
      root.classList.remove('is-modal-open');
      persist();
    }

    function renderModal() {
      const pkg = getPackage(selectedPackage);
      if (!pkg) {
        modalEl.hidden = true;
        modalEl.innerHTML = '';
        root.classList.remove('is-modal-open');
        return;
      }
      root.classList.add('is-modal-open');
      modalEl.hidden = false;
      modalEl.innerHTML = `
        <div class="lt-dialog" role="dialog" aria-modal="true" aria-label="预订 ${escapeHtml(pkg.name)}">
          <div class="lt-dialog-head">
            <img class="lt-dialog-thumb" src="${pkg.image}" alt="" loading="lazy" decoding="async" draggable="false">
            <div class="lt-dialog-title-wrap">
              <span class="lt-dialog-kicker">在线预订 · 2003 月球调度中心</span>
              <h3 class="lt-dialog-title">${escapeHtml(pkg.name)}</h3>
              <span class="lt-dialog-sub">${escapeHtml(pkg.subtitle)}</span>
            </div>
            <button type="button" class="lt-dialog-close" aria-label="关闭预订窗口">×</button>
          </div>
          <form class="lt-form" id="lt-booking-form">
            <label class="lt-field">
              <span class="lt-field-label">出发日期</span>
              <select class="os-select lt-field-control" name="date">
                ${DEPARTURE_DATES.map((d) => `<option value="${d.value}"${d.value === draft.date ? ' selected' : ''}>${escapeHtml(d.label)}</option>`).join('')}
              </select>
            </label>
            <label class="lt-field">
              <span class="lt-field-label">出行人数</span>
              <select class="os-select lt-field-control" name="travelers">
                ${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}"${n === draft.travelers ? ' selected' : ''}>${n} 人</option>`).join('')}
              </select>
            </label>
            <label class="lt-field">
              <span class="lt-field-label">舱位等级</span>
              <select class="os-select lt-field-control" name="cabin">
                ${CABINS.map((c) => `<option value="${c.id}"${c.id === draft.cabin ? ' selected' : ''}>${escapeHtml(c.name)}（×${c.multiplier}）· ${escapeHtml(c.note)}</option>`).join('')}
              </select>
            </label>
            <div class="lt-total" id="lt-total"></div>
            <div class="lt-dialog-actions">
              <button type="button" class="os-btn lt-cancel-btn">取消</button>
              <button type="submit" class="os-btn os-btn--primary lt-submit-btn">提交预订请求</button>
            </div>
          </form>
        </div>
      `;
      updateTotalDisplay();

      const form = modalEl.querySelector('#lt-booking-form');
      const syncDraft = () => {
        const fd = new FormData(form);
        draft = sanitizeDraft({
          date: fd.get('date'),
          travelers: fd.get('travelers'),
          cabin: fd.get('cabin'),
        });
        persist();
        updateTotalDisplay();
      };
      form.addEventListener('change', syncDraft);
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        syncDraft();
        const currentPkg = getPackage(selectedPackage);
        if (!currentPkg) return;
        const cabin = getCabin(draft.cabin);
        const total = computeTotal(currentPkg, draft);
        ctx.playSound('click');
        const submitBtn = modalEl.querySelector('.lt-submit-btn');
        if (submitBtn) submitBtn.disabled = true;
        await ctx.showDialog({
          title: '预订请求已登记',
          type: 'success',
          confirmText: '太棒了！',
          cancelText: null,
          message: `【${currentPkg.name}】\n出发日期：${draft.date} · ${draft.travelers} 人 · ${cabin.name}\n合计：${formatPrice(total)}\n\n预订请求已登记至 2003 月球调度中心，请于登月前 3 天前往近地轨道港领取纸质船票！`,
        });
        const seq = String(bookings.length + 1).padStart(3, '0');
        const record = {
          id: `LUNAR-${currentPkg.id.slice(0, 3).toUpperCase()}-${seq}`,
          packageId: currentPkg.id,
          packageName: currentPkg.name,
          date: draft.date,
          travelers: draft.travelers,
          cabinName: cabin.name,
          total,
        };
        bookings = [...bookings, record];
        closeModal();
        renderBookings();
        ctx.playSound('notify');
        ctx.showToast(`预订已登记：${record.id}`);
      });

      modalEl.querySelector('.lt-cancel-btn').addEventListener('click', () => {
        ctx.playSound('click');
        closeModal();
      });
      modalEl.querySelector('.lt-dialog-close').addEventListener('click', () => {
        ctx.playSound('click');
        closeModal();
      });
      modalEl.addEventListener('pointerdown', (event) => {
        if (event.target === modalEl) {
          ctx.playSound('click');
          closeModal();
        }
      });
      // 初始聚焦到日期选择
      window.setTimeout(() => {
        const firstField = modalEl.querySelector('select');
        if (firstField && modalEl.isConnected) firstField.focus({ preventScroll: true });
      }, 20);
    }

    // 卡片「立即预订」
    root.addEventListener('click', (event) => {
      const btn = event.target.closest('.lt-book-btn');
      if (!btn) return;
      const pkgId = btn.dataset.id;
      if (!getPackage(pkgId)) return;
      ctx.playSound('click');
      selectedPackage = pkgId;
      persist();
      renderModal();
    });

    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && selectedPackage) {
        event.stopPropagation();
        ctx.playSound('click');
        closeModal();
      }
    });

    renderBookings();
    if (selectedPackage) renderModal();

    container.appendChild(root);
    // 关闭重开时保留上次的滚动位置感：默认滚到顶部
    scrollEl.scrollTop = 0;
  },

  unmount(container) {
    container.replaceChildren();
  },
};
