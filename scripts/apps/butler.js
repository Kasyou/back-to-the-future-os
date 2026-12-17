// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/butler.js
// 机器人管家：状态区 + 快捷指令 + 对话区 + 适配器状态 / 开发者接口说明面板
// 默认使用 local-butler 离线规则引擎；通过 ctx.agentBridge 与系统交互
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

const GREETING = [
  '您好，未来访客！我是 BTF-2003 号家用机器人管家，2003 年随这台未来概念机一起出厂，目前由本地规则引擎驱动（离线待命）。',
  '我可以帮您打开未来程序、切换主题、控制声音或关机。试试说：「打开未来对照」「切换到 Aero」「静音」。',
].join('\n');

const AGENT_SAMPLE = `window.BTF.registerAgent({
  name: 'my-agent',
  async send({ messages, context }) {
    // messages: [{ role: 'user' | 'butler', text }]
    // context: { openApps, activeApp, theme, muted, availableApps, availableThemes, time }
    const last = messages[messages.length - 1]?.text || '';
    if (last.includes('主题')) {
      return {
        text: '好的，这就为您换成 Aero 主题。',
        actions: [{ type: 'set-theme', theme: 'aero' }],
      };
    }
    return { text: '收到：' + last, actions: [] };
  },
});

window.BTF.resetAgent(); // 恢复默认 local-butler`;

