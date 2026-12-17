// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/holo-messenger.js
// 「全息通讯 2003」：MSN Messenger / QQ 2003 左右分栏式全息聊天
//   · 3 位时空联系人剧本（data/holo-contacts.js）：2003 年的自己 /
//     月球广寒宫酒店前台小林 / 星际驾校王教练
//   · 剧本分支按钮 + 自由输入（本地关键词规则 + 人设吐槽）
//   · 读取 posts/index.json 播报最新日志并一键打开 blog
//   · 窗口抖动 Nudge（0.45s 外框高频抖动 + 系统提示音，2 秒冷却）
//   · 聊天记录与剧情节点通过 ctx.setState 持久化（关闭重开不丢）
// 依赖：data/holo-contacts.js（通过 ctx 调用系统能力）
// ============================================================

import { HOLO_CONTACTS } from '../../data/holo-contacts.js';

let msgSeq = 0;
let threadSeq = 0;

function newMsgId() {
  msgSeq += 1;
  return `hm-${Date.now().toString(36)}-${msgSeq}`;
}

function nowClock() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function sanitizeMessage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const from = raw.from === 'me' || raw.from === 'system' ? raw.from : 'contact';
  const text = typeof raw.text === 'string' ? raw.text : '';
  const action = raw.action && typeof raw.action === 'object'
    && typeof raw.action.label === 'string' && typeof raw.action.app === 'string'
    ? { label: raw.action.label, app: raw.action.app }
    : null;
  if (action && raw.action.params && typeof raw.action.params === 'object') {
    action.params = raw.action.params.slug ? { slug: String(raw.action.params.slug) } : undefined;
    if (!action.params) delete action.params;
  }
  if (!text && !action) return null;
  const out = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newMsgId(),
    from,
    text,
    at: typeof raw.at === 'string' && raw.at ? raw.at : nowClock(),
  };
  if (['glitch', 'coupon', 'post-card', 'action'].includes(raw.kind)) out.kind = raw.kind;
  if (action) out.action = action;
  return out;
}

