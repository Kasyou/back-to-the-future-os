// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/minesweeper.js
// 「经典扫雷 · 量子排雷 2026」：2001–2003 凸起 3D 灰格 + 红色七段 LED
//   · 难度：初级 9×9·10 / 中级 16×16·40 / 高级 24×16·72；
//           移动端（≤768px）自动切换为竖屏适配的 9×9 与 9×12
//   · 首击必安全（首次点击才布雷，首击格及周围 8 格无雷）+ 空白格 BFS 展开
//   · 桌面端左键挖开、右键插旗 / 问号 / 取消、数字周围旗数一致快速展开（Chording）
//   · 显眼「模式：挖雷 / 插旗」切换（触屏单指友好）
//   · 最佳通关秒数持久化 localStorage；状态栏 / 笑脸按钮 / 音效反馈
// 纯规则函数同时以 named export 导出，便于独立校验（零依赖、不依赖 DOM）
// 依赖：无（通过 ctx 调用系统能力）
// ============================================================

export const BEST_TIMES_KEY = 'btf_minesweeper_best_v1';

export const DIFFICULTIES = {
  beginner: { id: 'beginner', label: '初级', cols: 9, rows: 9, mines: 10, mobile: true, desktop: true },
  intermediate: { id: 'intermediate', label: '中级', cols: 16, rows: 16, mines: 40, mobile: false, desktop: true },
  expert: { id: 'expert', label: '高级', cols: 24, rows: 16, mines: 72, mobile: false, desktop: true },
  portrait: { id: 'portrait', label: '竖屏', cols: 9, rows: 12, mines: 20, mobile: true, desktop: false },
};

export function getDifficultyOptions(isMobile) {
  return Object.values(DIFFICULTIES).filter((item) => (isMobile ? item.mobile : item.desktop));
}

export function neighborIndices(state, index) {
  const { cols, rows } = state;
  const c = index % cols;
  const r = Math.floor(index / cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
  }
  return out;
}

export function createGameState(difficultyId = 'beginner') {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.beginner;
  const total = diff.cols * diff.rows;
  const cells = Array.from({ length: total }, () => ({
    mine: false,
    revealed: false,
    flagged: false,
    question: false,
    adjacent: 0,
    exploded: false,
  }));
  return {
    difficulty: diff.id,
    label: diff.label,
    cols: diff.cols,
    rows: diff.rows,
    mineCount: diff.mines,
    cells,
    minesPlaced: false,
    started: false,
    gameOver: false,
    won: false,
    explodedIndex: -1,
    flags: 0,
    revealedCount: 0,
    face: 'normal',
  };
}

/** 首次点击才布雷：保证首击格及周围 8 格安全，然后计算相邻雷数 */
export function placeMines(state, safeIndex, rng = Math.random) {
  if (state.minesPlaced) return;
  const safe = new Set([safeIndex, ...neighborIndices(state, safeIndex)]);
  const candidates = [];
  for (let i = 0; i < state.cells.length; i += 1) {
    if (!safe.has(i)) candidates.push(i);
  }
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const mineTotal = Math.min(state.mineCount, candidates.length);
  for (let i = 0; i < mineTotal; i += 1) {
    state.cells[candidates[i]].mine = true;
  }
  for (let i = 0; i < state.cells.length; i += 1) {
    const cell = state.cells[i];
    if (cell.mine) continue;
    let count = 0;
    for (const ni of neighborIndices(state, i)) {
      if (state.cells[ni].mine) count += 1;
    }
    cell.adjacent = count;
  }
  state.minesPlaced = true;
  state.started = true;
}

/**
 * 挖开格子：首击安全布雷、空白格 BFS 展开、踩雷判负、全部安全格翻开判胜。
 */
