// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/guestbook.js
// 「复古时光留言板」：2000 年代个人主页 / 贴吧楼层留言簿
//   · 默认本地模式：3 条 2003 穿越感初始留言 + 访客留言（昵称 / 心情单选 / 正文）
//     全部经 textContent 纯文本渲染（严格防 XSS），本地留言持久化 localStorage，
//     仅「自己刚发的本地留言」可删除
//   · 可选 Giscus 模式：profile.giscus.repoId 非空时自动加载官方
//     https://giscus.app/client.js 呈现 GitHub Discussions 全网留言，
//     同时保留顶部「复古本地草稿板」切换标签
// 依赖：data/profile.js（通过 ctx 调用系统能力）
// ============================================================

import profile from '../../data/profile.js';

export const GUESTBOOK_STORAGE_KEY = 'btf_guestbook_entries_v1';

export const GUESTBOOK_MOODS = [
  { id: 'happy', icon: '😊', label: '开心' },
  { id: 'future', icon: '🚀', label: '期待未来' },
  { id: 'think', icon: '🤔', label: '思考中' },
  { id: 'music', icon: '🎵', label: '听歌路过' },
  { id: 'checkin', icon: '✨', label: '打卡' },
];

export const GUESTBOOK_PRESETS = [
  {
    id: 'preset-1',
    floor: 1,
    nick: '2003 年网吧夜班少年',
    mood: 'future',
    text: '刚在网吧包夜学会做个人主页！听说 2026 年家家都有机器人管家，是真的吗？先来踩个脚印，期待未来！',
    time: '2003-08-16 23:42',
    local: false,
  },
  {
    id: 'preset-2',
    floor: 2,
    nick: '宁静海基地邮差',
    mood: 'checkin',
    text: '从月球静海送信路过：地球的蓝天草坡还是那么好看，记得查收你的登月舱位确认单。',
    time: '2026-12-17 08:15',
    local: false,
  },
  {
    id: 'preset-3',
    floor: 3,
    nick: '来自 2026 的路人',
    mood: 'music',
    text: '无意间闯进这台 2003 年概念机，玻璃高光、蓝天草坡和随身听都太对味了。给机主盖个章：未来还在路上，但这里已经很像未来了。',
    time: '2026-12-17 20:26',
    local: false,
  },
];

let localSeq = 0;

function getMood(id) {
  return GUESTBOOK_MOODS.find((m) => m.id === id) || GUESTBOOK_MOODS[0];
}