export const app = {
  id: 'holo-messenger',
  title: '全息通讯 2003',
  shortTitle: '全息通讯',
  subtitle: '跨时空即时消息 · 3 位联系人',
  icon: 'assets/icons/holo-messenger.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 680, height: 500 },
  minSize: { width: 420, height: 360 },

  mount(container, ctx) {
    const contacts = Array.isArray(HOLO_CONTACTS) ? HOLO_CONTACTS : [];
    const contactMap = new Map(contacts.map((c) => [c.id, c]));
    let alive = true;

    const timers = new Set();
    function later(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (alive) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    // ---------- 初始状态（消息 / 剧情节点持久化） ----------

    function defaultThread(contact) {
      const startId = contact.startNode || 'start';
      const node = contact.nodes && contact.nodes[startId];
      const thread = { node: startId, messages: [] };
      let last = null;
      for (const text of (node && Array.isArray(node.messages) ? node.messages : [])) {
        last = { id: newMsgId(), from: 'contact', text, at: nowClock() };
        thread.messages.push(last);
      }
      if (node && node.action) {
        if (last) {
          last.action = { ...node.action };
          last.kind = last.kind || 'action';
        } else {
          thread.messages.push({ id: newMsgId(), from: 'contact', text: '', at: nowClock(), kind: 'action', action: { ...node.action } });
        }
      }
      return thread;
    }

    const saved = ctx.getState({ activeId: 'self-2003', threads: {} }) || {};
    const savedThreads = saved.threads && typeof saved.threads === 'object' ? saved.threads : {};
    const threads = {};
    for (const contact of contacts) {
      const raw = savedThreads[contact.id];
      if (raw && typeof raw === 'object' && Array.isArray(raw.messages)) {
        const nodeId = typeof raw.node === 'string' && contact.nodes && contact.nodes[raw.node] ? raw.node : (contact.startNode || 'start');
        const msgs = raw.messages.map(sanitizeMessage).filter(Boolean);
        threads[contact.id] = msgs.length ? { node: nodeId, messages: msgs } : defaultThread(contact);
      } else {
        threads[contact.id] = defaultThread(contact);
      }
    }
    let activeId = contactMap.has(saved.activeId) ? saved.activeId : (contacts[0] ? contacts[0].id : '');
    let glitching = false;
    let latestBusy = false;
    let glitchTimer = 0;
    let nudgeCooldownUntil = 0;
    let nudgeCooldownTimer = 0;
    let nudgeAnimTimer = 0;
    let latestPostCache = null;
    let latestPostPromise = null;

    function persist() {
      const plainThreads = {};
      for (const contact of contacts) plainThreads[contact.id] = threads[contact.id];
      ctx.setState({
        activeId,
        threads: JSON.parse(JSON.stringify(plainThreads)),
      });
    }

    function pushMessage(thread, msg) {
      const full = { id: newMsgId(), at: nowClock(), from: 'contact', text: '', ...msg };
      thread.messages.push(full);
      return full;
    }

    function appendNodeMessages(contact, thread, nodeId) {
      const node = contact.nodes && contact.nodes[nodeId];
      if (!node) return;
      let last = null;
      for (const text of (Array.isArray(node.messages) ? node.messages : [])) {
        last = pushMessage(thread, { from: 'contact', text });
      }
      if (node.action) {
        if (last) {
          last.action = { ...node.action };
          last.kind = last.kind || 'action';
        } else {
          pushMessage(thread, { from: 'contact', text: '', kind: 'action', action: { ...node.action } });
        }
      }
    }

    // ---------- DOM ----------

    const root = document.createElement('div');
    root.className = 'app-root holo-app';
    root.dataset.pane = 'list';
    root.innerHTML = `
      <div class="hm-layout">
        <aside class="hm-side" aria-label="全息联系人列表">
          <div class="hm-side-head">
            <div class="hm-brand-line"><span class="hm-brand-dot" aria-hidden="true"></span><b>HOLO MESSENGER 2003</b></div>
            <span class="hm-brand-sub">全息通讯 · 跨时空即时消息</span>
          </div>
          <div class="hm-contacts" role="listbox" aria-label="联系人"></div>
          <div class="hm-side-foot"><span class="hm-online-dot hm-online-dot--inline" aria-hidden="true"></span><span>3 位联系人 · 量子链路稳定</span></div>
        </aside>
        <section class="hm-chat" aria-label="聊天窗口">
          <header class="hm-chat-head">
            <button type="button" class="hm-back" aria-label="返回联系人列表">← 联系人</button>
            <div class="hm-peer">
              <div class="hm-avatar-wrap">
                <div class="hm-avatar hm-peer-avatar"><span class="hm-avatar-glyph"></span></div>
                <span class="hm-online-dot" aria-hidden="true"></span>
              </div>
              <div class="hm-peer-text">
                <b class="hm-peer-name"></b>
                <span class="hm-peer-sign"></span>
              </div>
            </div>
            <div class="hm-tools">
              <button type="button" class="hm-tool-btn hm-tool-btn--nudge hm-nudge-btn" title="发送窗口抖动（2 秒冷却）">📳 窗口抖动</button>
              <button type="button" class="hm-tool-btn hm-reset-btn" title="重置当前对话">↺ 重置对话</button>
            </div>
          </header>
          <div class="hm-messages" role="log" aria-live="polite" aria-label="聊天记录"></div>
          <div class="hm-glitch-overlay" aria-hidden="true"><span>SIGNAL CORRUPTED // 2026 LUNAR NODE</span></div>
          <div class="hm-quick" aria-label="快捷回复"></div>
          <form class="hm-form" autocomplete="off">
            <input class="hm-input" type="text" maxlength="200" placeholder="输入消息，或试试问「最新文章」「抖动」「飞行汽车」…" aria-label="输入消息">
            <button class="hm-send" type="submit">发送</button>
          </form>
        </section>
      </div>
    `;
    container.appendChild(root);

    const contactsEl = root.querySelector('.hm-contacts');
    const messagesEl = root.querySelector('.hm-messages');
    const quickEl = root.querySelector('.hm-quick');
    const formEl = root.querySelector('.hm-form');
    const inputEl = root.querySelector('.hm-input');
    const nudgeBtn = root.querySelector('.hm-nudge-btn');
    const resetBtn = root.querySelector('.hm-reset-btn');
    const backBtn = root.querySelector('.hm-back');
    const peerAvatarEl = root.querySelector('.hm-peer-avatar');
    const peerGlyphEl = root.querySelector('.hm-avatar-glyph');
    const peerNameEl = root.querySelector('.hm-peer-name');
    const peerSignEl = root.querySelector('.hm-peer-sign');

    // ---------- 联系人列表 / 头部 ----------

    function lastPreview(contact) {
      const thread = threads[contact.id];
      const msgs = thread && Array.isArray(thread.messages) ? thread.messages : [];
      for (let i = msgs.length - 1; i >= 0; i -= 1) {
        if (msgs[i].text) return msgs[i].text;
      }
      return contact.signature || '';
    }

    function renderContacts() {
      contactsEl.replaceChildren();
      for (const contact of contacts) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `hm-contact${contact.id === activeId ? ' is-active' : ''}`;
        btn.dataset.contactId = contact.id;
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', contact.id === activeId ? 'true' : 'false');

        const avatarWrap = document.createElement('span');
        avatarWrap.className = 'hm-avatar-wrap';
        const avatar = document.createElement('span');
        avatar.className = 'hm-avatar';
        avatar.dataset.theme = contact.theme || 'cyan';
        const glyph = document.createElement('span');
        glyph.className = 'hm-avatar-glyph';
        glyph.textContent = contact.glyph || contact.name.slice(0, 1);
        avatar.appendChild(glyph);
        const dot = document.createElement('span');
        dot.className = 'hm-online-dot';
        dot.setAttribute('aria-hidden', 'true');
        avatarWrap.append(avatar, dot);

        const info = document.createElement('span');
        info.className = 'hm-contact-info';
        const name = document.createElement('b');
        name.className = 'hm-contact-name';
        name.textContent = contact.name;
        const sign = document.createElement('span');
        sign.className = 'hm-contact-sign';
        sign.textContent = contact.signature || '';
        const preview = document.createElement('span');
        preview.className = 'hm-contact-preview';
        preview.textContent = lastPreview(contact);
        info.append(name, sign, preview);

        btn.append(avatarWrap, info);
        btn.addEventListener('click', () => selectContact(contact.id, { fromUser: true }));
        contactsEl.appendChild(btn);
      }
    }

    function renderPeerHeader() {
      const contact = contactMap.get(activeId);
      if (!contact) return;
      peerGlyphEl.textContent = contact.glyph || contact.name.slice(0, 1);
      peerAvatarEl.dataset.theme = contact.theme || 'cyan';
      peerNameEl.textContent = contact.name;
      peerSignEl.textContent = `${contact.signature || ''} · ${contact.statusText || '在线'}`;
    }

    // ---------- 消息渲染（全部 textContent，严格防 XSS） ----------

    function buildMessageEl(msg, contact) {
      const wrap = document.createElement('div');
      wrap.className = 'hm-msg';
      wrap.dataset.from = msg.from;
      if (msg.kind) wrap.classList.add(`hm-msg--${msg.kind}`);

      if (msg.from === 'system') {
        wrap.classList.add('hm-msg--system');
        const bubble = document.createElement('div');
        bubble.className = 'hm-bubble';
        bubble.textContent = msg.text;
        wrap.appendChild(bubble);
        return wrap;
      }

      const isMe = msg.from === 'me';
      wrap.classList.add(isMe ? 'hm-msg--me' : 'hm-msg--contact');
      const avatar = document.createElement('span');
      avatar.className = 'hm-msg-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      if (isMe) {
        avatar.textContent = '我';
      } else {
        avatar.dataset.theme = contact.theme || 'cyan';
        avatar.textContent = contact.glyph || '全';
      }

      const body = document.createElement('div');
      body.className = 'hm-msg-body';
      const meta = document.createElement('div');
      meta.className = 'hm-msg-meta';
      const who = document.createElement('span');
      who.textContent = isMe ? '我' : contact.name;
      const time = document.createElement('span');
      time.textContent = msg.at || '';
      meta.append(who, time);

      const bubble = document.createElement('div');
      bubble.className = 'hm-bubble';
      if (msg.kind === 'coupon') {
        const tag = document.createElement('div');
        tag.className = 'hm-coupon-tag';
        tag.textContent = 'LUNAR COUPON · 延期致歉电子券';
        bubble.appendChild(tag);
      } else if (msg.kind === 'post-card') {
        const tag = document.createElement('div');
        tag.className = 'hm-coupon-tag hm-coupon-tag--blog';
        tag.textContent = 'BLOG UPLINK · 最新日志播报';
        bubble.appendChild(tag);
      }
      if (msg.text) bubble.appendChild(document.createTextNode(msg.text));

      if (msg.action) {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'hm-action-btn';
        actionBtn.textContent = msg.action.label;
        actionBtn.addEventListener('click', () => {
          if (!alive) return;
          ctx.playSound?.('click');
          if (msg.action.app === 'blog') ctx.openApp('blog', msg.action.params || {});
          else ctx.openApp(msg.action.app, msg.action.params || {});
        });
        bubble.appendChild(document.createElement('br'));
        bubble.appendChild(actionBtn);
      }

      body.append(meta, bubble);
      wrap.append(avatar, body);
      return wrap;
    }

    function scrollBottom() {
      window.requestAnimationFrame(() => {
        if (!alive) return;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      });
    }

    function renderMessages() {
      const contact = contactMap.get(activeId);
      const thread = threads[activeId];
      messagesEl.replaceChildren();
      if (!contact || !thread) return;
      for (const msg of thread.messages) {
        messagesEl.appendChild(buildMessageEl(msg, contact));
      }
      scrollBottom();
    }

    function renderQuickReplies() {
      quickEl.replaceChildren();
      const contact = contactMap.get(activeId);
      const thread = threads[activeId];
      const node = contact && thread && contact.nodes ? contact.nodes[thread.node] : null;
      const options = node && Array.isArray(node.options) ? node.options : [];
      const label = document.createElement('span');
      label.className = 'hm-quick-label';
      label.textContent = '快捷回复：';
      quickEl.appendChild(label);
      if (!options.length) {
        const hint = document.createElement('span');
        hint.className = 'hm-quick-hint';
        hint.textContent = '剧情告一段落，可以自由打字聊聊，或点右上角「重置对话」重新开始。';
        quickEl.appendChild(hint);
        return;
      }
      for (const option of options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hm-quick-btn';
        btn.textContent = option.label;
        btn.disabled = latestBusy || glitching;
        btn.addEventListener('click', () => { void chooseOption(option); });
        quickEl.appendChild(btn);
      }
    }

    // ---------- 最新日志联动 ----------

    async function fetchLatestPost() {
      if (latestPostCache) return latestPostCache;
      if (!latestPostPromise) {
        latestPostPromise = fetch('posts/index.json', { cache: 'no-store' })
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data) => {
            const post = data && Array.isArray(data.posts) ? data.posts[0] : null;
            if (!post || typeof post.slug !== 'string' || !post.slug) throw new Error('文章索引为空');
            latestPostCache = {
              slug: post.slug,
              title: post.title || '未命名日志',
              date: post.date || '',
              category: post.category || '日志',
            };
            return latestPostCache;
          })
          .finally(() => { latestPostPromise = null; });
      }
      return latestPostPromise;
    }

    async function appendLatestPostReply(contact, thread) {
      let post = null;
      try {
        post = await fetchLatestPost();
      } catch {
        post = null;
      }
      if (!alive) return;
      if (!post) {
        pushMessage(thread, { from: 'contact', text: contact.postFallback || '未来的网络好像有点延迟，我没能翻到你的博客索引……' });
      } else {
        const prefix = contact.postPrefix || '我刚刚翻了下你的博客';
        const suffix = contact.postSuffix || '';
        pushMessage(thread, {
          from: 'contact',
          kind: 'post-card',
          text: `${prefix}——你最新的一篇日志是《${post.title}》（${post.date} · ${post.category}）。${suffix}`,
          action: { label: `打开我的日志：${post.title}`, app: 'blog', params: { slug: post.slug } },
        });
      }
      persist();
      if (activeId === contact.id) {
        renderMessages();
        renderQuickReplies();
        renderContacts();
        scrollBottom();
      }
      ctx.playSound?.('notify');
    }

    // ---------- 窗口抖动 Nudge ----------

    /**
     * 插入「窗口抖动」系统提示消息，并立即写入会话持久化状态（ctx.setState）。
     * 工具栏「窗口抖动」按钮与自由输入「抖动 / 震动」回抖共用此函数，
     * 保证系统提示消息与普通聊天记录一起在关闭重开后保留。
     */
    function appendNudgeSystemMessage(thread) {
      if (!thread) return null;
      const msg = pushMessage(thread, { from: 'system', text: '你发送了一个全息闪屏振动' });
      persist();
      return msg;
    }

    function triggerNudge({ sound = true } = {}) {
      const frame = container.closest('.window-frame') || container.closest('.window');
      if (frame) {
        frame.classList.remove('is-holo-nudging');
        void frame.offsetWidth;
        frame.classList.add('is-holo-nudging');
        if (nudgeAnimTimer) window.clearTimeout(nudgeAnimTimer);
        nudgeAnimTimer = window.setTimeout(() => {
          nudgeAnimTimer = 0;
          frame.classList.remove('is-holo-nudging');
        }, 520);
      }
      if (sound) ctx.playSound?.('notify');
    }

    function updateNudgeButton() {
      const remaining = Math.max(0, nudgeCooldownUntil - Date.now());
      const cooling = remaining > 0;
      nudgeBtn.disabled = cooling;
      nudgeBtn.setAttribute('aria-disabled', cooling ? 'true' : 'false');
      nudgeBtn.title = cooling ? `窗口抖动冷却中（${(remaining / 1000).toFixed(1)} 秒）` : '发送窗口抖动（2 秒冷却）';
    }

    function sendNudgeFromToolbar() {
      if (!alive || glitching) return;
      const now = Date.now();
      if (now < nudgeCooldownUntil) return;
      nudgeCooldownUntil = now + 2000;
      updateNudgeButton();
      if (nudgeCooldownTimer) window.clearTimeout(nudgeCooldownTimer);
      nudgeCooldownTimer = window.setTimeout(() => {
        nudgeCooldownTimer = 0;
        nudgeCooldownUntil = 0;
        if (alive) updateNudgeButton();
      }, 2050);
      triggerNudge({ sound: true });
      const thread = threads[activeId];
      if (thread) {
        appendNudgeSystemMessage(thread);
        renderMessages();
        renderContacts();
        scrollBottom();
      }
    }

    // ---------- 月球前台：乱码抖动 + 延期致歉电子券 ----------

    function runLunarGlitch(contact, thread) {
      glitching = true;
      root.classList.add('is-glitching');
      ctx.playSound?.('error');
      renderQuickReplies();
      const first = contact.glitchMessages && contact.glitchMessages[0]
        ? contact.glitchMessages[0]
        : '▒▒ 滋啦——信号乱码 ▒▒ 2026 月球度假区数据包校验失败 ▒▒';
      pushMessage(thread, { from: 'system', kind: 'glitch', text: first });
      persist();
      renderMessages();
      scrollBottom();
      if (glitchTimer) window.clearTimeout(glitchTimer);
      glitchTimer = later(() => {
        glitchTimer = 0;
        glitching = false;
        root.classList.remove('is-glitching');
        const second = contact.glitchMessages && contact.glitchMessages[1];
        if (second) pushMessage(thread, { from: 'contact', text: second });
        if (contact.couponMessage) {
          pushMessage(thread, {
            from: 'contact',
            kind: 'coupon',
            text: contact.couponMessage,
            action: contact.couponAction ? { ...contact.couponAction } : undefined,
          });
        }
        // 防止 action 为 undefined 时被 JSON 丢弃异常：正常存在
        persist();
        if (activeId === contact.id) {
          renderMessages();
          renderQuickReplies();
          renderContacts();
          scrollBottom();
        }
        renderPeerHeader();
      }, 850);
    }

    // ---------- 剧本选项 / 自由输入 ----------

    async function chooseOption(option) {
      if (!alive || !option || glitching || latestBusy) return;
      const contact = contactMap.get(activeId);
      const thread = threads[activeId];
      if (!contact || !thread) return;
      ctx.playSound?.('click');
      pushMessage(thread, { from: 'me', text: option.userText || option.label });
      renderMessages();
      scrollBottom();

      if (option.nudge) triggerNudge({ sound: true });

      if (option.special === 'latest-post') {
        latestBusy = true;
        renderQuickReplies();
        await appendLatestPostReply(contact, thread);
        if (!alive) return;
        if (option.next && contact.nodes && contact.nodes[option.next]) {
          thread.node = option.next;
          appendNodeMessages(contact, thread, option.next);
        }
        latestBusy = false;
        persist();
        renderContacts();
        renderMessages();
        renderQuickReplies();
        scrollBottom();
        return;
      }

      if (option.special === 'lunar-glitch') {
        if (option.next && contact.nodes && contact.nodes[option.next]) thread.node = option.next;
        persist();
        runLunarGlitch(contact, thread);
        return;
      }

      if (option.next && contact.nodes && contact.nodes[option.next]) {
        thread.node = option.next;
        appendNodeMessages(contact, thread, option.next);
      } else if (option.reply) {
        pushMessage(thread, { from: 'contact', text: option.reply });
      }
      persist();
      renderContacts();
      renderMessages();
      renderQuickReplies();
      scrollBottom();
      ctx.playSound?.('notify');
    }

    function findKeywordReply(contact, lowerText) {
      if (!Array.isArray(contact.keywordRules)) return null;
      for (const rule of contact.keywordRules) {
        if (!rule || typeof rule.pattern !== 'string') continue;
        try {
          if (new RegExp(rule.pattern, 'i').test(lowerText)) return rule;
        } catch { /* 忽略非法规则 */ }
      }
      return null;
    }

    function sendFreeText(rawText) {
      const text = String(rawText || '').trim();
      if (!text || glitching || latestBusy) return;
      const contact = contactMap.get(activeId);
      const thread = threads[activeId];
      if (!contact || !thread) return;
      inputEl.value = '';
      pushMessage(thread, { from: 'me', text });
      renderMessages();
      scrollBottom();

      // 1) 抖动 / 震动 → 回抖 + 系统消息（一并写入持久化状态）
      if (/(抖动|震动|抖一抖|闪屏|摇一摇|nudge|window shake)/i.test(text)) {
        appendNudgeSystemMessage(thread);
        triggerNudge({ sound: true });
        pushMessage(thread, { from: 'contact', text: contact.nudgeReply || '别抖啦！全息投影都要被你抖散架了！' });
        persist();
        renderContacts();
        renderMessages();
        renderQuickReplies();
        scrollBottom();
        ctx.playSound?.('notify');
        return;
      }

      // 2) 文章 / 博客 / 日志 / 最新 → 读取 posts/index.json 播报最新日志
      if (/(文章|博客|日志|最新|博文|post|blog)/i.test(text)) {
        latestBusy = true;
        renderQuickReplies();
        void appendLatestPostReply(contact, thread).finally(() => {
          if (!alive) return;
          latestBusy = false;
          persist();
          renderContacts();
          renderQuickReplies();
          if (activeId === contact.id) scrollBottom();
        });
        return;
      }

      // 3) 联系人关键词规则
      let replyText = '';
      let action = null;
      const rule = findKeywordReply(contact, text.toLowerCase());
      if (rule) {
        const pool = Array.isArray(rule.reply) ? rule.reply : [rule.reply];
        replyText = pool[thread.messages.length % Math.max(1, pool.length)] || String(pool[0] || '');
        if (rule.action) action = { ...rule.action };
      } else {
        const pool = Array.isArray(contact.fallbackReplies) && contact.fallbackReplies.length
          ? contact.fallbackReplies
          : ['……全息链路安静了一秒，对方似乎正在思考怎么回复你。'];
        replyText = pool[thread.messages.length % pool.length] || String(pool[0] || '');
      }
      const replyMsg = { from: 'contact', text: replyText };
      if (action) {
        replyMsg.action = action;
        replyMsg.kind = 'action';
      }
      pushMessage(thread, replyMsg);
      persist();
      renderContacts();
      renderMessages();
      renderQuickReplies();
      scrollBottom();
      ctx.playSound?.('notify');
    }

    // ---------- 切换联系人 / 重置 ----------

    function selectContact(id, { fromUser = false } = {}) {
      const prev = activeId;
      const contact = contactMap.get(id);
      if (!contact) return;
      if (fromUser) ctx.playSound?.('click');
      if (id !== prev) {
        activeId = id;
        root.dataset.pane = 'chat';
        renderContacts();
        renderPeerHeader();
        renderMessages();
        renderQuickReplies();
        scrollBottom();
        persist();
        // 切进「星际驾校 · 王教练」聊天时触发一次经典窗口抖动
        if (id === 'skycar-coach') triggerNudge({ sound: true });
      } else {
        root.dataset.pane = 'chat';
      }
    }

    function resetCurrentThread() {
      if (!alive) return;
      const contact = contactMap.get(activeId);
      const thread = threads[activeId];
      if (!contact || !thread) return;
      if (glitchTimer) {
        window.clearTimeout(glitchTimer);
        timers.delete(glitchTimer);
        glitchTimer = 0;
      }
      glitching = false;
      latestBusy = false;
      root.classList.remove('is-glitching');
      threads[activeId] = defaultThread(contact);
      persist();
      renderContacts();
      renderPeerHeader();
      renderMessages();
      renderQuickReplies();
      scrollBottom();
      ctx.playSound?.('click');
      ctx.showToast?.(`已重置与「${contact.name}」的对话`);
    }

    nudgeBtn.addEventListener('click', sendNudgeFromToolbar);
    resetBtn.addEventListener('click', resetCurrentThread);
    backBtn.addEventListener('click', () => {
      ctx.playSound?.('click');
      root.dataset.pane = 'list';
    });
    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      sendFreeText(inputEl.value);
    });

    // ---------- 初始化 ----------

    renderContacts();
    renderPeerHeader();
    renderMessages();
    renderQuickReplies();
    updateNudgeButton();

    function cleanup() {
      if (!alive) return;
      alive = false;
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
      if (nudgeCooldownTimer) window.clearTimeout(nudgeCooldownTimer);
      if (nudgeAnimTimer) window.clearTimeout(nudgeAnimTimer);
      const frame = container.closest('.window-frame') || container.closest('.window');
      if (frame) frame.classList.remove('is-holo-nudging');
      root.classList.remove('is-glitching');
    }
    container.__hmCleanup = cleanup;
  },

  unmount(container) {
    if (typeof container.__hmCleanup === 'function') {
      container.__hmCleanup();
      delete container.__hmCleanup;
    }
    container.replaceChildren();
  },
};