const QUICK_CHIPS = [
  '打开 TimeCheck',
  '打开飞天汽车',
  '切换到 Aero',
  '切换到 Chrome',
  '回到 Luna',
  '静音',
];

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* 尝试降级方案 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export const app = {
  id: 'butler',
  title: '机器人管家',
  shortTitle: '机器人管家',
  subtitle: '本地规则引擎待命 · 可接入外部 Agent',
  icon: 'assets/icons/butler.svg',
  desktop: false,
  startMenu: 'left',
  defaultSize: { width: 680, height: 520 },
  minSize: { width: 400, height: 340 },

  mount(container, ctx) {
    const bridge = ctx.agentBridge;
    let st = ctx.getState({ messages: [], devOpen: false });
    if (!Array.isArray(st.messages) || st.messages.length === 0) {
      st = ctx.setState({ messages: [{ role: 'butler', text: GREETING, trace: [] }] });
    }
    let devOpen = Boolean(st.devOpen);
    let busy = false;
    let lastAdapterName = '';
    let copyResetTimer = 0;

    const root = document.createElement('div');
    root.className = 'app-root bt-app';
    root.innerHTML = `
      <header class="bt-status">
        <div class="bt-avatar"><img src="assets/icons/butler.svg" alt="" draggable="false"></div>
        <div class="bt-status-info">
          <div class="bt-name">BTF-2003 号 · 机器人管家</div>
          <div class="bt-state"><span class="bt-dot" aria-hidden="true"></span><span class="bt-state-text">本地规则引擎 · 离线待命</span></div>
        </div>
        <div class="bt-adapter-chip" title="当前 Agent 适配器">适配器：<b class="bt-adapter-name">local-butler</b></div>
      </header>
      <div class="bt-chips" role="group" aria-label="快捷指令">
        ${QUICK_CHIPS.map((say) => `<button type="button" class="bt-chip" data-say="${say}">${say}</button>`).join('')}
      </div>
      <div class="bt-chat" role="log" aria-live="polite" aria-label="对话记录"></div>
      <form class="bt-input-row" autocomplete="off">
        <input class="os-input bt-input" type="text" placeholder="输入指令，例如：打开未来对照 / 切换到 Aero / 静音" aria-label="对管家说" maxlength="200">
        <button class="os-btn os-btn--primary bt-send" type="submit">发送</button>
      </form>
      <section class="bt-dev">
        <button type="button" class="bt-dev-toggle" aria-expanded="false">
          <span class="bt-dev-arrow" aria-hidden="true">▸</span>
          <span>适配器状态 / 开发者接口说明</span>
          <span class="bt-dev-hint">window.BTF.registerAgent(adapter)</span>
        </button>
        <div class="bt-dev-panel" hidden>
          <div class="bt-dev-grid">
            <div><span class="bt-dev-k">当前适配器</span><b class="bt-dev-adapter">local-butler</b></div>
            <div><span class="bt-dev-k">运行类型</span><b class="bt-dev-kind">默认内置 · 离线规则引擎</b></div>
            <div><span class="bt-dev-k">支持动作</span><code>open-app · close-app · set-theme · set-muted · shutdown · bsod · start-screensaver</code></div>
            <div><span class="bt-dev-k">context 快照</span><code>openApps · activeApp · theme · muted · availableApps · availableThemes · time</code></div>
          </div>
          <p class="bt-dev-desc">默认离线适配器 <code>local-butler</code> 在本机解析中文 / 英文指令，不发起任何外部请求。接入外部 Agent 只需在浏览器控制台调用 <code>window.BTF.registerAgent(adapter)</code>：系统会在每次对话时自动注入 <code>context</code> 快照，并路由适配器返回的 <code>actions</code>；调用 <code>window.BTF.resetAgent()</code> 可切回默认适配器。</p>
          <div class="bt-dev-code-head">
            <span>控制台接入示例</span>
            <button type="button" class="os-btn bt-copy-btn">复制示例代码</button>
          </div>
          <pre class="bt-dev-code"><code></code></pre>
        </div>
      </section>
    `;

    const chatEl = root.querySelector('.bt-chat');
    const formEl = root.querySelector('.bt-input-row');
    const inputEl = root.querySelector('.bt-input');
    const sendBtn = root.querySelector('.bt-send');
    const adapterNameEl = root.querySelector('.bt-adapter-name');
    const stateTextEl = root.querySelector('.bt-state-text');
    const dotEl = root.querySelector('.bt-dot');
    const devToggle = root.querySelector('.bt-dev-toggle');
    const devArrow = root.querySelector('.bt-dev-arrow');
    const devPanel = root.querySelector('.bt-dev-panel');
    const devAdapterEl = root.querySelector('.bt-dev-adapter');
    const devKindEl = root.querySelector('.bt-dev-kind');
    const copyBtn = root.querySelector('.bt-copy-btn');
    const codeEl = root.querySelector('.bt-dev-code code');
    const chipButtons = [...root.querySelectorAll('.bt-chip')];

    codeEl.textContent = AGENT_SAMPLE;

    // ---------- 消息渲染 ----------

    function scrollToBottom() {
      chatEl.scrollTop = chatEl.scrollHeight;
    }

    function buildMessageNode(msg) {
      const isUser = msg.role === 'user';
      const wrap = document.createElement('div');
      wrap.className = `bt-msg bt-msg--${isUser ? 'user' : 'butler'}`;

      if (!isUser) {
        const avatar = document.createElement('img');
        avatar.className = 'bt-msg-avatar';
        avatar.src = 'assets/icons/butler.svg';
        avatar.alt = '';
        avatar.draggable = false;
        wrap.appendChild(avatar);
      }

      const bubble = document.createElement('div');
      bubble.className = 'bt-bubble';
      const textEl = document.createElement('p');
      textEl.className = 'bt-bubble-text';
      textEl.textContent = msg.text || '';
      bubble.appendChild(textEl);

      if (Array.isArray(msg.trace) && msg.trace.length) {
        const traceEl = document.createElement('div');
        traceEl.className = 'bt-trace';
        for (const line of msg.trace) {
          const lineEl = document.createElement('span');
          lineEl.className = 'bt-trace-line';
          lineEl.textContent = line;
          traceEl.appendChild(lineEl);
        }
        bubble.appendChild(traceEl);
      }

      wrap.appendChild(bubble);
      return wrap;
    }

    function renderMessages() {
      chatEl.replaceChildren();
      for (const msg of st.messages) {
        chatEl.appendChild(buildMessageNode(msg));
      }
      scrollToBottom();
    }

    function showTyping() {
      const wrap = document.createElement('div');
      wrap.className = 'bt-msg bt-msg--butler bt-typing';
      wrap.innerHTML = `
        <img class="bt-msg-avatar" src="assets/icons/butler.svg" alt="" draggable="false">
        <div class="bt-bubble bt-bubble--typing" aria-label="管家正在思考">
          <span class="bt-typing-dot"></span><span class="bt-typing-dot"></span><span class="bt-typing-dot"></span>
        </div>
      `;
      chatEl.appendChild(wrap);
      scrollToBottom();
    }

    function setBusy(flag) {
      inputEl.disabled = flag;
      sendBtn.disabled = flag;
      chipButtons.forEach((btn) => { btn.disabled = flag; });
      root.classList.toggle('is-busy', flag);
    }

    // ---------- 适配器状态 ----------

    function syncAdapter(info, { announce = false } = {}) {
      if (!info) return;
      const isDefault = Boolean(info.isDefault);
      adapterNameEl.textContent = info.name;
      devAdapterEl.textContent = info.name;
      stateTextEl.textContent = isDefault ? '本地规则引擎 · 离线待命' : `外部适配器 · ${info.name}`;
      devKindEl.textContent = isDefault ? '默认内置 · 离线规则引擎' : '外部已注册适配器（由控制台接入）';
      dotEl.classList.toggle('is-external', !isDefault);

      if (announce && info.name !== lastAdapterName) {
        const notice = isDefault
          ? '已恢复默认离线适配器 local-butler，本地规则引擎重新待命。'
          : `外部适配器「${info.name}」已接入，接下来的对话将由它接管；调用 window.BTF.resetAgent() 可切回本地管家。`;
        const current = ctx.getState({ messages: [] });
        st = ctx.setState({ messages: [...current.messages, { role: 'butler', text: notice, trace: [] }] });
        if (!busy) renderMessages();
      }
      lastAdapterName = info.name;
    }

    let unsubscribe = () => {};
    if (bridge) {
      syncAdapter(bridge.getInfo());
      unsubscribe = bridge.subscribe((info) => syncAdapter(info, { announce: true }));
    } else {
      stateTextEl.textContent = 'Agent Bridge 未就绪';
    }

    // ---------- 发送对话 ----------

    async function handleSend(rawText) {
      const content = String(rawText || '').trim();
      if (!content || busy) return;
      if (!bridge) {
        ctx.showToast('Agent Bridge 尚未初始化，无法发送对话。');
        return;
      }

      busy = true;
      setBusy(true);

      const current = ctx.getState({ messages: [] });
      st = ctx.setState({ messages: [...current.messages, { role: 'user', text: content }] });
      renderMessages();
      showTyping();
      ctx.playSound('click');

      try {
        const history = st.messages.map((m) => ({ role: m.role, text: m.text }));
        const result = await bridge.sendMessage(history);
        const trace = (result.actionResults || []).map((r) => {
          const arg = r.action?.app ? `(${r.action.app})` : r.action?.theme ? `(${r.action.theme})` : '';
          return `⚙ ${r.type}${arg} · ${r.detail} ${r.ok ? '✓' : '✗'}`;
        });
        const reply = {
          role: 'butler',
          text: result.text || '（适配器没有返回文字内容）',
          trace,
        };
        const latest = ctx.getState({ messages: [] });
        st = ctx.setState({ messages: [...latest.messages, reply] });
        renderMessages();
      } catch (err) {
        ctx.playSound('error');
        const latest = ctx.getState({ messages: [] });
        st = ctx.setState({
          messages: [
            ...latest.messages,
            { role: 'butler', text: `我的逻辑核心打了个喷嚏：${err?.message || err}。请稍后再试。`, trace: [] },
          ],
        });
        renderMessages();
      } finally {
        busy = false;
        setBusy(false);
        if (inputEl.isConnected) inputEl.focus({ preventScroll: true });
      }
    }

    formEl.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = inputEl.value;
      inputEl.value = '';
      handleSend(value);
    });

    chipButtons.forEach((btn) => {
      btn.addEventListener('click', () => handleSend(btn.dataset.say));
    });

    // ---------- 开发者说明面板 ----------

    function applyDevOpen() {
      devPanel.hidden = !devOpen;
      devToggle.setAttribute('aria-expanded', devOpen ? 'true' : 'false');
      devArrow.textContent = devOpen ? '▾' : '▸';
      root.classList.toggle('is-dev-open', devOpen);
    }

    devToggle.addEventListener('click', () => {
      devOpen = !devOpen;
      ctx.setState({ devOpen });
      applyDevOpen();
      ctx.playSound('click');
      if (devOpen) {
        chatEl.scrollTop = chatEl.scrollHeight;
      }
    });

    copyBtn.addEventListener('click', async () => {
      ctx.playSound('click');
      const ok = await copyText(AGENT_SAMPLE);
      window.clearTimeout(copyResetTimer);
      if (ok) {
        copyBtn.textContent = '已复制 ✓';
        ctx.showToast('示例代码已复制到剪贴板');
        copyResetTimer = window.setTimeout(() => { copyBtn.textContent = '复制示例代码'; }, 1800);
      } else {
        copyBtn.textContent = '复制失败';
        ctx.showToast('复制失败，请手动选中代码复制');
        copyResetTimer = window.setTimeout(() => { copyBtn.textContent = '复制示例代码'; }, 1800);
      }
    });

    // 初始状态
    applyDevOpen();
    renderMessages();

    container.appendChild(root);

    container.__btCleanup = () => {
      window.clearTimeout(copyResetTimer);
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  },

  unmount(container) {
    if (typeof container.__btCleanup === 'function') {
      container.__btCleanup();
      delete container.__btCleanup;
    }
  },
};