export function revealCell(state, index, rng = Math.random) {
  if (!state || state.gameOver) return { changed: false, hitMine: false, won: Boolean(state && state.won) };
  const cell = state.cells[index];
  if (!cell || cell.revealed || cell.flagged) return { changed: false, hitMine: false, won: false };
  if (!state.minesPlaced) placeMines(state, index, rng);
  state.started = true;

  if (cell.mine) {
    cell.revealed = true;
    cell.exploded = true;
    state.explodedIndex = index;
    state.gameOver = true;
    state.won = false;
    state.face = 'dead';
    return { changed: true, hitMine: true, won: false };
  }

  const queue = [index];
  let revealedNow = 0;
  while (queue.length) {
    const idx = queue.shift();
    const cur = state.cells[idx];
    if (!cur || cur.revealed || cur.flagged || cur.mine) continue;
    cur.revealed = true;
    cur.question = false;
    state.revealedCount += 1;
    revealedNow += 1;
    if (cur.adjacent === 0) {
      for (const ni of neighborIndices(state, idx)) {
        const nc = state.cells[ni];
        if (!nc.revealed && !nc.flagged && !nc.mine) queue.push(ni);
      }
    }
  }

  if (state.revealedCount >= state.cols * state.rows - state.mineCount) {
    state.won = true;
    state.gameOver = true;
    state.face = 'win';
    for (const c of state.cells) {
      if (c.mine) c.flagged = true;
    }
    state.flags = state.mineCount;
  }
  return { changed: revealedNow > 0, hitMine: false, won: state.won };
}

/** 右键 / 插旗模式：无 → 旗 → 问号 → 无 */
export function flagCell(state, index) {
  if (!state || state.gameOver) return false;
  const cell = state.cells[index];
  if (!cell || cell.revealed) return false;
  if (!cell.flagged && !cell.question) {
    cell.flagged = true;
    cell.question = false;
    state.flags += 1;
  } else if (cell.flagged) {
    cell.flagged = false;
    cell.question = true;
    state.flags = Math.max(0, state.flags - 1);
  } else {
    cell.question = false;
  }
  return true;
}

/** 点击已翻开的数字格且周围旗数等于数字时，快速展开周围未翻开格（Chording） */
export function chordCell(state, index, rng = Math.random) {
  if (!state || state.gameOver || !state.minesPlaced) return { changed: false, hitMine: false, won: false };
  const cell = state.cells[index];
  if (!cell || !cell.revealed || cell.adjacent <= 0) return { changed: false, hitMine: false, won: false };
  const neighbors = neighborIndices(state, index);
  const flagsAround = neighbors.filter((ni) => state.cells[ni].flagged).length;
  if (flagsAround !== cell.adjacent) return { changed: false, hitMine: false, won: false };
  let changed = false;
  let hitMine = false;
  for (const ni of neighbors) {
    if (state.gameOver) break;
    const nc = state.cells[ni];
    if (nc.revealed || nc.flagged) continue;
    const res = revealCell(state, ni, rng);
    if (res.changed) changed = true;
    if (res.hitMine) {
      hitMine = true;
      break;
    }
  }
  return { changed, hitMine, won: state.won };
}

// ---------- 最佳秒数 localStorage ----------

