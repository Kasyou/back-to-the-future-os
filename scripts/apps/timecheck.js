// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/timecheck.js
// 未来对照 TimeCheck 2026：「时空校准器 v2026.12 — 现实校验模块」
// 12 条当年预言 vs 2026 现实对照，支持分类筛选与手风琴展开
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

export const PREDICTIONS = [
  {
    id: 'p01',
    title: '可视电话',
    category: 'done',
    quote: '以后人人桌上都有一部可视电话，一按就能面对面聊天，连外婆都会用。',
    reality: '手机视频通话已经普及，随手就能和远方的人面对面。只是它没有变成专门的「可视电话机」，而是装进了每个人的口袋里。',
    verdict: '已实现 · 载体升级：从电话机搬进了口袋',
  },
  {
    id: 'p02',
    title: '会说话的电脑 / 人工智能助手',
    category: 'done',
    quote: '电脑会听懂人话，帮你写文章、查资料、安排日程，像一位住在机箱里的秘书。',
    reality: '大语言模型与语音助手已经普及，写邮件、查资料、陪聊都能做到。它住在云端，而不是机箱里。',
    verdict: '已实现 · 秘书搬进了云端',
  },
  {
    id: 'p03',
    title: '信息高速公路 / 网上购物',
    category: 'done',
    quote: '足不出户就能逛遍全世界的商店，快递把未来送到家门口。',
    reality: '移动互联网与电商成为日常，买菜、买衣服、买家电都能送到家。信息高速公路从「公路」变成了「空气」。',
    verdict: '已实现 · 超出当年的预期',
  },
  {
    id: 'p04',
    title: '电子宠物与机器狗',
    category: 'done',
    quote: '每家都会有一只电子宠物，机器狗会摇尾巴、会撒娇，还会提醒你按时喂它。',
    reality: '1999 年索尼 Aibo 机器狗已经开卖，机器宠物成为现实品类；电子宠物也从掌上游戏机搬进了手机。',
    verdict: '已实现 · 1999 年就开始了',
  },
  {
    id: 'p05',
    title: '飞行汽车',
    category: 'partial',
    quote: '堵车？不存在的。按一下按钮，汽车就升空，从别人的屋顶上飞过去。',
    reality: '电动垂直起降飞行器已有试飞，但空中高速、驾照和停车位都还没建好，远未成为日常交通工具。',
    verdict: '部分实现 · 还差一条空中高速',
  },
  {
    id: 'p06',
    title: '机器人管家',
    category: 'partial',
    quote: '机器人管家会做饭、拖地、熨衣服，还会在你回家时说一句：欢迎回来。',
    reality: '扫地机器人、语音助手已经进了家门，但人形全能管家还没有普及。你正在对话的这位管家，就是那年的想象。',
    verdict: '部分实现 · 这位管家住在网页里',
  },
  {
    id: 'p07',
    title: '无人驾驶汽车',
    category: 'partial',
    quote: '坐进车里说一声目的地，方向盘自己转，你只管看风景。',
    reality: '辅助驾驶功能已经普及，能在高速上帮忙跟车、变道；但完全无人驾驶仍受法规与路况限制。',
    verdict: '部分实现 · 方向盘还没完全放手',
  },
  {
    id: 'p08',
    title: '无纸化办公',
    category: 'partial',
    quote: '以后办公室一张纸都不用，所有文件都在屏幕里飞来飞去。',
    reality: '电子文档与在线协作大幅减少了纸张，但纸并没有消失：合同、发票、便利贴依然在。',
    verdict: '部分实现 · 便利贴赢了',
  },
  {
    id: 'p09',
    title: '全息通话',
    category: 'partial',
    quote: '打电话时，对方的全息影像就坐在你对面，抬手就能握手。',
    reality: 'AR / VR 会议已经存在，但真正的全息投影通话还没有普及，大多数人仍然在对着小屏幕挥手。',
    verdict: '部分实现 · 屏幕赢了全息',
  },
  {
    id: 'p10',
    title: '月球酒店 / 太空度假',
    category: 'missed',
    quote: '2026 年，普通家庭也能买张船票去月球度周末，酒店窗外就是地球升起。',
    reality: '太空旅游仍只属于极少数人，月球酒店还停留在设计图与旅行社的宣传册里——就在这台机器的「月球国际旅行社」里。',
    verdict: '落空 · 但宣传册还在',
  },
  {
    id: 'p11',
    title: '治愈所有疾病 / 永生',
    category: 'missed',
    quote: '到 2026 年，人类已经攻克所有疾病，活到一百五十岁只是起步。',
    reality: '医学进步巨大，许多曾经的绝症已可控制；但离「治愈一切」仍然很远，长寿也没有变成标配。',
    verdict: '落空 · 医学还在路上',
  },
  {
    id: 'p12',
    title: '飞行背包 / 海底城市',
    category: 'missed',
    quote: '上班背个飞行背包，周末去海底城市度假，住在玻璃泡泡里看鲸鱼。',
    reality: '两者都仍然是科幻：飞行背包只在特技表演里出现，海底城市还住在动画片里。',
    verdict: '落空 · 仍是科幻',
  },
];

