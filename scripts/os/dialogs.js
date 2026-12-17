// ============================================================
// BackToTheFuture OS 2026 — scripts/os/dialogs.js
// 复古系统确认 / 提示模态弹窗（替代原生 alert / confirm）与轻提示 toast
// 依赖：state.js、audio.js
// ============================================================

import { playSound } from './audio.js';

const ICON_GLYPH = {
  info: 'i',
  confirm: '?',
  warning: '!',
  error: '×',
  success: '✓',
};

let titleSeq = 0;

/**
 * 显示复古模态弹窗。
 * @param {object} options
 * @param {string} [options.title]
 * @param {string} [options.message]
 * @param {'info'|'confirm'|'warning'|'error'|'success'} [options.type]
 * @param {string} [options.confirmText] 确认按钮文字
 * @param {string|null} [options.cancelText] 取消按钮文字；传 null / false 隐藏取消按钮
 * @returns {Promise<boolean>} 确认为 true，取消 / 关闭为 false（隐藏取消按钮时关闭视为 true）
 */
export function showDialog(options = {}) {
  const {
    title = '提示',
    message = '',
    type = 'info',
    confirmText = '确定',
    cancelText = '取消',
  } = options;

  const layer = document.getElementById('dialogs-layer') || document.body;
  const showCancel = cancelText !== null && cancelText !== false;
  const safeType = Object.prototype.hasOwnProperty.call(ICON_GLYPH, type) ? type : 'info';
  const titleId = `dialog-title-${(titleSeq += 1)}`;

  const backdrop = document.createElement('div');
  backdrop.className = 'dialog-backdrop';

  const dialog = document.createElement('div');
  dialog.className = 'dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', titleId);

  const titlebar = document.createElement('div');
  titlebar.className = 'dialog-titlebar';
  const titleSpan = document.createElement('span');
  titleSpan.id = titleId;
  titleSpan.textContent = title;
  titlebar.appendChild(titleSpan);

  const body = document.createElement('div');
  body.className = 'dialog-body';
  const icon = document.createElement('div');
  icon.className = `dialog-icon dialog-icon--${safeType}`;
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = ICON_GLYPH[safeType];
  const messageEl = document.createElement('div');
  messageEl.className = 'dialog-message';
  messageEl.textContent = message;
  body.append(icon, messageEl);

  const buttons = document.createElement('div');
  buttons.className = 'dialog-buttons';

  dialog.append(titlebar, body, buttons);
  backdrop.appendChild(dialog);

  // 叠放层级（多个弹窗同时存在时后开的在上）
  const existing = layer.querySelectorAll('.dialog-backdrop').length;
  backdrop.style.zIndex = String(10 + existing);

  return new Promise((resolve) => {
    let settled = false;
    let confirmBtn = null;
    let cancelBtn = null;

    const close = (result, withSound = true) => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKeydown, true);
      if (withSound) playSound('click');
      dialog.classList.add('is-leaving');
      backdrop.style.pointerEvents = 'none';
      window.setTimeout(() => {
        backdrop.remove();
      }, 150);
      resolve(result);
    };

    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close(showCancel ? false : true);
      } else if (event.key === 'Enter' && !event.isComposing) {
        // 仅当焦点不在按钮上时由全局回车触发确认，避免重复触发
        const active = document.activeElement;
        if (active === cancelBtn) return;
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    }

    if (showCancel) {
      cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'os-btn';
      cancelBtn.textContent = cancelText || '取消';
      cancelBtn.addEventListener('click', () => close(false));
      buttons.appendChild(cancelBtn);
    }

    confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'os-btn os-btn--primary';
    confirmBtn.textContent = confirmText || '确定';
    confirmBtn.addEventListener('click', () => close(true));
    buttons.appendChild(confirmBtn);

    backdrop.addEventListener('mousedown', (event) => {
      if (event.target === backdrop) close(showCancel ? false : true);
    });

    layer.appendChild(backdrop);
    document.addEventListener('keydown', onKeydown, true);

    // 聚焦确认按钮，便于键盘操作
    window.setTimeout(() => {
      if (!settled && confirmBtn) confirmBtn.focus({ preventScroll: true });
    }, 30);

    // 无障碍：记录初始焦点，关闭后无需强制恢复（窗口管理器自行维护焦点）
    backdrop.dataset.dialogType = safeType;
  });
}

/**
 * 显示轻量 toast 提示（自动淡出，最多同时保留 3 条）。
 */
export function showToast(text, duration = 2600) {
  const layer = document.getElementById('toast-layer');
  if (!layer) return;
  while (layer.children.length >= 3) {
    layer.firstElementChild?.remove();
  }
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.textContent = text;
  layer.appendChild(toast);
  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 320);
  }, Math.max(600, duration));
}
