// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/recycle.js
// 回收站：彩蛋文件列表 + 双击复古弹窗预览 + 清空确认（「这些未来还没有过时，确定删除？」）
// + 还原这些梦想；保留是否已清空状态
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

export const RECYCLE_FILES = [
  {
    id: 'f1',
    name: '永动机专利申请书.doc',
    ext: 'DOC',
    color: '#2b6fd6',
    size: '42 KB',
    date: '2003-06-18',
    preview: [
      '【发明名称】一种无需任何能源、可永久运转的机器',
      '【技术领域】本发明涉及永动机，具体涉及一种让邻居看了会沉默的永动机。',
      '',
      '【有益效果】本发明曾连续运转 11 秒：其中 10 秒是因为惯性，剩下 1 秒是因为大家都没眨眼。',
      '',
      '【审查员批注】请申请人先翻阅《热力学第二定律》第三章，再回来重新排队。',
    ].join('\n'),
  },
  {
    id: 'f2',
    name: '飞行汽车驾照(作废).jpg',
    ext: 'JPG',
    color: '#c2572b',
    size: '128 KB',
    date: '2003-09-02',
    preview: [
      '【证件名称】未来飞行汽车驾驶证',
      '【准驾车型】低空悬浮轿车 / 空中摩托车 / 飞行背包（需监护人陪同）',
      '【有效期】至 2020 年 12 月 31 日',
      '',
      '【备注】因空中高速尚在规划中，本驾照暂不能在真实路面上使用；如遇交警，请出示您的想象力。',
    ].join('\n'),
  },
  {
    id: 'f3',
    name: '火星移民首批排队号_2003.txt',
    ext: 'TXT',
    color: '#5b7a8f',
    size: '3 KB',
    date: '2003-04-01',
    preview: [
      '火星移民首批排队号：No. 000001 ~ 000100',
      '当前叫号：No. 000003',
      '预计办理窗口开放时间：另行通知',
      '',
      '温馨提示：',
      '1. 请自备氧气与干粮，排队期间请勿走开；',
      '2. 号码长期有效，可传给下一代继续排队；',
      '3. 如遇地球堵车，恕不另行通知。',
    ].join('\n'),
  },
  {
    id: 'f4',
    name: 'Windows_Longhorn_保密设计稿.ppt',
    ext: 'PPT',
    color: '#d4622a',
    size: '2.1 MB',
    date: '2003-10-27',
    preview: [
      '第 1 页：玻璃窗口！看起来很未来！',
      '第 2 页：侧边栏！可以放时钟和幻灯片！',
      '第 3 页：搜索框！什么都能搜！',
      '第 4 页：一个很酷的大时钟！',
      '第 5 页：抱歉，本页内容已被时间线折叠。',
      '',
      '（本文件为原创虚构彩蛋，仅借 2003 年的概念代号开个玩笑，与任何真实厂商无关。）',
    ].join('\n'),
  },
  {
    id: 'f5',
    name: '纸质报纸告别仪式邀请函.eml',
    ext: 'EML',
    color: '#3d8f6a',
    size: '6 KB',
    date: '2003-12-31',
    preview: [
      '主题：诚邀您参加纸质报纸告别仪式',
      '',
      '时间：2026 年 1 月 1 日（暂定）',
      '地点：您家楼下的报刊亭（如果还在的话）',
      '着装：舒适即可，不必携带报纸',
      '',
      '说明：仪式结束后，请将本邀请函打印出来留作纪念——我们猜您到时候还是会用纸。',
    ].join('\n'),
  },
  {
    id: 'f6',
    name: '海底城市看房团报名表.xls',
    ext: 'XLS',
    color: '#2c8a55',
    size: '58 KB',
    date: '2003-08-08',
    preview: [
      '【看房团】海底城市珊瑚大道 · 鲸鱼观测站 · 海底学区房',
      '集合地点：玻璃泡泡码头 3 号闸口',
      '集合时间：2003 年 8 月 8 日 08:00（台风顺延，海底不受影响）',
      '',
      '备注：名额有限，先到先得；请自备潜水服与好奇心。看房期间请勿敲打玻璃，以免吓到鲸鱼邻居。',
    ].join('\n'),
  },
];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const app = {
  id: 'recycle',
  title: '回收站',
  shortTitle: '回收站',
  subtitle: '被暂时搁置的未来',
  icon: 'assets/icons/recycle.svg',
  desktop: true,
  startMenu: null,
  defaultSize: { width: 540, height: 400 },
  minSize: { width: 340, height: 280 },

  mount(container, ctx) {
    const saved = ctx.getState({ emptied: false });
    let emptied = Boolean(saved.emptied);
    let selectedId = null;

    const root = document.createElement('div');
    root.className = 'app-root rc-app';
    root.innerHTML = `
      <div class="rc-toolbar">
        <button type="button" class="os-btn rc-clear-btn" id="rc-clear-btn">清空回收站</button>
        <button type="button" class="os-btn rc-restore-btn" id="rc-restore-btn">还原这些梦想</button>
        <span class="rc-toolbar-hint">双击文件可预览 2003 年的脑洞正文</span>
      </div>
      <div class="rc-body">
        <aside class="rc-side">
          <img class="rc-side-icon" src="assets/icons/recycle.svg" alt="" draggable="false">
          <div class="rc-side-title">回收站</div>
          <div class="rc-side-count" id="rc-count"></div>
          <p class="rc-side-tip">被暂时搁置的未来，<br>随时可以捡回来。</p>
        </aside>
        <section class="rc-pane" aria-label="回收站文件列表">
          <div class="rc-pane-head" aria-hidden="true">
            <span>名称</span><span>大小</span><span>删除日期</span>
          </div>
          <div class="rc-list" id="rc-list" role="listbox" aria-label="回收站文件"></div>
        </section>
      </div>
      <div class="rc-status" id="rc-status"></div>
    `;

    const listEl = root.querySelector('#rc-list');
    const countEl = root.querySelector('#rc-count');
    const statusEl = root.querySelector('#rc-status');
    const clearBtn = root.querySelector('#rc-clear-btn');
    const restoreBtn = root.querySelector('#rc-restore-btn');

    function persist() {
      ctx.setState({ emptied });
    }

    function renderFiles() {
      if (emptied) {
        listEl.innerHTML = `
          <div class="rc-empty">
            <img src="assets/icons/recycle.svg" alt="" draggable="false">
            <p class="rc-empty-title">空空如也，或许未来正在发生</p>
            <p class="rc-empty-sub">别担心，点击工具栏的「还原这些梦想」可以把它们都找回来。</p>
          </div>
        `;
      } else {
        listEl.innerHTML = RECYCLE_FILES.map((file) => `
          <button type="button" class="rc-row${file.id === selectedId ? ' is-selected' : ''}" role="option" aria-selected="${file.id === selectedId}" data-id="${file.id}" title="双击预览：${escapeHtml(file.name)}">
            <span class="rc-row-name">
              <span class="rc-file-badge" style="background:${file.color}">${file.ext}</span>
              <span class="rc-file-name">${escapeHtml(file.name)}</span>
            </span>
            <span class="rc-file-size">${escapeHtml(file.size)}</span>
            <span class="rc-file-date">${escapeHtml(file.date)}</span>
          </button>
        `).join('');
      }

      countEl.textContent = emptied ? '0 个对象' : `${RECYCLE_FILES.length} 个对象`;
      statusEl.textContent = emptied
        ? '对象：0 个 · 共 0 KB · 所有被搁置的未来都已暂时离开'
        : `对象：${RECYCLE_FILES.length} 个 · 共 2.3 MB · 所有文件均为原创虚构彩蛋`;
      clearBtn.disabled = emptied;
      restoreBtn.disabled = !emptied;
    }

    function findFile(id) {
      return RECYCLE_FILES.find((file) => file.id === id) || null;
    }

    async function previewFile(file) {
      if (!file) return;
      ctx.playSound('click');
      await ctx.showDialog({
        title: file.name,
        message: file.preview,
        type: 'info',
        confirmText: '关闭',
        cancelText: null,
      });
    }

    listEl.addEventListener('click', (event) => {
      const row = event.target.closest('.rc-row');
      if (!row) return;
      selectedId = row.dataset.id;
      ctx.playSound('click');
      listEl.querySelectorAll('.rc-row').forEach((el) => {
        const active = el.dataset.id === selectedId;
        el.classList.toggle('is-selected', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    });

    listEl.addEventListener('dblclick', (event) => {
      const row = event.target.closest('.rc-row');
      if (!row) return;
      previewFile(findFile(row.dataset.id));
    });

    listEl.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      const row = event.target.closest('.rc-row');
      if (!row) return;
      event.preventDefault();
      previewFile(findFile(row.dataset.id));
    });

    clearBtn.addEventListener('click', async () => {
      if (emptied) return;
      ctx.playSound('click');
      const confirmed = await ctx.showDialog({
        title: '清空回收站',
        message: '这些未来还没有过时，确定删除？',
        type: 'warning',
        confirmText: '确定清空',
        cancelText: '再想想',
      });
      if (!confirmed) return;
      emptied = true;
      selectedId = null;
      persist();
      renderFiles();
      ctx.playSound('minimize');
      ctx.showToast('回收站已清空 · 6 个未来暂时离开');
    });

    restoreBtn.addEventListener('click', () => {
      if (!emptied) return;
      emptied = false;
      persist();
      renderFiles();
      ctx.playSound('notify');
      ctx.showToast(`已还原 ${RECYCLE_FILES.length} 个被搁置的未来`);
    });

    renderFiles();
    container.appendChild(root);
  },

  unmount(container) {
    container.replaceChildren();
  },
};
