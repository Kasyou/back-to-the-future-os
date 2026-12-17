// ============================================================
// BackToTheFuture OS 2026 — scripts/lib/markdown.js
// 零依赖安全 Markdown 渲染器（先做 HTML 转义防 XSS，再解析 Markdown）
// 支持：标题 h1-h4、粗体 / 斜体、行内代码、多行围栏代码块、引用块、
//       无序 / 有序列表（含简单嵌套）、表格、分割线、链接与图片
// 依赖：无（纯函数，可同时在浏览器与 Node 中运行）
// ============================================================

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** 把任意文本转义为安全的 HTML 文本 / 属性值 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

function unescapeHtml(value) {
  return String(value)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * 链接 / 图片地址白名单：
 * 仅允许 http(s)、mailto、锚点 / 相对路径；javascript:、data:、vbscript: 等一律丢弃。
 * 注意：调用方传入的 raw 来自已转义的文本，这里先解码判断，返回时再由调用方转义。
 */
function sanitizeUrl(raw) {
  if (!raw) return '';
  const url = unescapeHtml(String(raw)).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!url) return '';
  if (url.startsWith('//')) return '';
  const scheme = url.match(/^([a-z][a-z0-9+.-]*):/i);
  if (scheme) {
    const name = scheme[1].toLowerCase();
    if (!['http', 'https', 'mailto'].includes(name)) return '';
  }
  return url;
}

// ---------- 行内渲染（输入必须是已转义的文本） ----------

