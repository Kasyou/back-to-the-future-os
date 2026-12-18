// ============================================================
// BackToTheFuture OS 2026 — scripts/lib/giscus.js
// 零依赖 Giscus（GitHub Discussions）共享挂载工具
//   · 时光留言板固定 term: "guestbook"
//   · 每篇博客文章 / 专题独立 term: "post:<slug>"（mapping="specific", strict="1"）
// ============================================================

/**
 * 校验 profile.giscus 四项核心参数是否已配置完整。
 * @param {object} giscus
 * @returns {boolean}
 */
export function isGiscusConfigured(giscus) {
  if (!giscus || typeof giscus !== 'object') return false;
  const required = ['repo', 'repoId', 'category', 'categoryId'];
  return required.every((key) => typeof giscus[key] === 'string' && giscus[key].trim().length > 0);
}

/**
 * 在指定容器挂载 Giscus 评论组件。
 * 强制使用 data-mapping="specific" + data-term + data-strict="1"，确保不同页面/文章严格隔离。
 * @param {HTMLElement | null} container
 * @param {object} giscus
 * @param {{ term: string, theme?: string, lang?: string, onError?: (err: Event) => void }} options
 * @returns {boolean}
 */
export function mountGiscus(container, giscus, { term, theme = 'light', lang = 'zh-CN', onError } = {}) {
  if (!container || !isGiscusConfigured(giscus)) return false;
  const cleanTerm = String(term ?? '').trim();
  if (!cleanTerm) return false;

  container.replaceChildren();

  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';

  const attrs = {
    'data-repo': giscus.repo.trim(),
    'data-repo-id': giscus.repoId.trim(),
    'data-category': giscus.category.trim(),
    'data-category-id': giscus.categoryId.trim(),
    'data-mapping': 'specific',
    'data-term': cleanTerm,
    'data-strict': '1',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': theme,
    'data-lang': lang,
    'data-loading': 'lazy',
  };

  for (const [key, value] of Object.entries(attrs)) {
    script.setAttribute(key, String(value));
  }

  script.addEventListener('error', (event) => {
    container.replaceChildren();
    const note = document.createElement('p');
    note.className = 'giscus-error';
    note.textContent = 'Giscus 评论脚本加载失败，请检查网络连接，或确认仓库已安装 Giscus App。';
    container.appendChild(note);
    if (typeof onError === 'function') onError(event);
  });

  container.appendChild(script);
  return true;
}
