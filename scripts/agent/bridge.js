// ============================================================
// BackToTheFuture OS 2026 — scripts/agent/bridge.js
// Agent adapter 注册中心、context 快照注入、系统动作路由
// 依赖：无（由 main.js 注入 getContext 与 actions 处理器）
// ============================================================

const VALID_ACTION_HINT = '{ type, app?, theme?, muted?, params? }';

export function createAgentBridge({ getContext, actions = {}, defaultAdapter } = {}) {
  if (typeof getContext !== 'function') {
    throw new TypeError('[bridge] createAgentBridge 需要 getContext 函数');
  }
  if (!defaultAdapter || typeof defaultAdapter.send !== 'function') {
    throw new TypeError('[bridge] createAgentBridge 需要 defaultAdapter（含 send 方法）');
  }

  let current = defaultAdapter;
  const listeners = new Set();

  function getInfo() {
    const isDefault = current === defaultAdapter;
    return {
      name: current.name,
      kind: isDefault ? 'default' : 'external',
      isDefault,
      defaultName: defaultAdapter.name,
    };
  }

  function notify() {
    const info = getInfo();
    for (const listener of [...listeners]) {
      try {
        listener(info);
      } catch (err) {
        console.error('[bridge] 适配器状态监听器出错：', err);
      }
    }
  }

  function validateAdapter(adapter) {
    if (!adapter || typeof adapter !== 'object') {
      throw new TypeError('registerAgent(adapter) 需要一个对象，包含 name 与 send 方法');
    }
    if (typeof adapter.name !== 'string' || !adapter.name.trim()) {
      throw new TypeError('adapter.name 必须是非空字符串');
    }
    if (typeof adapter.send !== 'function') {
      throw new TypeError('adapter.send 必须是 async ({ messages, context }) => ({ text, actions }) 函数');
    }
  }

  /** 注册外部适配器（返回最新适配器信息） */
  function register(adapter) {
    validateAdapter(adapter);
    current = { name: adapter.name.trim(), send: adapter.send.bind(adapter) };
    notify();
    return getInfo();
  }

  /** 切回默认 local-butler */
  function reset() {
    current = defaultAdapter;
    notify();
    return getInfo();
  }

  /** 订阅适配器切换（返回取消订阅函数） */
  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  /** 执行单个系统动作并返回统一结果 */
  async function executeAction(action) {
    if (!action || typeof action !== 'object' || typeof action.type !== 'string') {
      return { ok: false, type: null, detail: `无效的动作对象，应为 ${VALID_ACTION_HINT}` };
    }
    const handler = actions[action.type];
    if (typeof handler !== 'function') {
      return { ok: false, type: action.type, detail: `不支持的系统动作：${action.type}` };
    }
    try {
      const result = await handler(action);
      if (result && typeof result === 'object') {
        return {
          ok: result.ok !== false,
          type: action.type,
          detail: result.detail || (result.ok === false ? '执行失败' : '已执行'),
        };
      }
      return {
        ok: result !== false,
        type: action.type,
        detail: result === false ? '执行失败' : '已执行',
      };
    } catch (err) {
      return { ok: false, type: action.type, detail: String(err?.message || err) };
    }
  }

  /**
   * 向当前适配器发送对话，自动注入 context 快照，并顺序执行返回的 actions。
   * @param {Array<{role: 'user'|'butler', text: string}>} messages
   */
  async function sendMessage(messages = []) {
    const adapter = current;
    const context = getContext();
    const normalized = (Array.isArray(messages) ? messages : []).map((m) => ({
      role: m && m.role === 'user' ? 'user' : 'butler',
      text: String(m?.text ?? ''),
    }));

    let result;
    try {
      result = await adapter.send({ messages: normalized, context });
    } catch (err) {
      const wrapped = new Error(`适配器「${adapter.name}」调用失败：${err?.message || err}`);
      wrapped.cause = err;
      throw wrapped;
    }

    const text = result && typeof result.text === 'string' ? result.text : '';
    const actionList = Array.isArray(result?.actions) ? result.actions : [];
    const actionResults = [];
    for (const action of actionList) {
      const outcome = await executeAction(action);
      actionResults.push({ ...outcome, action });
    }
    return { text, actions: actionList, actionResults, adapter: adapter.name };
  }

  return {
    register,
    reset,
    getInfo,
    subscribe,
    sendMessage,
    executeAction,
    getContext,
  };
}