function renderInline(escapedText) {
  const tokens = [];
  const put = (html) => {
    const index = tokens.length;
    tokens.push(html);
    return `\u0000T${index}\u0000`;
  };

  let text = escapedText;

  // 1. 行内代码（最先抽出，内部不再解析其他语法）
  text = text.replace(/`([^`\n]+)`/g, (match, code) => put(`<code class="md-inline-code">${code}</code>`));

  // 2. 图片 ![alt](url "title") —— 必须在链接之前处理
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^)]*?)&quot;)?\)/g, (match, alt, url, title) => {
    const safe = sanitizeUrl(url);
    if (!safe) return alt;
    const titleAttr = title ? ` title="${title}"` : '';
    return put(`<img class="md-img" src="${escapeHtml(safe)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async">`);
  });

  // 3. 链接 [text](url "title")
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^)]*?)&quot;)?\)/g, (match, label, url, title) => {
    const safe = sanitizeUrl(url);
    if (!safe) return label;
    const isHash = safe.startsWith('#');
    const target = isHash ? '' : ' target="_blank" rel="noopener noreferrer"';
    const titleAttr = title ? ` title="${title}"` : '';
    return put(`<a class="md-link" href="${escapeHtml(safe)}"${titleAttr}${target}>${label}</a>`);
  });

  // 4. 粗体 **text** / __text__
  text = text.replace(/\*\*([^\n*]+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^\n_]+?)__/g, '<strong>$1</strong>');

  // 5. 斜体 *text* / _text_（下划线版本避免误伤 snake_case）
  text = text.replace(/(^|[^*])\*([^*\n]+?)\*/g, '$1<em>$2</em>');
  text = text.replace(/(^|[^\w])_([^_\n]+?)_(?=[^\w]|$)/g, '$1<em>$2</em>');

  // 6. 还原受保护的片段
  text = text.replace(/\u0000T(\d+)\u0000/g, (match, index) => tokens[Number(index)] ?? '');
  return text;
}

// ---------- 块级元素判定辅助 ----------

const RE_FENCE = /^\s{0,3}(```+|~~~+)\s*([\w+#.-]*)\s*$/;
const RE_HR = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const RE_HEADING = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
const RE_QUOTE = /^\s{0,3}>/;
const RE_UL_ITEM = /^\s{0,3}[-*+]\s+(.*)$/;
const RE_OL_ITEM = /^\s{0,3}\d+[.)]\s+(.*)$/;
const RE_TABLE_SEP = /^\s{0,3}\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function isTableStart(lines, index) {
  if (index + 1 >= lines.length) return false;
  if (!lines[index].includes('|')) return false;
  return RE_TABLE_SEP.test(lines[index + 1]) && lines[index + 1].includes('-');
}

function isBlockStart(lines, index) {
  const line = lines[index];
  if (RE_FENCE.test(line) || RE_HR.test(line) || RE_HEADING.test(line) || RE_QUOTE.test(line)) return true;
  if (RE_UL_ITEM.test(line) || RE_OL_ITEM.test(line)) return true;
  if (isTableStart(lines, index)) return true;
  return false;
}

function splitRow(line) {
  let text = line.trim();
  if (text.startsWith('|')) text = text.slice(1);
  if (text.endsWith('|')) text = text.slice(0, -1);
  return text.split('|').map((cell) => cell.trim());
}

function parseAlign(cell) {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return 'left';
}

// ---------- 块级渲染 ----------

/**
 * 把 Markdown 文本渲染为安全的 HTML 字符串。
 * 所有用户文本都会先经过 escapeHtml，再解析 Markdown 语法。
 */
export function renderMarkdown(source) {
  const raw = String(source ?? '').replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
  const lines = raw.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // 空行
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // 围栏代码块
    const fence = line.match(RE_FENCE);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2] || '';
      const closeRe = new RegExp(`^\\s{0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}\\s*$`);
      const codeLines = [];
      i += 1;
      while (i < lines.length && !closeRe.test(lines[i])) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // 跳过结束围栏
      const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : '';
      const langClass = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<div class="md-code-block"${langAttr}><pre class="md-pre"><code${langClass}>${escapeHtml(codeLines.join('\n'))}</code></pre></div>`);
      continue;
    }

    // 分割线（必须早于列表判断，避免 --- 被当成列表项）
    if (RE_HR.test(line)) {
      out.push('<hr class="md-hr">');
      i += 1;
      continue;
    }

    // 标题 h1 - h4（h5 / h6 归入 h4）
    const heading = line.match(RE_HEADING);
    if (heading) {
      const level = Math.min(4, heading[1].length);
      out.push(`<h${level} class="md-h md-h${level}">${renderInline(escapeHtml(heading[2]))}</h${level}>`);
      i += 1;
      continue;
    }

    // 引用块（内部递归解析）
    if (RE_QUOTE.test(line)) {
      const quoteLines = [];
      while (i < lines.length && RE_QUOTE.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote class="md-quote">${renderMarkdown(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    // 表格
    if (isTableStart(lines, i)) {
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map(parseAlign);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      const headHtml = header
        .map((cell, idx) => `<th style="text-align:${aligns[idx] || 'left'}">${renderInline(escapeHtml(cell))}</th>`)
        .join('');
      const bodyHtml = rows
        .map((cells) => `<tr>${header.map((_, idx) => `<td style="text-align:${aligns[idx] || 'left'}">${renderInline(escapeHtml(cells[idx] || ''))}</td>`).join('')}</tr>`)
        .join('');
      out.push(`<div class="md-table-wrap"><table class="md-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
      continue;
    }

    // 无序 / 有序列表
    const ulMatch = line.match(RE_UL_ITEM);
    const olMatch = line.match(RE_OL_ITEM);
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch) && !ulMatch;
      const itemRe = ordered ? RE_OL_ITEM : RE_UL_ITEM;
      const items = [];
      while (i < lines.length) {
        const itemMatch = lines[i].match(itemRe);
        if (!itemMatch) break;
        const itemLines = [itemMatch[1]];
        i += 1;
        // 缩进续行（不把嵌套列表当成续行文本）
        while (
          i < lines.length
          && /^\s{2,}\S/.test(lines[i])
          && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i])
        ) {
          itemLines.push(lines[i].replace(/^ {1,2}/, ''));
          i += 1;
        }
        // 嵌套列表
        const nested = [];
        while (i < lines.length && /^\s{2,}([-*+]|\d+[.)])\s+/.test(lines[i])) {
          nested.push(lines[i].replace(/^ {2}/, ''));
          i += 1;
          while (i < lines.length && /^\s{4,}\S/.test(lines[i])) {
            nested.push(lines[i].replace(/^ {2}/, ''));
            i += 1;
          }
        }
        let itemHtml = renderInline(escapeHtml(itemLines[0]));
        if (itemLines.length > 1) {
          itemHtml += itemLines.slice(1).map((extra) => `<br>${renderInline(escapeHtml(extra))}`).join('');
        }
        if (nested.length) {
          itemHtml += renderMarkdown(nested.join('\n'));
        }
        items.push(`<li>${itemHtml}</li>`);
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag} class="md-list">${items.join('')}</${tag}>`);
      continue;
    }

    // 段落：收集到空行或下一个块级元素之前；行内换行渲染为 <br>
    const paraLines = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i)) {
      paraLines.push(lines[i]);
      i += 1;
    }
    const html = renderInline(escapeHtml(paraLines.join('\n'))).replace(/\n/g, '<br>');
    out.push(`<p class="md-p">${html}</p>`);
  }

  return out.join('\n');
}

export default renderMarkdown;
