// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/blog.js
// 「我的日志」：双栖个人博客（名片 / 分类 / 搜索 / 时间线 / 阅读器 / 专注阅读）
// 数据来源：data/profile.js、posts/index.json、posts/*.md、rss.xml
// 依赖：data/profile.js、scripts/lib/markdown.js（通过 ctx 调用系统能力）
// ============================================================

import profile from '../../data/profile.js';
import { renderMarkdown, escapeHtml } from '../lib/markdown.js';
import { isGiscusConfigured, mountGiscus } from '../lib/giscus.js';

const ALL = '全部';
const DEFAULT_CATEGORIES = ['作品展示', '技术折腾', '思考随笔'];
const FONT_SIZES = ['sm', 'md', 'lg'];
const DEFAULT_TITLE = 'BackToTheFuture OS 2026 — 回到过去想象中的未来';

let indexCache = null;
const postCache = new Map();

async function fetchIndex() {
  if (!indexCache) {
    indexCache = (async () => {
      const res = await fetch('posts/index.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`加载文章索引失败（HTTP ${res.status}）`);
      const data = await res.json();
      if (!data || !Array.isArray(data.posts)) throw new Error('文章索引格式不正确');
      return data;
    })();
  }
  try {
    return await indexCache;
  } catch (err) {
    indexCache = null; // 允许重试
    throw err;
  }
}

function stripFrontmatter(text) {
  const normalized = String(text ?? '').replace(/\r\n?/g, '\n');
  const match = normalized.match(/^---\n[\s\S]*?\n---[ \t]*(?:\n|$)/);
  return (match ? normalized.slice(match[0].length) : normalized).trim();
}

async function loadPostContent(slug, index) {
  if (postCache.has(slug)) return postCache.get(slug);
  const meta = index.posts.find((item) => item.slug === slug);
  if (!meta) return null;
  const res = await fetch(meta.file, { cache: 'no-store' });
  if (!res.ok) throw new Error(`加载文章失败（HTTP ${res.status}）`);
  const raw = await res.text();
  const html = renderMarkdown(stripFrontmatter(raw));
  const result = { meta, html };
  postCache.set(slug, result);
  return result;
}

function safeLink(url) {
  const value = String(url ?? '').trim();
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value;
  return '#';
}

/** 复制纯文本到剪贴板：优先 Clipboard API，失败时回退到隐藏 textarea + execCommand */
async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch { /* 回退到 execCommand */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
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

function sanitizeState(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fontSize = FONT_SIZES.includes(src.fontSize) ? src.fontSize : 'md';
  const view = src.view === 'post' && typeof src.slug === 'string' && src.slug ? 'post' : 'list';
  return {
    view,
    slug: view === 'post' ? src.slug : null,
    category: typeof src.category === 'string' && src.category ? src.category : ALL,
    query: typeof src.query === 'string' ? src.query : '',
    tag: typeof src.tag === 'string' && src.tag ? src.tag : null,
    fontSize,
  };
}

export const app = {
  id: 'blog',
  title: '我的日志',
  shortTitle: '我的日志',
  subtitle: '双栖个人博客 · 技术折腾与思考随笔',
  icon: 'assets/icons/blog.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 840, height: 580 },
  minSize: { width: 460, height: 360 },

  mount(container, ctx) {
    const saved = sanitizeState(ctx.getState({
      view: 'list', slug: null, category: ALL, query: '', tag: null, fontSize: 'md',
    }));

    let state = { ...saved };
    let pendingParams = ctx.params && typeof ctx.params === 'object' ? { ...ctx.params } : null;
    let index = null;
    let posts = [];
    let categories = [...DEFAULT_CATEGORIES];
    let alive = true;
    let token = 0;
    let currentPost = null;
    let focusOpen = false;
    let mainEl = null;
    let searchInput = null;
    let searchClear = null;
    let backTopEl = null;
    let lightboxEl = null;
    let tocCollapsed = false;
    const copyTimers = new Map();
    const BACKTOP_THRESHOLD = 260;

    const root = document.createElement('div');
    root.className = 'app-root blog-app';
    root.dataset.font = state.fontSize;
    root.innerHTML = '<div class="blog-boot"><span class="blog-spinner" aria-hidden="true"></span><p>正在翻阅日志本…</p></div>';
    container.appendChild(root);
    let overlayEl = null;

    // ---------- 持久化 / 标题 / Hash ----------

    function persist() {
      ctx.setState({
        view: state.view,
        slug: state.slug,
        category: state.category,
        query: state.query,
        tag: state.tag,
        fontSize: state.fontSize,
      });
    }

    function updateTitle(postMeta) {
      if (state.view === 'post' && postMeta) {
        document.title = `${postMeta.title} · 我的日志`;
      } else {
        document.title = profile.site?.title || DEFAULT_TITLE;
      }
    }

    function syncHash() {
      const target = state.view === 'post' && state.slug
        ? `#/post/${encodeURIComponent(state.slug)}`
        : '#/blog';
      if (location.hash !== target) {
        location.hash = target;
      }
    }

    // ---------- 专注阅读覆盖层 ----------

    function onDocKeydown(event) {
      // 灯箱打开时 Esc 由灯箱自己的捕获监听处理（只关灯箱，不退出专注阅读）
      if (lightboxEl) return;
      if (event.key === 'Escape' && focusOpen) {
        event.preventDefault();
        event.stopPropagation();
        closeFocus(true);
      }
    }

    function onOverlayClick(event) {
      const zoomImg = event.target.closest('.md-img');
      if (zoomImg) {
        event.preventDefault();
        openLightbox(zoomImg.currentSrc || zoomImg.src, zoomImg.alt || '文章图片');
        return;
      }
      if (event.target.closest('.bf-exit')) {
        ctx.playSound('click');
        closeFocus(false);
        return;
      }
      const fontBtn = event.target.closest('.bf-font-btn');
      if (fontBtn) {
        ctx.playSound('click');
        setFontSize(fontBtn.dataset.bfFont);
      }
    }

    function openFocus() {
      if (!currentPost || state.view !== 'post') return;
      if (!focusOpen) {
        focusOpen = true;
        overlayEl = document.createElement('div');
        overlayEl.className = 'blog-focus-overlay';
        overlayEl.setAttribute('role', 'dialog');
        overlayEl.setAttribute('aria-modal', 'true');
        overlayEl.setAttribute('aria-label', '专注阅读模式');
        overlayEl.addEventListener('click', onOverlayClick);
        document.body.appendChild(overlayEl);
        document.addEventListener('keydown', onDocKeydown, true);
      }
      overlayEl.dataset.font = state.fontSize;
      overlayEl.tabIndex = -1;
      renderFocusOverlay();
      overlayEl.focus({ preventScroll: true });
    }

    function renderFocusOverlay() {
      if (!focusOpen || !overlayEl || !currentPost) return;
      const { meta, html } = currentPost;
      overlayEl.innerHTML = `
        <div class="bf-bar">
          <div class="bf-bar-left">
            <span class="bf-badge">专注阅读</span>
            <span class="bf-title">${escapeHtml(meta.title)}</span>
          </div>
          <div class="bf-bar-right">
            <span class="bf-readtime">${escapeHtml(meta.date)} · ${escapeHtml(String(meta.readingTime || 1))} 分钟</span>
            <div class="bf-font-group" role="group" aria-label="阅读字号">
              <button type="button" class="bf-font-btn" data-bf-font="sm" aria-pressed="${state.fontSize === 'sm'}" title="小号字">A-</button>
              <button type="button" class="bf-font-btn" data-bf-font="md" aria-pressed="${state.fontSize === 'md'}" title="默认字号">默认</button>
              <button type="button" class="bf-font-btn" data-bf-font="lg" aria-pressed="${state.fontSize === 'lg'}" title="大号字">A+</button>
            </div>
            <button type="button" class="bf-exit">退出专注阅读 <kbd>Esc</kbd></button>
          </div>
        </div>
        <div class="bf-scroll">
          <article class="bf-paper">
            <header class="bf-head">
              <div class="bf-meta">${escapeHtml(meta.category)} · ${escapeHtml(meta.date)}</div>
              <h1 class="bf-h1">${escapeHtml(meta.title)}</h1>
              ${meta.summary ? `<p class="bf-summary">${escapeHtml(meta.summary)}</p>` : ''}
            </header>
            <div class="md-body bf-body">${html}</div>
            <footer class="bf-foot">— 完 —　·　按 Esc 或点击右上角退出专注阅读</footer>
          </article>
        </div>
        <button type="button" class="bf-backtop" aria-label="回到文章顶部" aria-hidden="true" tabindex="-1">↑ 顶部</button>
      `;
      const scrollEl = overlayEl.querySelector('.bf-scroll');
      if (scrollEl) {
        scrollEl.scrollTop = 0;
        enhanceArticle(overlayEl.querySelector('.bf-paper'), { scrollEl, idPrefix: 'focus' });
        const focusBackTop = overlayEl.querySelector('.bf-backtop');
        if (focusBackTop) {
          focusBackTop.addEventListener('click', () => {
            ctx.playSound('click');
            scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
          });
          scrollEl.addEventListener('scroll', () => {
            const show = scrollEl.scrollTop > BACKTOP_THRESHOLD;
            focusBackTop.classList.toggle('is-visible', show);
            focusBackTop.setAttribute('aria-hidden', show ? 'false' : 'true');
            focusBackTop.tabIndex = show ? 0 : -1;
          }, { passive: true });
        }
      }
      syncFontButtons();
    }

    function closeFocus(withSound = false) {
      if (!focusOpen) return;
      focusOpen = false;
      closeLightbox(false);
      document.removeEventListener('keydown', onDocKeydown, true);
      if (overlayEl) {
        overlayEl.removeEventListener('click', onOverlayClick);
        overlayEl.remove();
        overlayEl = null;
      }
      if (withSound) ctx.playSound('click');
    }

    // ---------- 字号 ----------

    function syncFontButtons() {
      root.querySelectorAll('.blog-font-btn').forEach((btn) => {
        const active = btn.dataset.font === state.fontSize;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (overlayEl) {
        overlayEl.querySelectorAll('.bf-font-btn').forEach((btn) => {
          const active = btn.dataset.bfFont === state.fontSize;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
    }

    function setFontSize(size) {
      if (!FONT_SIZES.includes(size) || size === state.fontSize) return;
      state.fontSize = size;
      persist();
      root.dataset.font = size;
      if (overlayEl) overlayEl.dataset.font = size;
      syncFontButtons();
    }

    // ---------- 回到顶部悬浮按钮 ----------

    function updateBackTop() {
      if (!backTopEl) return;
      const show = state.view === 'post' && Boolean(mainEl) && mainEl.scrollTop > BACKTOP_THRESHOLD;
      backTopEl.classList.toggle('is-visible', show);
      backTopEl.setAttribute('aria-hidden', show ? 'false' : 'true');
      backTopEl.tabIndex = show ? 0 : -1;
    }

    // ---------- 外壳与侧栏 ----------

    function buildShell() {
      mainEl = null;
      const nickname = escapeHtml(profile.nickname || 'Jamie');
      const signature = escapeHtml(profile.signature || '');
      const avatar = escapeHtml(profile.avatar || 'assets/icons/avatar-default.svg');
      const socials = Array.isArray(profile.socials) ? profile.socials : [];
      const tagSet = new Set();
      let totalWords = 0;
      for (const post of posts) {
        totalWords += post.wordCount || 0;
        for (const tag of post.tags || []) tagSet.add(tag);
      }
      const catButtons = [ALL, ...categories].map((cat) => {
        const count = cat === ALL ? posts.length : posts.filter((post) => post.category === cat).length;
        return `<button type="button" class="blog-cat" data-cat="${escapeHtml(cat)}" aria-pressed="false"><span class="blog-cat-name">${escapeHtml(cat)}</span><span class="blog-cat-count">${count}</span></button>`;
      }).join('');

      root.innerHTML = `
        <div class="blog-layout">
        <aside class="blog-side" aria-label="博主信息与筛选">
          <section class="blog-card">
            <img class="blog-avatar" src="${avatar}" alt="${nickname} 的头像" loading="lazy" decoding="async" draggable="false">
            <div class="blog-card-text">
              <h2 class="blog-nickname">${nickname}</h2>
              <p class="blog-signature">${signature}</p>
            </div>
            <div class="blog-stats">
              <span><b>${posts.length}</b> 篇文章</span>
              <span><b>${categories.length}</b> 个分类</span>
              <span><b>${tagSet.size}</b> 个标签</span>
              <span><b>${totalWords}</b> 字</span>
            </div>
            <div class="blog-socials">
              ${socials.map((item) => {
                const url = escapeHtml(safeLink(item.url));
                const blank = /^https?:/i.test(String(item.url || '')) ? ' target="_blank" rel="noopener noreferrer"' : '';
                return `<a class="blog-social" href="${url}"${blank}>${escapeHtml(item.label || 'Link')}</a>`;
              }).join('')}
            </div>
          </section>
          <section class="blog-side-block blog-side-block--cats">
            <h3 class="blog-side-title">文章分类</h3>
            <nav class="blog-cats" aria-label="文章分类">${catButtons}</nav>
          </section>
          <section class="blog-side-block blog-side-block--search">
            <h3 class="blog-side-title">本地搜索</h3>
            <div class="blog-search">
              <input class="blog-search-input" type="search" placeholder="搜标题 / 摘要 / 标签…" aria-label="本地关键词搜索" value="${escapeHtml(state.query)}" autocomplete="off" spellcheck="false">
              <button type="button" class="blog-search-clear" data-clear-query aria-label="清空搜索"${state.query ? '' : ' hidden'}>×</button>
            </div>
          </section>
          <section class="blog-side-block blog-side-block--links">
            <a class="blog-rss" href="rss.xml" target="_blank" rel="noopener noreferrer"><span class="blog-rss-dot" aria-hidden="true"></span>RSS 订阅</a>
          </section>
        </aside>
        <main class="blog-main" id="blog-main" tabindex="-1"></main>
        </div>
        <button type="button" class="blog-backtop" data-backtop aria-label="回到文章顶部" aria-hidden="true" tabindex="-1">↑ 顶部</button>
      `;

      mainEl = root.querySelector('#blog-main');
      backTopEl = root.querySelector('.blog-backtop');
      searchInput = root.querySelector('.blog-search-input');
      searchClear = root.querySelector('.blog-search-clear');
      mainEl.addEventListener('scroll', updateBackTop, { passive: true });
      searchInput.addEventListener('input', () => {
        state.query = searchInput.value;
        searchClear.hidden = !state.query;
        if (state.view !== 'list') {
          closeFocus(false);
          renderList({ updateHash: true });
        } else {
          renderList({ updateHash: false, scrollTop: false });
        }
      });
      syncSidebar();
    }

    function syncSidebar() {
      root.querySelectorAll('.blog-cat').forEach((btn) => {
        const active = btn.dataset.cat === state.category;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (searchInput && searchInput.value !== state.query) searchInput.value = state.query;
      if (searchClear) searchClear.hidden = !state.query;
    }

    // ---------- 列表视图 ----------

    function getFilteredPosts() {
      const query = state.query.trim().toLowerCase();
      return posts.filter((post) => {
        if (state.category !== ALL && post.category !== state.category) return false;
        if (state.tag && !(post.tags || []).includes(state.tag)) return false;
        if (query) {
          const haystack = [post.title, post.summary, post.category, ...(post.tags || [])].join(' ').toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });
    }

    function listItemHtml(post, idx = 0) {
      const [year = '', month = '', day = ''] = String(post.date || '').split('-');
      const tags = (post.tags || []).map((tag) => `<button type="button" class="blog-tag" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('');
      return `
        <article class="blog-item" data-open-post="${escapeHtml(post.slug)}" tabindex="0" role="link" aria-label="阅读文章：${escapeHtml(post.title)}" style="--i:${Math.min(idx, 8)}">
          <div class="blog-item-date" aria-hidden="true"><b>${escapeHtml(day)}</b><span>${escapeHtml(year)}.${escapeHtml(month)}</span></div>
          <div class="blog-item-body">
            <div class="blog-item-badges">
              ${post.pinned ? '<span class="blog-badge blog-badge--pin">置顶</span>' : ''}
              <span class="blog-badge blog-badge--cat">${escapeHtml(post.category)}</span>
              <span class="blog-item-readtime">${escapeHtml(String(post.readingTime || 1))} 分钟读完 · ${escapeHtml(String(post.wordCount || 0))} 字</span>
            </div>
            <h2 class="blog-item-title">${escapeHtml(post.title)}</h2>
            <p class="blog-item-summary">${escapeHtml(post.summary || '')}</p>
            <div class="blog-item-foot">
              <div class="blog-item-tags">${tags}</div>
              <span class="blog-item-more">阅读全文 →</span>
            </div>
          </div>
        </article>
      `;
    }

    function renderList({ updateHash = true, scrollTop = true } = {}) {
      closeLightbox(false);
      closeFocus(false);
      root.classList.remove('is-reading');
      state.view = 'list';
      state.slug = null;
      persist();
      if (updateHash) syncHash();
      updateTitle(null);
      syncSidebar();
      if (!mainEl) return;

      const filtered = getFilteredPosts();
      const bannerSrc = profile.banner || 'assets/wallpapers/aero.jpg';
      const banner = escapeHtml(bannerSrc);
      const chipList = [];
      if (state.category !== ALL) {
        chipList.push(`<span class="blog-filter-chip">分类：${escapeHtml(state.category)} <button type="button" data-cat="${ALL}" aria-label="清除分类筛选">×</button></span>`);
      }
      if (state.tag) {
        chipList.push(`<span class="blog-filter-chip">标签：#${escapeHtml(state.tag)} <button type="button" data-clear-tag aria-label="清除标签筛选">×</button></span>`);
      }
      if (state.query.trim()) {
        chipList.push(`<span class="blog-filter-chip">搜索：「${escapeHtml(state.query.trim())}」 <button type="button" data-clear-query aria-label="清除搜索">×</button></span>`);
      }
      const updated = index?.updated ? ` · 更新于 ${escapeHtml(index.updated)}` : '';

      mainEl.innerHTML = `
        <div class="blog-view blog-list-view">
          <header class="blog-banner" role="button" tabindex="0" aria-label="查看博客横幅大图" title="点击查看大图">
            <img class="blog-banner-img" src="${banner}" alt="博客横幅" loading="lazy" decoding="async" draggable="false">
            <div class="blog-banner-inner">
              <span class="blog-banner-eyebrow">BACK TO THE FUTURE · MY LOG</span>
              <h1 class="blog-banner-title">我的日志</h1>
              <p class="blog-banner-sub">${escapeHtml(profile.site?.description || profile.signature || '')}</p>
              <div class="blog-banner-meta">
                <span>共 ${posts.length} 篇文章${updated}</span>
                <span>当前显示 ${filtered.length} 篇</span>
              </div>
            </div>
          </header>
          ${chipList.length ? `<div class="blog-active-filters">${chipList.join('')}</div>` : ''}
          <section class="blog-timeline" aria-label="文章时间线">
            ${filtered.length
              ? filtered.map((post, idx) => listItemHtml(post, idx)).join('')
              : '<div class="blog-empty"><b>没有找到匹配的文章</b><span>换个关键词，或者清空当前筛选试试。</span><button type="button" class="os-btn" data-reset-filters>清空筛选条件</button></div>'}
          </section>
        </div>
      `;
      if (scrollTop) mainEl.scrollTop = 0;
      updateBackTop();
    }

    // ---------- 阅读视图 ----------

    function renderPostView(loaded) {
      const { meta, html } = loaded;
      const idx = posts.findIndex((item) => item.slug === meta.slug);
      const newer = idx > 0 ? posts[idx - 1] : null;
      const older = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null;
      const tagChips = (meta.tags || []).map((tag) => `<button type="button" class="blog-tag blog-tag--lg" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`).join('');
      const cat = escapeHtml(meta.category || '');

      root.classList.add('is-reading');
      mainEl.innerHTML = `
        <div class="blog-view blog-post-view">
          <div class="blog-reader-bar">
            <button type="button" class="blog-tool blog-tool--back" data-back-list><span aria-hidden="true">←</span> 返回列表</button>
            <div class="blog-tools">
              <button type="button" class="blog-tool" data-copy-link title="复制这篇文章的直达链接">复制直达链接</button>
              <div class="blog-font-group" role="group" aria-label="阅读字号">
                <button type="button" class="blog-font-btn" data-font="sm" aria-pressed="${state.fontSize === 'sm'}" title="小号字">A-</button>
                <button type="button" class="blog-font-btn" data-font="md" aria-pressed="${state.fontSize === 'md'}" title="默认字号">默认</button>
                <button type="button" class="blog-font-btn" data-font="lg" aria-pressed="${state.fontSize === 'lg'}" title="大号字">A+</button>
              </div>
              <button type="button" class="blog-tool blog-tool--primary" data-focus-toggle title="全屏柔和纸感阅读（Esc 退出）">专注阅读</button>
            </div>
          </div>
          <article class="blog-article">
            <header class="blog-article-head">
              <div class="blog-article-badges">
                ${meta.pinned ? '<span class="blog-badge blog-badge--pin">置顶</span>' : ''}
                <button type="button" class="blog-badge blog-badge--cat blog-badge-btn" data-cat="${cat}">${cat}</button>
                <span class="blog-article-date">${escapeHtml(meta.date || '')}</span>
                <span class="blog-article-read">${escapeHtml(String(meta.readingTime || 1))} 分钟读完 · ${escapeHtml(String(meta.wordCount || 0))} 字</span>
              </div>
              <h1 class="blog-article-title">${escapeHtml(meta.title)}</h1>
              ${meta.summary ? `<p class="blog-article-summary">${escapeHtml(meta.summary)}</p>` : ''}
            </header>
            <div class="md-body blog-article-body">${html}</div>
            <footer class="blog-article-foot">
              <div class="blog-article-tags"><span class="blog-tags-label">标签</span>${tagChips}</div>
              <nav class="blog-post-nav" aria-label="上一篇与下一篇">
                ${newer
                  ? `<button type="button" class="blog-nav-card blog-nav-card--prev" data-open-post="${escapeHtml(newer.slug)}"><span class="blog-nav-label">← 上一篇（更新）</span><b>${escapeHtml(newer.title)}</b></button>`
                  : '<span class="blog-nav-card is-empty"><span class="blog-nav-label">← 上一篇</span><b>已经是最新一篇啦</b></span>'}
                ${older
                  ? `<button type="button" class="blog-nav-card blog-nav-card--next" data-open-post="${escapeHtml(older.slug)}"><span class="blog-nav-label">下一篇（更早）→</span><b>${escapeHtml(older.title)}</b></button>`
                  : '<span class="blog-nav-card is-empty"><span class="blog-nav-label">下一篇 →</span><b>已经是最早一篇啦</b></span>'}
              </nav>
              <div class="blog-article-actions">
                <button type="button" class="blog-tool" data-back-list>← 返回文章列表</button>
                <button type="button" class="blog-tool" data-copy-link>复制直达链接</button>
              </div>
            </footer>
            <section class="blog-comments" aria-label="文章评论区">
              <header class="blog-comments-head">
                <h2 class="blog-comments-title">文章评论</h2>
                <span class="blog-comments-sub">独立评论线程：<code>post:${escapeHtml(meta.slug)}</code> · 使用 GitHub 账号登录互动</span>
              </header>
              <div class="blog-comments-shell" data-blog-giscus></div>
            </section>
          </article>
        </div>
      `;
      mainEl.scrollTop = 0;
      root.dataset.font = state.fontSize;
      syncFontButtons();
      const articleEl = mainEl.querySelector('.blog-article');
      if (articleEl) {
        enhanceArticle(articleEl, { scrollEl: mainEl, idPrefix: 'post' });
      }
      const commentsShell = mainEl.querySelector('[data-blog-giscus]');
      if (commentsShell) {
        if (isGiscusConfigured(profile.giscus)) {
          mountGiscus(commentsShell, profile.giscus, { term: `post:${meta.slug}` });
        } else {
          commentsShell.innerHTML = '<p class="blog-comments-empty">尚未配置 Giscus 评论参数（见 data/profile.js）。</p>';
        }
      }
      updateBackTop();
    }

    function renderNotFound(slug) {
      root.classList.add('is-reading');
      document.title = '未找到文章 · 我的日志';
      mainEl.innerHTML = `
        <div class="blog-view">
          <div class="blog-not-found">
            <span class="blog-not-found-code">404 · 时间线偏移</span>
            <b>没有找到这篇文章</b>
            <p>文章「${escapeHtml(slug)}」可能被时间线带走了，或者链接里有一个小小的拼写错误。</p>
            <button type="button" class="os-btn os-btn--primary" data-back-list>← 返回文章列表</button>
          </div>
        </div>
      `;
      mainEl.scrollTop = 0;
      updateBackTop();
    }

    async function renderPost(slug, { updateHash = true } = {}) {
      const myToken = ++token;
      closeFocus(false);
      state.view = 'post';
      state.slug = slug;
      persist();
      if (updateHash) syncHash();
      syncSidebar();
      if (!mainEl) return;
      mainEl.innerHTML = '<div class="blog-boot"><span class="blog-spinner" aria-hidden="true"></span><p>正在展开文章…</p></div>';
      mainEl.scrollTop = 0;

      if (!posts.some((post) => post.slug === slug)) {
        if (myToken !== token || !alive) return;
        currentPost = null;
        renderNotFound(slug);
        return;
      }

      try {
        const loaded = await loadPostContent(slug, index);
        if (myToken !== token || !alive) return;
        if (!loaded) {
          currentPost = null;
          renderNotFound(slug);
          return;
        }
        currentPost = loaded;
        updateTitle(loaded.meta);
        renderPostView(loaded);
        if (focusOpen) renderFocusOverlay();
      } catch (err) {
        if (myToken !== token || !alive) return;
        currentPost = null;
        document.title = '加载失败 · 我的日志';
        mainEl.innerHTML = `
          <div class="blog-view">
            <div class="blog-not-found">
              <b>文章加载失败</b>
              <p>${escapeHtml(err?.message || '未知错误')}</p>
              <div class="blog-error-actions">
                <button type="button" class="os-btn os-btn--primary" data-retry-post="${escapeHtml(slug)}">重试</button>
                <button type="button" class="os-btn" data-back-list>← 返回文章列表</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    // ---------- 文章增强：代码块一键复制 / 自动目录 / 图片灯箱 ----------

    function resetCopyTimer(btn) {
      if (copyTimers.has(btn)) {
        window.clearTimeout(copyTimers.get(btn));
        copyTimers.delete(btn);
      }
    }

    function clearCopyTimers() {
      for (const timer of copyTimers.values()) window.clearTimeout(timer);
      copyTimers.clear();
    }

    function enhanceCodeBlocks(body) {
      body.querySelectorAll('pre').forEach((pre) => {
        const host = pre.closest('.md-code-block') || pre.parentElement;
        if (!host || host.querySelector(':scope > .blog-copy-btn')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'blog-copy-btn';
        btn.textContent = '复制';
        btn.title = '复制这段代码';
        btn.setAttribute('aria-label', '复制代码');
        btn.addEventListener('click', async (event) => {
          event.preventDefault();
          event.stopPropagation();
          const codeEl = pre.querySelector('code') || pre;
          const ok = await copyText(codeEl.textContent || '');
          resetCopyTimer(btn);
          btn.textContent = ok ? '已复制' : '复制失败';
          btn.classList.toggle('is-copied', ok);
          btn.classList.toggle('is-copy-failed', !ok);
          ctx.playSound?.(ok ? 'click' : 'error');
          const timer = window.setTimeout(() => {
            copyTimers.delete(btn);
            btn.textContent = '复制';
            btn.classList.remove('is-copied', 'is-copy-failed');
          }, 1500);
          copyTimers.set(btn, timer);
        });
        host.appendChild(btn);
      });
    }

    function buildToc(body, scrollEl, idPrefix) {
      const headings = [...body.querySelectorAll('.md-h2, .md-h3')];
      if (headings.length < 2) return;
      headings.forEach((heading, index) => {
        heading.id = `${idPrefix}-h-${index + 1}`;
      });
      const toc = document.createElement('nav');
      toc.className = `blog-toc${tocCollapsed ? ' is-collapsed' : ''}`;
      toc.setAttribute('aria-label', '文章目录');
      const itemsHtml = headings.map((heading, index) => {
        const level = heading.tagName.toLowerCase() === 'h3' ? 'h3' : 'h2';
        return `<li class="blog-toc-item blog-toc-item--${level}"><button type="button" class="blog-toc-link" data-toc-index="${index}">${escapeHtml(heading.textContent || '')}</button></li>`;
      }).join('');
      toc.innerHTML = `
        <button type="button" class="blog-toc-toggle" aria-expanded="${tocCollapsed ? 'false' : 'true'}" title="折叠 / 展开目录">
          <span class="blog-toc-label">目录</span>
          <span class="blog-toc-count">${headings.length} 节</span>
          <span class="blog-toc-arrow" aria-hidden="true">▾</span>
        </button>
        <ol class="blog-toc-list">${itemsHtml}</ol>
      `;
      toc.addEventListener('click', (event) => {
        const toggle = event.target.closest('.blog-toc-toggle');
        if (toggle) {
          event.preventDefault();
          tocCollapsed = !tocCollapsed;
          toc.classList.toggle('is-collapsed', tocCollapsed);
          toggle.setAttribute('aria-expanded', tocCollapsed ? 'false' : 'true');
          ctx.playSound?.('click');
          return;
        }
        const link = event.target.closest('.blog-toc-link');
        if (!link) return;
        event.preventDefault();
        const heading = headings[Number(link.dataset.tocIndex)];
        if (!heading || !scrollEl) return;
        const scRect = scrollEl.getBoundingClientRect();
        const hRect = heading.getBoundingClientRect();
        const offset = scrollEl === mainEl ? 52 : 14;
        const top = scrollEl.scrollTop + (hRect.top - scRect.top) - offset;
        scrollEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        heading.classList.remove('is-toc-target');
        void heading.offsetWidth;
        heading.classList.add('is-toc-target');
        window.setTimeout(() => heading.classList.remove('is-toc-target'), 1200);
        ctx.playSound?.('click');
      });
      body.parentNode?.insertBefore(toc, body);
    }

    function enhanceArticle(scopeEl, { scrollEl, idPrefix }) {
      if (!scopeEl) return;
      const body = scopeEl.querySelector('.md-body');
      if (!body) return;
      enhanceCodeBlocks(body);
      buildToc(body, scrollEl, idPrefix);
    }

    // ---------- 复古「2003 图片查看器」灯箱 ----------

    function onLightboxKeydown(event) {
      if (event.key !== 'Escape' || !lightboxEl) return;
      event.preventDefault();
      event.stopPropagation();
      closeLightbox(true);
    }

    function openLightbox(src, caption = '') {
      if (!src) return;
      closeLightbox(false);
      const el = document.createElement('div');
      el.className = 'blog-lightbox';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '2003 图片查看器');
      el.innerHTML = `
        <div class="bl-frame">
          <div class="bl-titlebar">
            <span class="bl-title-icon" aria-hidden="true"></span>
            <span class="bl-title">2003 图片查看器</span>
            <span class="bl-caption">${escapeHtml(caption || '图片预览')}</span>
            <button type="button" class="bl-close" aria-label="关闭图片查看器">×</button>
          </div>
          <div class="bl-stage">
            <img class="bl-img" src="${escapeHtml(src)}" alt="${escapeHtml(caption || '图片预览')}" draggable="false">
          </div>
          <div class="bl-status">
            <span>点击遮罩或按 Esc 关闭</span>
            <span>2003 图片查看器 · 原始比例适配</span>
          </div>
        </div>
      `;
      el.addEventListener('click', (event) => {
        if (event.target === el || event.target.closest('.bl-close')) {
          closeLightbox(true);
        }
      });
      document.body.appendChild(el);
      lightboxEl = el;
      window.addEventListener('keydown', onLightboxKeydown, true);
      ctx.playSound?.('click');
    }

    function closeLightbox(withSound = false) {
      if (!lightboxEl) return;
      window.removeEventListener('keydown', onLightboxKeydown, true);
      lightboxEl.remove();
      lightboxEl = null;
      if (withSound) ctx.playSound?.('click');
    }

    // ---------- 路由参数（main.js Hash 路由 / 管家 / 其他应用） ----------

    function handleExternalParams(params) {
      if (!params || typeof params !== 'object') return;
      if (!index) {
        pendingParams = { ...(pendingParams || {}), ...params };
        return;
      }
      if (typeof params.slug === 'string' && params.slug) {
        if (state.view === 'post' && state.slug === params.slug && currentPost?.meta?.slug === params.slug) {
          updateTitle(currentPost.meta);
          if (location.hash !== `#/post/${encodeURIComponent(params.slug)}`) syncHash();
          return;
        }
        renderPost(params.slug, { updateHash: true });
        return;
      }
      if (params.latest) {
        const latest = posts[0];
        if (!latest) return;
        if (state.view === 'post' && state.slug === latest.slug && currentPost?.meta?.slug === latest.slug) {
          updateTitle(currentPost.meta);
          return;
        }
        renderPost(latest.slug, { updateHash: true });
        return;
      }
      if (params.view === 'list') {
        if (state.view === 'list') {
          updateTitle(null);
          return;
        }
        renderList({ updateHash: !params.fromRoute });
      }
    }

    container.__blogHandleParams = (params) => handleExternalParams(params);

    // ---------- 交互事件（事件委托） ----------

    function applyTagFilter(tag) {
      if (!tag) return;
      ctx.playSound('click');
      state.category = ALL;
      state.tag = tag;
      state.query = '';
      renderList({ updateHash: true });
    }

    async function copyDirectLink() {
      if (!state.slug) return;
      const url = `${location.origin}${location.pathname}#/post/${encodeURIComponent(state.slug)}`;
      ctx.playSound('click');
      const ok = await copyText(url);
      ctx.showToast(ok ? '直达链接已复制到剪贴板' : `复制失败，请手动复制：${url}`, ok ? 2400 : 4200);
    }

    async function onClick(event) {
      const target = event.target;

      // 正文图片 / 博客横幅 → 复古 2003 图片查看器灯箱
      const mdImg = target.closest('.md-img');
      if (mdImg) {
        event.preventDefault();
        openLightbox(mdImg.currentSrc || mdImg.src, mdImg.alt || '文章图片');
        return;
      }
      const bannerEl = target.closest('.blog-banner');
      if (bannerEl) {
        const bannerImg = bannerEl.querySelector('.blog-banner-img');
        if (bannerImg) {
          openLightbox(bannerImg.currentSrc || bannerImg.src, bannerImg.alt || '博客横幅');
        }
        return;
      }

      // 回到顶部悬浮按钮
      if (target.closest('[data-backtop]')) {
        ctx.playSound('click');
        if (mainEl) mainEl.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const tagBtn = target.closest('[data-tag]');
      if (tagBtn) {
        event.preventDefault();
        applyTagFilter(tagBtn.dataset.tag || '');
        return;
      }

      const postEl = target.closest('[data-open-post]');
      if (postEl) {
        event.preventDefault();
        const slug = postEl.dataset.openPost;
        if (slug && !(state.view === 'post' && state.slug === slug)) {
          ctx.playSound('click');
          await renderPost(slug, { updateHash: true });
        }
        return;
      }

      if (target.closest('[data-back-list]')) {
        ctx.playSound('click');
        renderList({ updateHash: true });
        return;
      }

      if (target.closest('[data-copy-link]')) {
        await copyDirectLink();
        return;
      }

      const fontBtn = target.closest('.blog-font-btn');
      if (fontBtn) {
        ctx.playSound('click');
        setFontSize(fontBtn.dataset.font);
        return;
      }

      if (target.closest('[data-focus-toggle]')) {
        ctx.playSound('click');
        openFocus();
        return;
      }

      const catBtn = target.closest('[data-cat]');
      if (catBtn) {
        const next = catBtn.dataset.cat || ALL;
        ctx.playSound('click');
        state.category = next === ALL || categories.includes(next) ? next : ALL;
        state.tag = null;
        if (state.view !== 'list') {
          renderList({ updateHash: true });
        } else {
          renderList({ updateHash: false, scrollTop: false });
        }
        return;
      }

      if (target.closest('[data-clear-tag]')) {
        ctx.playSound('click');
        state.tag = null;
        renderList({ updateHash: false, scrollTop: false });
        return;
      }

      if (target.closest('[data-clear-query]')) {
        ctx.playSound('click');
        state.query = '';
        syncSidebar();
        if (state.view !== 'list') renderList({ updateHash: true });
        else renderList({ updateHash: false, scrollTop: false });
        return;
      }

      if (target.closest('[data-reset-filters]')) {
        ctx.playSound('click');
        state.category = ALL;
        state.tag = null;
        state.query = '';
        syncSidebar();
        renderList({ updateHash: false, scrollTop: false });
        return;
      }

      if (target.closest('[data-retry]')) {
        ctx.playSound('click');
        init();
        return;
      }

      const retryPost = target.closest('[data-retry-post]');
      if (retryPost) {
        ctx.playSound('click');
        renderPost(retryPost.dataset.retryPost, { updateHash: false });
      }
    }

    function onKeydown(event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const target = event.target;
      if (target && typeof target.matches === 'function' && target.matches('[data-open-post]')) {
        event.preventDefault();
        target.click();
        return;
      }
      if (target && typeof target.matches === 'function' && target.matches('.blog-banner')) {
        event.preventDefault();
        target.click();
      }
    }

    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKeydown);

    // ---------- 初始化 ----------

    function renderFatalError(err) {
      root.classList.remove('is-reading');
      mainEl = null;
      searchInput = null;
      searchClear = null;
      backTopEl = null;
      document.title = '加载失败 · 我的日志';
      root.innerHTML = `
        <div class="blog-fatal">
          <div class="blog-fatal-card">
            <b>日志本暂时翻不开</b>
            <span>${escapeHtml(err?.message || '未知错误')}</span>
            <p>请确认是通过本地静态服务器访问（不要直接双击 index.html），并且已经运行过 <code>python tools/sync_posts.py</code> 生成文章索引。</p>
            <button type="button" class="os-btn os-btn--primary" data-retry>重新加载</button>
          </div>
        </div>
      `;
    }

    async function init() {
      mainEl = null;
      searchInput = null;
      searchClear = null;
      root.dataset.font = state.fontSize;
      root.innerHTML = '<div class="blog-boot"><span class="blog-spinner" aria-hidden="true"></span><p>正在翻阅日志本…</p></div>';
      try {
        const data = await fetchIndex();
        if (!alive) return;
        index = data;
        posts = data.posts.slice().sort((a, b) => {
          if (a.date !== b.date) return a.date < b.date ? 1 : -1;
          return String(a.slug).localeCompare(String(b.slug));
        });
        categories = Array.isArray(data.categories) && data.categories.length ? data.categories.slice() : [...DEFAULT_CATEGORIES];
        if (state.category !== ALL && !categories.includes(state.category)) state.category = ALL;

        buildShell();

        const params = pendingParams;
        pendingParams = null;
        if (params) {
          if (typeof params.slug === 'string' && params.slug) {
            await renderPost(params.slug, { updateHash: true });
            return;
          }
          if (params.latest) {
            const latest = posts[0];
            if (latest) {
              await renderPost(latest.slug, { updateHash: true });
              return;
            }
          }
          if (params.view === 'list') {
            renderList({ updateHash: !params.fromRoute });
            return;
          }
        }

        if (state.view === 'post' && state.slug) {
          await renderPost(state.slug, { updateHash: true });
        } else {
          renderList({ updateHash: true });
        }
      } catch (err) {
        if (!alive) return;
        renderFatalError(err);
      }
    }

    container.__blogCleanup = () => {
      alive = false;
      token += 1;
      closeLightbox(false);
      closeFocus(false);
      clearCopyTimers();
      if (mainEl) mainEl.removeEventListener('scroll', updateBackTop);
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKeydown);
      delete container.__blogHandleParams;
    };

    init();
  },

  onParams(container, params) {
    if (typeof container.__blogHandleParams === 'function') {
      container.__blogHandleParams(params);
    }
  },

  unmount(container) {
    if (typeof container.__blogCleanup === 'function') {
      container.__blogCleanup();
      delete container.__blogCleanup;
    }
    container.replaceChildren();
  },
};