export function readBestTimes(storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return {};
  try {
    const raw = store.getItem(BEST_TIMES_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    const out = {};
    if (data && typeof data === 'object') {
      for (const key of Object.keys(DIFFICULTIES)) {
        const n = Number(data[key]);
        if (Number.isFinite(n) && n > 0) out[key] = Math.floor(n);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function writeBestTimes(times, storage) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return;
  try {
    store.setItem(BEST_TIMES_KEY, JSON.stringify(times));
  } catch { /* 隐私模式等场景忽略 */ }
}

export function updateBestTime(difficultyId, seconds, storage) {
  const sec = Math.max(1, Math.min(999, Math.floor(Number(seconds) || 1)));
  const times = readBestTimes(storage);
  const prev = times[difficultyId];
  if (!prev || sec < prev) {
    times[difficultyId] = sec;
    writeBestTimes(times, storage);
    return { best: sec, isNewRecord: true, times };
  }
  return { best: prev, isNewRecord: false, times };
}

// ---------- LED 七段数字 ----------

const SEG_MAP = {
  0: 'abcdef',
  1: 'bc',
  2: 'abdeg',
  3: 'abcdg',
  4: 'bcfg',
  5: 'acdfg',
  6: 'acdefg',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};

const SEG_PATHS = {
  a: 'M4 1 H20 L17 5 H7 Z',
  b: 'M20.5 3 L23 5.5 V17.5 L20.5 19 L18.5 17.5 V5.5 Z',
  c: 'M20.5 21 L23 22.5 V34.5 L20.5 37 L18.5 34.5 V23.5 Z',
  d: 'M4 39 H20 L17 35 H7 Z',
  e: 'M3.5 21 L6 23.5 V34.5 L3.5 37 L1 34.5 V23.5 Z',
  f: 'M3.5 3 L6 5.5 V17.5 L3.5 19 L1 16.5 V5.5 Z',
  g: 'M4 20 L7 17 H17 L20 20 L17 23 H7 Z',
};

const SEG_ORDER = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const FACE_GLYPHS = { normal: '🙂', surprised: '😮', dead: '😵', win: '😎' };

function paintLed(el, value, label) {
  const n = Math.max(0, Math.min(999, Math.floor(Number(value) || 0)));
  const text = String(n).padStart(3, '0');
  if (el.dataset.value === text) return;
  el.dataset.value = text;
  el.setAttribute('aria-label', `${label} ${n}`);
  let markup = '';
  for (const ch of text) {
    const on = SEG_MAP[ch] || '';
    markup += '<svg class="ms-led-digit" viewBox="0 0 24 40" aria-hidden="true">';
    for (const seg of SEG_ORDER) {
      markup += `<path d="${SEG_PATHS[seg]}" class="ms-seg${on.includes(seg) ? ' is-on' : ''}"></path>`;
    }
    markup += '</svg>';
  }
  el.innerHTML = markup;
}

export const app = {
  id: 'minesweeper',
  title: '经典扫雷 · 量子排雷 2026',
  shortTitle: '量子排雷 2026',
  subtitle: '2026 反物质空间排雷训练程序',
  icon: 'assets/icons/minesweeper.svg',
  desktop: false,
  startMenu: 'left',
  defaultSize: { width: 500, height: 540 },
  minSize: { width: 340, height: 400 },

  mount(container, ctx) {
    const saved = ctx.getState({ difficulty: 'beginner', flagMode: false }) || {};
    const mobileMq = window.matchMedia('(max-width: 768px)');
    let isMobile = mobileMq.matches;
    let availableOptions = getDifficultyOptions(isMobile);
    let difficultyId = availableOptions.some((d) => d.id === saved.difficulty) ? saved.difficulty : 'beginner';
    let flagMode = Boolean(saved.flagMode);
    let bestTimes = readBestTimes();
    let game = createGameState(difficultyId);
    let elapsedSeconds = 0;
    let timerId = 0;
    let startedAt = 0;
    let holdSurprised = false;
    let alive = true;

    const root = document.createElement('div');
    root.className = 'app-root ms-app';
    root.innerHTML = `
      <header class="ms-top">
        <div class="ms-title-row">
          <b class="ms-title">QUANTUM MINESWEEPER 2026</b>
          <span class="ms-subtitle">2026 反物质空间排雷训练程序</span>
        </div>
        <div class="ms-diffs" role="group" aria-label="难度选择"></div>
      </header>
      <div class="ms-hud">
        <div class="ms-led ms-led--mines" title="剩余雷数">
          <span class="ms-led-label">MINES</span>
          <div class="ms-led-digits" data-mines-led aria-label="剩余雷数"></div>
        </div>
        <button type="button" class="ms-face" data-action="restart" data-face="normal" aria-label="重新开始（笑脸按钮）" title="重新开始">
          <span class="ms-face-ring" aria-hidden="true"></span>
          <span class="ms-face-glyph" aria-hidden="true">🙂</span>
        </button>
        <div class="ms-led ms-led--time" title="已用秒数">
          <span class="ms-led-label">TIME</span>
          <div class="ms-led-digits" data-time-led aria-label="已用秒数"></div>
        </div>
      </div>
      <div class="ms-toolbar">
        <button type="button" class="ms-mode-btn" data-action="mode" aria-pressed="false" title="切换点击模式（触屏单指友好）">
          <span class="ms-mode-icon" aria-hidden="true">⛏</span><span class="ms-mode-text">模式：挖雷</span>
        </button>
        <span class="ms-best" data-best>最佳：--</span>
      </div>
      <div class="ms-board-wrap" data-board-wrap>
        <div class="ms-board" role="grid" aria-label="排雷棋盘" data-board></div>
      </div>
      <p class="ms-hint">左键挖开 · 右键插旗 / 问号 / 取消 · 数字周围旗数一致时点击可快速展开</p>
    `;
    container.appendChild(root);

    const diffsEl = root.querySelector('.ms-diffs');
    const minesLedEl = root.querySelector('[data-mines-led]');
    const timeLedEl = root.querySelector('[data-time-led]');
    const faceBtn = root.querySelector('.ms-face');
    const faceGlyphEl = root.querySelector('.ms-face-glyph');
    const modeBtn = root.querySelector('.ms-mode-btn');
    const modeIconEl = root.querySelector('.ms-mode-icon');
    const modeTextEl = root.querySelector('.ms-mode-text');
    const bestEl = root.querySelector('[data-best]');
    const boardWrapEl = root.querySelector('[data-board-wrap]');
    const boardEl = root.querySelector('[data-board]');

    let cellEls = [];

    // ---------- 持久化偏好 ----------

    function persistPrefs() {
      ctx.setState({ difficulty: difficultyId, flagMode });
    }

    // ---------- 计时器 ----------

    function paintTime() {
      paintLed(timeLedEl, elapsedSeconds, '已用秒数');
    }

    function stopTimer() {
      if (timerId) {
        window.clearInterval(timerId);
        timerId = 0;
      }
    }

    function startTimer() {
      stopTimer();
      startedAt = Date.now();
      elapsedSeconds = 0;
      paintTime();
      timerId = window.setInterval(() => {
        if (!alive || game.gameOver || game.won) return;
        elapsedSeconds = Math.min(999, Math.floor((Date.now() - startedAt) / 1000));
        paintTime();
      }, 200);
    }

    function settleElapsed() {
      if (!game.started) return;
      if (!startedAt) {
        elapsedSeconds = 1;
      } else {
        elapsedSeconds = Math.max(1, Math.min(999, Math.floor((Date.now() - startedAt) / 1000)));
      }
      paintTime();
    }

    // ---------- 界面渲染 ----------

    function renderDiffs() {
      availableOptions = getDifficultyOptions(isMobile);
      diffsEl.replaceChildren();
      for (const diff of availableOptions) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ms-diff-btn${diff.id === difficultyId ? ' is-active' : ''}`;
        btn.dataset.difficulty = diff.id;
        btn.setAttribute('aria-pressed', diff.id === difficultyId ? 'true' : 'false');
        btn.textContent = `${diff.label} ${diff.cols}×${diff.rows} · ${diff.mines} 雷`;
        btn.addEventListener('click', () => changeDifficulty(diff.id));
        diffsEl.appendChild(btn);
      }
    }

    function renderHud() {
      paintLed(minesLedEl, Math.max(0, game.mineCount - game.flags), '剩余雷数');
      paintTime();
    }

    function renderFace() {
      const face = game.face !== 'normal' ? game.face : (holdSurprised ? 'surprised' : 'normal');
      faceBtn.dataset.face = face;
      faceGlyphEl.textContent = FACE_GLYPHS[face] || FACE_GLYPHS.normal;
      faceBtn.setAttribute('aria-label', face === 'dead' ? '踩雷了，点击重新开始' : face === 'win' ? '排雷成功，点击重新开始' : '重新开始（笑脸按钮）');
    }

    function updateBestLabel() {
      const best = bestTimes[difficultyId];
      bestEl.textContent = best ? `最佳：${best} 秒` : '最佳：--';
      bestEl.dataset.best = best ? String(best) : '';
    }

    function renderMode() {
      modeBtn.classList.toggle('is-flag', flagMode);
      modeBtn.setAttribute('aria-pressed', flagMode ? 'true' : 'false');
      modeIconEl.textContent = flagMode ? '🚩' : '⛏';
      modeTextEl.textContent = `模式：${flagMode ? '插旗' : '挖雷'}`;
      modeBtn.title = flagMode ? '当前：插旗模式（点击格子插旗 / 问号）' : '当前：挖雷模式（点击格子挖开）';
      root.dataset.mode = flagMode ? 'flag' : 'reveal';
    }

    function cellAriaLabel(index, stateName, cell) {
      const r = Math.floor(index / game.cols) + 1;
      const c = (index % game.cols) + 1;
      const pos = `第 ${r} 行第 ${c} 列`;
      if (stateName === 'flagged') return `${pos} 已插旗`;
      if (stateName === 'question') return `${pos} 问号标记`;
      if (stateName === 'wrong') return `${pos} 插旗错误`;
      if (stateName === 'mine') return `${pos} 反物质地雷`;
      if (stateName === 'revealed') return cell.adjacent > 0 ? `${pos} 数字 ${cell.adjacent}` : `${pos} 空白已翻开`;
      return `${pos} 未翻开`;
    }

    function updateBoard() {
      for (let i = 0; i < game.cells.length; i += 1) {
        const cell = game.cells[i];
        const el = cellEls[i];
        if (!el) continue;
        let stateName = 'hidden';
        let cls = 'ms-cell';
        let text = '';
        if (cell.revealed) {
          if (cell.mine) {
            stateName = 'mine';
            cls += ` is-revealed is-mine${cell.exploded ? ' is-exploded' : ''}`;
            text = cell.exploded ? '💥' : '💣';
          } else {
            stateName = 'revealed';
            cls += ' is-revealed';
            if (cell.adjacent > 0) {
              cls += ` ms-n${cell.adjacent}`;
              text = String(cell.adjacent);
            }
          }
        } else if (game.gameOver && !game.won && cell.mine) {
          stateName = 'mine';
          cls += ' is-revealed is-mine';
          text = '💣';
        } else if (cell.flagged) {
          if (game.gameOver && !game.won && !cell.mine) {
            stateName = 'wrong';
            cls += ' is-wrong';
            text = '❌';
          } else {
            stateName = 'flagged';
            cls += ' is-flagged';
            text = '🚩';
          }
        } else if (cell.question) {
          stateName = 'question';
          cls += ' is-question';
          text = '?';
        }
        el.className = cls;
        el.dataset.state = stateName;
        el.textContent = text;
        el.disabled = game.gameOver || game.won;
        el.setAttribute('aria-label', cellAriaLabel(i, stateName, cell));
      }
    }

    function fitBoard() {
      const rect = boardWrapEl.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      // 扣除棋盘外框 padding（左右 6 / 上下 6）与 1px 网格间隙、2px 边框
      const availW = Math.max(80, rect.width - 12);
      const availH = Math.max(80, rect.height - 6);
      const chromeX = (game.cols - 1) + 10;
      const chromeY = (game.rows - 1) + 10;
      const maxCell = isMobile ? 38 : 30;
      let cell = Math.floor(Math.min((availW - chromeX) / game.cols, (availH - chromeY) / game.rows, maxCell));
      cell = Math.max(11, cell);
      boardEl.style.setProperty('--cols', String(game.cols));
      boardEl.style.setProperty('--rows', String(game.rows));
      boardEl.style.setProperty('--cell', `${cell}px`);
    }

    function buildBoard() {
      boardEl.replaceChildren();
      cellEls = [];
      boardEl.style.setProperty('--cols', String(game.cols));
      boardEl.style.setProperty('--rows', String(game.rows));
      boardEl.setAttribute('aria-label', `排雷棋盘 ${game.cols}×${game.rows}`);
      for (let i = 0; i < game.cells.length; i += 1) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ms-cell';
        btn.dataset.index = String(i);
        btn.setAttribute('role', 'gridcell');
        boardEl.appendChild(btn);
        cellEls.push(btn);
      }
      updateBoard();
      renderHud();
      renderFace();
      fitBoard();
    }

    function refreshAll() {
      updateBoard();
      renderHud();
      renderFace();
    }

    // ---------- 游戏流程 ----------

    function startNewGame() {
      stopTimer();
      holdSurprised = false;
      elapsedSeconds = 0;
      game = createGameState(difficultyId);
      buildBoard();
      updateBestLabel();
    }

    function changeDifficulty(id) {
      if (!DIFFICULTIES[id] || id === difficultyId) return;
      const opts = getDifficultyOptions(isMobile);
      if (!opts.some((d) => d.id === id)) return;
      difficultyId = id;
      ctx.playSound?.('click');
      persistPrefs();
      renderDiffs();
      startNewGame();
    }

    function finishIfOver({ hitMine = false } = {}) {
      if (!game.gameOver && !game.won) return;
      stopTimer();
      holdSurprised = false;
      settleElapsed();
      if (game.won) {
        ctx.playSound?.('notify');
        const result = updateBestTime(difficultyId, elapsedSeconds);
        bestTimes = readBestTimes();
        updateBestLabel();
        if (result.isNewRecord) {
          ctx.showToast?.(`新纪录！${DIFFICULTIES[difficultyId].label} ${elapsedSeconds} 秒通关`);
        } else {
          ctx.showToast?.(`排雷成功！用时 ${elapsedSeconds} 秒`);
        }
      } else if (hitMine) {
        ctx.playSound?.('error');
      }
    }

    function handlePrimary(index) {
      if (game.gameOver || game.won) return;
      const cell = game.cells[index];
      if (!cell) return;

      if (flagMode) {
        if (flagCell(game, index)) {
          ctx.playSound?.('click');
          refreshAll();
        }
        return;
      }

      if (cell.revealed) {
        if (cell.adjacent > 0) {
          const res = chordCell(game, index);
          if (res.changed) {
            if (game.gameOver) finishIfOver({ hitMine: res.hitMine });
            else ctx.playSound?.('click');
            refreshAll();
          }
        }
        return;
      }
      if (cell.flagged) return;

      const startedBefore = game.started;
      const res = revealCell(game, index);
      if (!res.changed) return;
      if (!startedBefore && game.started && !game.gameOver && !game.won) startTimer();
      if (game.gameOver || game.won) {
        finishIfOver({ hitMine: res.hitMine });
      } else {
        ctx.playSound?.('click');
      }
      refreshAll();
    }

    function handleSecondary(index) {
      if (game.gameOver || game.won) return;
      if (flagCell(game, index)) {
        ctx.playSound?.('click');
        refreshAll();
      }
    }

    // ---------- 事件绑定 ----------

    function onBoardClick(event) {
      const cellEl = event.target.closest('.ms-cell');
      if (!cellEl || !boardEl.contains(cellEl)) return;
      handlePrimary(Number(cellEl.dataset.index));
    }

    function onBoardContextMenu(event) {
      event.preventDefault();
      const cellEl = event.target.closest('.ms-cell');
      if (!cellEl || !boardEl.contains(cellEl)) return;
      handleSecondary(Number(cellEl.dataset.index));
    }

    function onBoardPointerDown(event) {
      if (event.button !== 0) return;
      const cellEl = event.target.closest('.ms-cell');
      if (!cellEl || !boardEl.contains(cellEl)) return;
      if (game.gameOver || game.won) return;
      holdSurprised = true;
      renderFace();
    }

    function onGlobalPointerUp() {
      if (!holdSurprised) return;
      holdSurprised = false;
      renderFace();
    }

    boardEl.addEventListener('click', onBoardClick);
    boardEl.addEventListener('contextmenu', onBoardContextMenu);
    boardEl.addEventListener('pointerdown', onBoardPointerDown);
    document.addEventListener('pointerup', onGlobalPointerUp);
    document.addEventListener('pointercancel', onGlobalPointerUp);

    faceBtn.addEventListener('click', () => {
      ctx.playSound?.('click');
      startNewGame();
    });

    modeBtn.addEventListener('click', () => {
      flagMode = !flagMode;
      ctx.playSound?.('click');
      renderMode();
      persistPrefs();
    });

    function onViewportChange() {
      const nextMobile = mobileMq.matches;
      if (nextMobile === isMobile) return;
      isMobile = nextMobile;
      availableOptions = getDifficultyOptions(isMobile);
      if (!availableOptions.some((d) => d.id === difficultyId)) {
        difficultyId = 'beginner';
        persistPrefs();
      }
      renderDiffs();
      startNewGame();
    }
    if (typeof mobileMq.addEventListener === 'function') mobileMq.addEventListener('change', onViewportChange);
    else if (typeof mobileMq.addListener === 'function') mobileMq.addListener(onViewportChange);

    let resizeObserver = null;
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => fitBoard());
      resizeObserver.observe(boardWrapEl);
    }
    window.addEventListener('resize', fitBoard);

    // ---------- 初始化 ----------

    renderMode();
    renderDiffs();
    startNewGame();

    function cleanup() {
      if (!alive) return;
      alive = false;
      stopTimer();
      boardEl.removeEventListener('click', onBoardClick);
      boardEl.removeEventListener('contextmenu', onBoardContextMenu);
      boardEl.removeEventListener('pointerdown', onBoardPointerDown);
      document.removeEventListener('pointerup', onGlobalPointerUp);
      document.removeEventListener('pointercancel', onGlobalPointerUp);
      window.removeEventListener('resize', fitBoard);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (typeof mobileMq.removeEventListener === 'function') mobileMq.removeEventListener('change', onViewportChange);
      else if (typeof mobileMq.removeListener === 'function') mobileMq.removeListener(onViewportChange);
    }
    container.__msCleanup = cleanup;
  },

  unmount(container) {
    if (typeof container.__msCleanup === 'function') {
      container.__msCleanup();
      delete container.__msCleanup;
    }
    container.replaceChildren();
  },
};