function formatStamp(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function readLocalGuestbookEntries(storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return [];
  try {
    const raw = store.getItem(GUESTBOOK_STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const moodIds = new Set(GUESTBOOK_MOODS.map((m) => m.id));
    const out = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const nick = String(item.nick ?? '').trim().slice(0, 24);
      const text = String(item.text ?? '').trim().slice(0, 500);
      if (!nick || !text) continue;
      const floor = Math.max(1, Math.floor(Number(item.floor) || (out.length + 4)));
      out.push({
        id: typeof item.id === 'string' && item.id ? item.id : `local-${Date.now().toString(36)}-${(localSeq += 1)}`,
        floor,
        nick,
        mood: moodIds.has(item.mood) ? item.mood : 'happy',
        text,
        time: typeof item.time === 'string' && item.time ? item.time : formatStamp(new Date()),
        local: true,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function writeLocalGuestbookEntries(entries, storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return;
  try {
    store.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(entries));
  } catch { /* 隐私模式等场景忽略 */ }
}

export const app = {
  id: 'guestbook',
  title: '时光留言板',
  shortTitle: '留言板',
  subtitle: '复古论坛楼层留言簿 · 本地 / GitHub 全网双模式',
  icon: 'assets/icons/guestbook.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 640, height: 520 },
  minSize: { width: 380, height: 360 },

  mount(container, ctx) {
    const giscus = profile && profile.giscus && typeof profile.giscus === 'object' ? profile.giscus : {};
    const giscusRepoId = String(giscus.repoId || '').trim();
    const giscusEnabled = Boolean(giscusRepoId);
    let localEntries = readLocalGuestbookEntries();
    let activeTab = giscusEnabled ? 'giscus' : 'local';
    let giscusLoaded = false;

    const root = document.createElement('div');
    root.className = 'app-root gb-app';
    root.innerHTML = `
      <header class="gb-top">
        <div class="gb-brand">
          <img class="gb-brand-icon" src="assets/icons/guestbook.svg" alt="" draggable="false">
          <div class="gb-brand-text">
            <b class="gb-brand-title">时光留言板</b>
            <span class="gb-brand-sub">TIME GUESTBOOK · 2003 → 2026</span>
          </div>
        </div>
        <div class="gb-tabs" role="tablist" aria-label="留言板模式" hidden>
          <button type="button" class="gb-tab" role="tab" data-gb-tab="local" aria-selected="false" aria-controls="gb-panel-local" tabindex="-1">复古本地草稿板</button>
          <button type="button" class="gb-tab" role="tab" data-gb-tab="giscus" aria-selected="false" aria-controls="gb-panel-giscus" tabindex="-1">GitHub 全网留言</button>
        </div>
      </header>
      <div class="gb-body">
        <section class="gb-panel gb-panel--local" id="gb-panel-local" role="tabpanel" aria-label="复古本地草稿板">
          <div class="gb-toolbar">
            <span class="gb-toolbar-count">共 <b data-count>3</b> 条留言 · 做文明冲浪网民，禁止灌水广告</span>
            <span class="gb-mode-tag">本地时光模式 · localStorage</span>
          </div>
          <div class="gb-list" data-list role="log" aria-live="polite" aria-label="留言列表"></div>
          <form class="gb-form" data-form novalidate autocomplete="off">
            <div class="gb-form-row">
              <label class="gb-field gb-field--name">
                <span class="gb-field-label">昵称</span>
                <input class="os-input gb-nick" name="nick" type="text" maxlength="24" placeholder="你的千禧网名" autocomplete="off">
              </label>
              <fieldset class="gb-moods">
                <legend class="gb-field-label">今日心情</legend>
                <div class="gb-mood-list">
                  ${GUESTBOOK_MOODS.map((mood, idx) => `
                    <label class="gb-mood" data-mood="${mood.id}">
                      <input class="gb-mood-input" type="radio" name="gb-mood" value="${mood.id}"${idx === 0 ? ' checked' : ''}>
                      <span class="gb-mood-chip">${mood.icon} ${mood.label}</span>
                    </label>
                  `).join('')}
                </div>
              </fieldset>
            </div>
            <div class="gb-form-row gb-form-row--msg">
              <label class="gb-field gb-field--msg">
                <span class="gb-field-label">留言内容</span>
                <textarea class="os-input gb-text" name="text" rows="2" maxlength="500" placeholder="写下一句来自你那个年代的话…（纯文本，最多 500 字）"></textarea>
              </label>
              <button type="submit" class="os-btn os-btn--primary gb-submit">盖上时光邮戳</button>
            </div>
            <p class="gb-error" data-error role="alert" hidden></p>
          </form>
          <p class="gb-footnote" data-footnote></p>
        </section>
        <section class="gb-panel gb-panel--giscus" id="gb-panel-giscus" role="tabpanel" aria-label="GitHub 全网留言" hidden>
          <div class="gb-giscus-head">
            <b>GitHub Discussions 全网留言</b>
            <span>由 Giscus 驱动 · 使用 GitHub 账号登录评论与互动</span>
          </div>
          <div class="gb-giscus-shell" data-giscus></div>
          <p class="gb-footnote gb-footnote--giscus">以上为 GitHub 全网留言板；顶部「复古本地草稿板」仍可切换回本机离线留言。</p>
        </section>
      </div>
    `;
    container.appendChild(root);

    const tabsEl = root.querySelector('.gb-tabs');
    const tabBtns = [...root.querySelectorAll('.gb-tab')];
    const localPanel = root.querySelector('#gb-panel-local');
    const giscusPanel = root.querySelector('#gb-panel-giscus');
    const countEl = root.querySelector('[data-count]');
    const listEl = root.querySelector('[data-list]');
    const formEl = root.querySelector('.gb-form');
    const nickInput = root.querySelector('.gb-nick');
    const textInput = root.querySelector('.gb-text');
    const moodInputs = [...root.querySelectorAll('.gb-mood-input')];
    const errorEl = root.querySelector('[data-error]');
    const footnoteEl = root.querySelector('[data-footnote]');
    const giscusShell = root.querySelector('[data-giscus]');

    // ---------- 本地留言渲染（纯 textContent，严格防 XSS） ----------

    function allEntries() {
      return [...GUESTBOOK_PRESETS, ...localEntries].sort((a, b) => a.floor - b.floor);
    }

    function buildEntryEl(entry) {
      const article = document.createElement('article');
      article.className = `gb-entry${entry.local ? ' is-local' : ''}`;
      article.dataset.floor = String(entry.floor);
      article.dataset.entryId = entry.id;
      article.dataset.mood = entry.mood;

      const floorEl = document.createElement('div');
      floorEl.className = 'gb-floor';
      floorEl.textContent = `#${entry.floor}`;
      floorEl.setAttribute('aria-label', `第 ${entry.floor} 楼`);

      const main = document.createElement('div');
      main.className = 'gb-entry-main';
      const head = document.createElement('div');
      head.className = 'gb-entry-head';

      const nickEl = document.createElement('b');
      nickEl.className = 'gb-entry-nick';
      nickEl.textContent = entry.nick;

      const mood = getMood(entry.mood);
      const moodEl = document.createElement('span');
      moodEl.className = 'gb-mood-tag';
      moodEl.dataset.mood = mood.id;
      moodEl.textContent = `${mood.icon} ${mood.label}`;

      const timeEl = document.createElement('time');
      timeEl.className = 'gb-entry-time';
      timeEl.textContent = entry.time;

      head.append(nickEl, moodEl, timeEl);

      if (entry.local) {
        const badge = document.createElement('span');
        badge.className = 'gb-local-badge';
        badge.textContent = '本地新帖';
        head.appendChild(badge);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'gb-delete-btn';
        delBtn.dataset.deleteId = entry.id;
        delBtn.setAttribute('aria-label', `删除第 ${entry.floor} 楼留言`);
        delBtn.title = '删除自己刚发的本地留言';
        delBtn.textContent = '删除';
        delBtn.addEventListener('click', () => deleteLocalEntry(entry.id));
        head.appendChild(delBtn);
      }

      const textEl = document.createElement('p');
      textEl.className = 'gb-entry-text';
      textEl.textContent = entry.text;

      main.append(head, textEl);
      article.append(floorEl, main);
      return article;
    }

    function renderEntries({ scrollToBottom = false } = {}) {
      const entries = allEntries();
      listEl.replaceChildren();
      for (const entry of entries) listEl.appendChild(buildEntryEl(entry));
      countEl.textContent = String(entries.length);
      if (scrollToBottom) {
        window.requestAnimationFrame(() => {
          listEl.scrollTop = listEl.scrollHeight;
        });
      }
    }

    function showError(message) {
      if (!message) {
        errorEl.hidden = true;
        errorEl.textContent = '';
        return;
      }
      errorEl.hidden = false;
      errorEl.textContent = message;
    }

    function deleteLocalEntry(id) {
      const idx = localEntries.findIndex((item) => item.id === id);
      if (idx < 0) return;
      localEntries.splice(idx, 1);
      writeLocalGuestbookEntries(localEntries);
      renderEntries();
      ctx.playSound?.('click');
      ctx.showToast?.('已删除这条本地留言');
    }

    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const nick = nickInput.value.trim();
      const text = textInput.value.trim();
      const checked = moodInputs.find((input) => input.checked);
      const mood = checked ? checked.value : 'happy';
      if (!nick) {
        showError('请先填写你的千禧昵称～');
        nickInput.focus({ preventScroll: true });
        return;
      }
      if (!text) {
        showError('留言内容不能为空，写点什么再盖上时光邮戳吧～');
        textInput.focus({ preventScroll: true });
        return;
      }
      if (nick.length > 24 || text.length > 500) {
        showError('昵称最多 24 字，留言最多 500 字。');
        return;
      }
      showError('');
      const maxFloor = allEntries().reduce((max, item) => Math.max(max, Number(item.floor) || 0), 0);
      const entry = {
        id: `local-${Date.now().toString(36)}-${(localSeq += 1)}`,
        floor: maxFloor + 1,
        nick: nick.slice(0, 24),
        mood: GUESTBOOK_MOODS.some((m) => m.id === mood) ? mood : 'happy',
        text: text.slice(0, 500),
        time: formatStamp(new Date()),
        local: true,
      };
      localEntries.push(entry);
      writeLocalGuestbookEntries(localEntries);
      renderEntries({ scrollToBottom: true });
      textInput.value = '';
      ctx.playSound?.('click');
      ctx.showToast?.('留言已盖上时光邮戳 ✨');
    });

    nickInput.addEventListener('input', () => showError(''));
    textInput.addEventListener('input', () => showError(''));

    // ---------- Giscus 模式（profile.giscus.repoId 非空时启用） ----------

    function loadGiscus() {
      if (!giscusEnabled || giscusLoaded) return;
      giscusLoaded = true;
      giscusShell.replaceChildren();
      const script = document.createElement('script');
      script.src = 'https://giscus.app/client.js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      const attrs = {
        'data-repo': giscus.repo || '',
        'data-repo-id': giscus.repoId || '',
        'data-category': giscus.category || '',
        'data-category-id': giscus.categoryId || '',
        'data-mapping': giscus.mapping || 'pathname',
        'data-strict': '0',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': 'light',
        'data-lang': 'zh-CN',
        'data-loading': 'lazy',
      };
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, String(value));
      script.addEventListener('error', () => {
        giscusLoaded = false;
        giscusShell.replaceChildren();
        const note = document.createElement('p');
        note.className = 'gb-giscus-error';
        note.textContent = 'Giscus 脚本加载失败，请检查网络连接或 data/profile.js 中的 giscus 配置。';
        giscusShell.appendChild(note);
      });
      giscusShell.appendChild(script);
    }

    function setTab(tab, { silent = false } = {}) {
      const next = giscusEnabled && tab === 'giscus' ? 'giscus' : 'local';
      activeTab = next;
      root.dataset.tab = next;
      for (const btn of tabBtns) {
        const active = btn.dataset.gbTab === next;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.tabIndex = active ? 0 : -1;
      }
      localPanel.hidden = next !== 'local';
      giscusPanel.hidden = next !== 'giscus';
      if (!silent) ctx.playSound?.('click');
      if (next === 'giscus') loadGiscus();
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.gbTab === activeTab) return;
        setTab(btn.dataset.gbTab);
      });
    });

    // ---------- 初始化 ----------

    if (giscusEnabled) {
      tabsEl.hidden = false;
      footnoteEl.textContent = '当前为「复古本地草稿板」：留言仅保存在这台设备的 localStorage，可随时切换顶部「GitHub 全网留言」。';
    } else {
      tabsEl.hidden = true;
      footnoteEl.textContent = '当前为本地时光留言簿（数据仅保存在这台设备的 localStorage）。以后把 data/profile.js 中 giscus 的 repo / repoId / category / categoryId 填好并重新部署，即可自动升级为 GitHub 全网留言。';
    }

    renderEntries();
    if (giscusEnabled) {
      setTab('giscus', { silent: true });
    } else {
      root.dataset.tab = 'local';
      localPanel.hidden = false;
      giscusPanel.hidden = true;
    }

    container.__gbCleanup = () => {
      // 没有全局监听 / 定时器；Giscus iframe 与脚本随窗口 DOM 一起移除
    };
  },

  unmount(container) {
    if (typeof container.__gbCleanup === 'function') {
      container.__gbCleanup();
      delete container.__gbCleanup;
    }
    container.replaceChildren();
  },
};