const CATEGORY_META = {
  done: { label: '已实现', symbol: '✓' },
  partial: { label: '部分实现', symbol: '◐' },
  missed: { label: '落空', symbol: '✕' },
};

const FILTER_ORDER = ['all', 'done', 'partial', 'missed'];

function countByCategory() {
  const counts = { all: PREDICTIONS.length, done: 0, partial: 0, missed: 0 };
  for (const item of PREDICTIONS) counts[item.category] += 1;
  return counts;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function filterLabel(filter, counts) {
  if (filter === 'all') return `全部 ${counts.all}`;
  return `${CATEGORY_META[filter].label} ${counts[filter]}`;
}

export const app = {
  id: 'timecheck',
  title: '未来对照 TimeCheck 2026',
  shortTitle: 'TimeCheck 2026',
  subtitle: '时空校准器 · 现实校验模块',
  icon: 'assets/icons/timecheck.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 780, height: 560 },
  minSize: { width: 440, height: 360 },

  mount(container, ctx) {
    const counts = countByCategory();
    const score = (counts.done + counts.partial * 0.5) / counts.all;
    const scorePercent = Math.round(score * 100);

    const saved = ctx.getState({ filter: 'all', expanded: [] });
    let filter = FILTER_ORDER.includes(saved.filter) ? saved.filter : 'all';
    const expanded = new Set(Array.isArray(saved.expanded) ? saved.expanded.filter((id) => PREDICTIONS.some((p) => p.id === id)) : []);

    const root = document.createElement('div');
    root.className = 'app-root tc-app';

    const tabsHtml = FILTER_ORDER.map((key) => `
      <button type="button" class="tc-tab${key === filter ? ' is-active' : ''}" data-filter="${key}" role="tab" aria-selected="${key === filter}">
        ${escapeHtml(filterLabel(key, counts))}
      </button>
    `).join('');

    root.innerHTML = `
      <header class="tc-head">
        <div class="tc-head-top">
          <div class="tc-brand">
            <img class="tc-brand-icon" src="assets/icons/timecheck.svg" alt="" draggable="false">
            <div class="tc-brand-text">
              <h2 class="tc-title">时空校准器 <span class="tc-version">v2026.12</span></h2>
              <p class="tc-subtitle">现实校验模块 · 2026 现实信号接入 2003 概念机的桥梁</p>
            </div>
          </div>
          <span class="tc-signal"><i class="tc-signal-dot" aria-hidden="true"></i>现实信号已接入</span>
        </div>
        <div class="tc-calibration" aria-label="时空校准条">
          <div class="tc-cal-labels">
            <span>时间基准：2003 出厂预设</span>
            <span>2026.12 现实信号已接入</span>
          </div>
          <div class="tc-cal-track">
            <div class="tc-cal-fill"></div>
            <div class="tc-cal-scan" aria-hidden="true"></div>
          </div>
          <div class="tc-cal-note">
            <span>校准完成度 100%</span>
            <span>综合兑现度 <b>${scorePercent}%</b>（已实现计 1 分 · 部分实现计 0.5 分）</span>
          </div>
        </div>
        <div class="tc-stats" aria-label="预言统计">
          <div class="tc-stats-num"><b>${counts.all}</b><span>项当年预言</span></div>
          <div class="tc-stats-num tc-stats-num--done"><b>${counts.done}</b><span>已实现</span></div>
          <div class="tc-stats-num tc-stats-num--partial"><b>${counts.partial}</b><span>部分实现</span></div>
          <div class="tc-stats-num tc-stats-num--missed"><b>${counts.missed}</b><span>落空</span></div>
          <div class="tc-bar" role="img" aria-label="已实现 ${counts.done} 项，部分实现 ${counts.partial} 项，落空 ${counts.missed} 项">
            <span class="tc-bar-seg tc-bar-seg--done" style="flex:${counts.done}"></span>
            <span class="tc-bar-seg tc-bar-seg--partial" style="flex:${counts.partial}"></span>
            <span class="tc-bar-seg tc-bar-seg--missed" style="flex:${counts.missed}"></span>
          </div>
        </div>
      </header>
      <div class="tc-toolbar" role="tablist" aria-label="按校准结果筛选">${tabsHtml}</div>
      <div class="tc-list" id="tc-list" role="tabpanel" tabindex="-1"></div>
      <footer class="tc-foot">校准说明：预言取自约 2000 年前后流行的大众想象，判定按定性描述，不引用精确统计。</footer>
    `;

    const listEl = root.querySelector('#tc-list');
    const toolbarEl = root.querySelector('.tc-toolbar');

    function persist() {
      ctx.setState({ filter, expanded: [...expanded] });
    }

    function itemHtml(item, index) {
      const meta = CATEGORY_META[item.category];
      const open = expanded.has(item.id);
      const num = String(index + 1).padStart(2, '0');
      return `
        <article class="tc-item tc-item--${item.category}${open ? ' is-open' : ''}" data-id="${item.id}">
          <button type="button" class="tc-item-head" aria-expanded="${open}" aria-controls="tc-body-${item.id}">
            <span class="tc-num">${num}</span>
            <span class="tc-item-title">${escapeHtml(item.title)}</span>
            <span class="tc-chip tc-chip--${item.category}">${meta.symbol} ${meta.label}</span>
            <span class="tc-chevron" aria-hidden="true">▾</span>
          </button>
          <div class="tc-item-body" id="tc-body-${item.id}">
            <div class="tc-item-inner">
              <div class="tc-compare">
                <div class="tc-col tc-col--then">
                  <div class="tc-col-label">2003 年的说法</div>
                  <p class="tc-quote">“${escapeHtml(item.quote)}”</p>
                </div>
                <div class="tc-col tc-col--now">
                  <div class="tc-col-label">2026 年的实际</div>
                  <p class="tc-reality">${escapeHtml(item.reality)}</p>
                </div>
              </div>
              <div class="tc-verdict"><span class="tc-verdict-tag">校准结论</span><span>${escapeHtml(item.verdict)}</span></div>
            </div>
          </div>
        </article>
      `;
    }

    function renderList() {
      const items = filter === 'all' ? PREDICTIONS : PREDICTIONS.filter((item) => item.category === filter);
      listEl.innerHTML = items.map((item) => itemHtml(item, PREDICTIONS.indexOf(item))).join('');
      listEl.scrollTop = 0;
    }

    function syncTabs() {
      toolbarEl.querySelectorAll('.tc-tab').forEach((tab) => {
        const active = tab.dataset.filter === filter;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    toolbarEl.addEventListener('click', (event) => {
      const tab = event.target.closest('.tc-tab');
      if (!tab) return;
      const next = tab.dataset.filter;
      if (!FILTER_ORDER.includes(next) || next === filter) return;
      ctx.playSound('click');
      filter = next;
      syncTabs();
      renderList();
      persist();
    });

    listEl.addEventListener('click', (event) => {
      const head = event.target.closest('.tc-item-head');
      if (!head) return;
      const article = head.closest('.tc-item');
      const id = article.dataset.id;
      const willOpen = !expanded.has(id);
      if (willOpen) expanded.add(id);
      else expanded.delete(id);
      article.classList.toggle('is-open', willOpen);
      head.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      ctx.playSound('click');
      persist();
    });

    // 首次打开时默认不展开任何条目；保留已保存的展开状态
    renderList();
    container.appendChild(root);
  },

  unmount(container) {
    // 仅移除 DOM（由 wm 负责），内存态保留在 state.appStates 中
    container.replaceChildren();
  },
};
