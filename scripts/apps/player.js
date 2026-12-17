// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/player.js
// 「千禧随身听 2003」：Winamp / 千千静听 × Y2K 液态铬金属播放器
//   Tab 1 千禧电台：官方网易云外链播放器（可选 B 站怀旧电台）+ QQ 音乐收藏外链
//   Tab 2 未来合成 & 本地拖歌：3 首原创 Web Audio 实时合成纯音乐 +
//         本地 .mp3/.wav/.ogg/.flac 拖入（URL.createObjectURL +
//         MediaElementAudioSourceNode）→ 同一个 AnalyserNode 真 FFT 频谱
// 依赖：data/profile.js（通过 ctx 调用系统能力，不直接 import os 模块）
// ============================================================

import profile from '../../data/profile.js';

const MUSIC = profile && profile.music && typeof profile.music === 'object' ? profile.music : {};

const RADIO = {
  neteaseId: String(MUSIC.neteasePlaylistId || '13336104463').trim(),
  neteaseTitle: String(MUSIC.neteaseTitle || '千禧年代 Frutiger Aero — 被承诺过的未来'),
  bilibiliBvid: String(MUSIC.bilibiliBvid || '').trim(),
  qqUrl: /^https?:\/\//i.test(String(MUSIC.qqPlaylistUrl || '').trim()) ? String(MUSIC.qqPlaylistUrl).trim() : '',
  qqTitle: String(MUSIC.qqPlaylistTitle || '千禧年到 09 年巅峰金曲 100 首 (QQ音乐)'),
};

const RADIO_NETEASE_URL = `https://music.163.com/outchain/player?type=0&id=${encodeURIComponent(RADIO.neteaseId)}&auto=0&height=430`;
const RADIO_NETEASE_PAGE_URL = `https://music.163.com/#/playlist?id=${encodeURIComponent(RADIO.neteaseId)}`;
const RADIO_BILI_URL = RADIO.bilibiliBvid
  ? `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(RADIO.bilibiliBvid)}&danmaku=0`
  : '';

const BAR_COUNT = 30;
const SPECTRUM_BADGE = {
  bars: 'SPECTRUM · BARS · FFT 256',
  wave: 'SPECTRUM · LIQUID NEON WAVE · FFT 256',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const total = Math.floor(seconds);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ============================================================
// 3 首原创 Web Audio 实时合成千禧纯音乐（零 mp3 文件）
// 每首由 bpm / bars 定义循环长度，schedule(step, time, api) 逐 16 分音符排程
// ============================================================

const SYNTH_TRACK_DEFS = [
  {
    id: 'bliss-horizon',
    title: '01. Bliss Horizon (2003)',
    desc: '明媚柔和的 Frutiger Aero 水晶和弦与电子钢琴',
    bpm: 96,
    bars: 8,
    schedule(step, t, api) {
      const bar = Math.floor(step / 16);
      const s = step % 16;
      const beat = 60 / 96;
      const barDur = beat * 4;
      const chords = [
        [50, 57, 61, 64, 66], // Dmaj9
        [47, 54, 57, 61, 62], // Bm9
        [43, 55, 59, 62, 64], // Gmaj9
        [45, 52, 57, 61, 64], // A6/9
      ];
      const chord = chords[bar % chords.length];

      if (s === 0) {
        // 柔和的三角形波 pad 长音
        chord.forEach((m, i) => api.note(m + 12, t, barDur * 1.02, {
          type: 'triangle', gain: 0.022, attack: 0.55, holdSustain: true, sustain: 0.72,
          decay: 0.9, release: 1.3, filterFreq: 1150, detune: i % 2 ? 5 : -5,
        }));
        // 电子钢琴和弦轻扫
        chord.forEach((m, i) => {
          api.note(m + 12, t + i * 0.018, beat * 2.6, {
            type: 'sine', gain: 0.07, attack: 0.012, holdSustain: false, release: 0.5,
          });
          api.note(m + 24, t + i * 0.018, beat * 2.1, {
            type: 'sine', gain: 0.022, attack: 0.012, release: 0.4, filterFreq: 3200,
          });
        });
      }
      if (s === 8) {
        chord.forEach((m, i) => api.note(m + 12, t + i * 0.02, beat * 2.0, {
          type: 'sine', gain: 0.048, attack: 0.015, release: 0.45,
        }));
      }
      if (s % 2 === 0) {
        const arp = [0, 2, 1, 3, 2, 4, 3, 2];
        const idx = arp[(step / 2) % arp.length] % chord.length;
        const midi = chord[idx] + 24;
        api.note(midi, t, 0.72, {
          type: 'sine', gain: 0.036, attack: 0.006, release: 0.32, filterFreq: 3600,
        });
        if ((step / 2) % 4 === 0) {
          api.note(midi + 12, t, 0.5, { type: 'triangle', gain: 0.012, attack: 0.004, release: 0.3 });
        }
      }
      const melodies = [
        [[0, 78], [6, 81], [10, 78], [14, 76]],
        [[0, 74], [4, 78], [8, 76], [12, 73]],
        [[0, 71], [6, 74], [10, 78], [14, 81]],
        [[0, 76], [6, 73], [10, 76], [14, 74]],
      ];
      for (const [ms, m] of melodies[bar % 4]) {
        if (ms === s) api.note(m, t, 1.1, { type: 'sine', gain: 0.032, attack: 0.02, release: 0.45, filterFreq: 2500 });
      }
    },
  },
  {
    id: 'liquid-chrome-orbit',
    title: '02. Liquid Chrome Orbit',
    desc: '2003 Y2K 银色合成器琶音与清脆玻璃铃音',
    bpm: 118,
    bars: 8,
    schedule(step, t, api) {
      const bar = Math.floor(step / 16);
      const s = step % 16;
      const progressions = [
        { root: 42, chord: [54, 57, 61, 66] }, // F#m
        { root: 50, chord: [50, 57, 62, 66] }, // D
        { root: 45, chord: [45, 52, 57, 61] }, // A
        { root: 40, chord: [52, 56, 59, 64] }, // E
      ];
      const prog = progressions[bar % 4];

      if (s % 4 === 0) {
        api.note(prog.root, t, 0.34, {
          type: 'triangle', gain: 0.085, attack: 0.006, release: 0.1, filterFreq: 900,
        });
      }
      if (s === 14) {
        api.note(prog.root + 12, t, 0.16, { type: 'triangle', gain: 0.035, attack: 0.005, release: 0.08 });
      }
      // 16 分音符银色合成器琶音
      const arpOrder = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2];
      const pick = prog.chord[arpOrder[s] % prog.chord.length] + (s % 8 >= 4 ? 12 : 0);
      api.note(pick, t, 0.24, {
        type: 'sawtooth', gain: 0.036, attack: 0.004, release: 0.12,
        filterType: 'lowpass', filterFreq: 2400, filterTo: 900, filterDur: 0.18, q: 2.2,
      });
      // 清脆玻璃铃音
      if (s === 6 || s === 11 || s === 14) {
        const bell = prog.chord[(s + bar) % prog.chord.length] + 24;
        api.note(bell, t, 0.9, { type: 'sine', gain: 0.036, attack: 0.004, release: 0.45 });
        api.note(bell + 12, t + 0.03, 0.6, { type: 'triangle', gain: 0.012, attack: 0.004, release: 0.3 });
      }
      // 玻璃质感高频节拍
      if (s % 2 === 1) api.hat(t, 0.016);
      if (s === 4 || s === 12) api.hat(t, 0.028);
      // 每两小节一次铬金属长音铺底
      if (bar % 2 === 0 && s === 0) {
        prog.chord.slice(0, 3).forEach((m, i) => api.note(m + 12, t, (60 / 118) * 8.2, {
          type: 'sawtooth', gain: 0.014, attack: 0.6, holdSustain: true, sustain: 0.62,
          decay: 1.0, release: 1.4, filterFreq: 800, filterTo: 2100, filterDur: 2.0, q: 1.4,
          detune: i === 0 ? -7 : i === 1 ? 7 : 0,
        }));
      }
    },
  },
  {
    id: 'aqua-eco-dome',
    title: '03. Aqua Eco-Dome',
    desc: '空灵通透的水滴与环境电子长音',
    bpm: 72,
    bars: 8,
    schedule(step, t, api) {
      const bar = Math.floor(step / 16);
      const s = step % 16;
      const barDur = (60 / 72) * 4;
      const pads = [
        [45, 52, 57, 59, 64, 66],
        [42, 49, 54, 57, 61, 64],
        [38, 50, 57, 61, 64, 66],
        [40, 52, 56, 59, 64, 66],
      ];
      const chord = pads[bar % pads.length];

      if (s === 0) {
        chord.slice(0, 5).forEach((m, i) => api.note(m + 12, t, barDur * 1.01, {
          type: 'sine', gain: 0.028, attack: 0.9, holdSustain: true, sustain: 0.74,
          decay: 1.1, release: 1.8, filterFreq: 1400, filterTo: 2200, filterDur: 1.6,
          detune: i % 2 ? 4 : -4,
        }));
        api.note(chord[chord.length - 1] + 24, t + 0.3, barDur * 0.9, {
          type: 'sine', gain: 0.012, attack: 0.8, holdSustain: true, sustain: 0.6, decay: 1, release: 1.5,
        });
      }
      // 水滴 / 气泡回声（固定节奏避免随机感）
      const dropPatterns = [
        [[3, 86, 93], [10, 90, 81], [14, 81, 88]],
        [[1, 88, 95], [7, 83, 90], [12, 91, 84]],
        [[4, 86, 92], [9, 81, 88], [15, 93, 86]],
        [[2, 90, 97], [6, 84, 91], [11, 88, 81], [13, 92, 85]],
      ];
      for (const [ds, a, b] of dropPatterns[bar % 4]) {
        if (ds === s) {
          api.note(a, t, 0.3, {
            type: 'sine', gain: 0.046, attack: 0.004, release: 0.16, glideTo: midiToFreq(b),
          });
          api.note(b + 12, t + 0.11, 0.42, { type: 'sine', gain: 0.014, attack: 0.004, release: 0.25 });
        }
      }
      if (s === 8 && bar % 2 === 1) {
        api.note(chord[2] + 24, t, 1.5, {
          type: 'triangle', gain: 0.022, attack: 0.25, holdSustain: true, sustain: 0.6, decay: 0.5, release: 0.8,
        });
      }
    },
  },
].map((track) => {
  const loopSteps = track.bars * 16;
  const stepDur = 60 / track.bpm / 4;
  return { ...track, kind: 'synth', badge: 'SYNTH', loopSteps, stepDur, loopDuration: loopSteps * stepDur };
});

export const app = {
  id: 'player',
  title: '千禧随身听 2003',
  shortTitle: '千禧随身听',
  subtitle: '网易云歌单 · 未来合成 · 本地拖歌',
  icon: 'assets/icons/player.svg',
  desktop: true,
  startMenu: 'left',
  defaultSize: { width: 560, height: 540 },
  minSize: { width: 380, height: 420 },

  mount(container, ctx) {
    const saved = ctx.getState({
      tab: 'netease', trackIndex: 0, volume: 0.7, playMode: 'all', spectrumStyle: 'bars', radioSource: 'netease',
    }) || {};

    let alive = true;
    let audioCtx = null;
    let outputGain = null;
    let analyser = null;
    let synthInput = null;
    let synthDelay = null;
    let synthFeedback = null;
    let mediaSource = null;
    let synthNoiseBuffer = null;
    let audioEl = null;

    const playlist = SYNTH_TRACK_DEFS.map((track) => ({ ...track }));
    let localSeq = 0;
    let currentIndex = clamp(Number.isFinite(Number(saved.trackIndex)) ? Math.round(Number(saved.trackIndex)) : 0, 0, playlist.length - 1);
    let currentTab = saved.tab === 'synth' ? 'synth' : 'netease';
    let volume = Number.isFinite(Number(saved.volume)) ? clamp(Number(saved.volume), 0, 1) : 0.7;
    let playMode = saved.playMode === 'one' ? 'one' : 'all';
    let spectrumStyle = saved.spectrumStyle === 'wave' ? 'wave' : 'bars';
    let radioSource = RADIO_BILI_URL && saved.radioSource === 'bili' ? 'bili' : 'netease';

    let isPlaying = false;
    let playingKind = null;       // 'synth' | 'local' | null
    let synthRun = null;
    let synthTimer = 0;
    let synthPausedElapsed = 0;
    let transportToken = 0;
    let lastMuted = Boolean(typeof ctx.isMuted === 'function' ? ctx.isMuted() : false);

    let specCtx = null;
    let spectrumRaf = 0;
    let spectrumW = 0;
    let spectrumH = 0;
    let spectrumDpr = 1;
    let lastFrameTime = 0;
    let visualTime = 0;
    let lastTimeUi = 0;
    let freqData = new Uint8Array(128);
    let timeData = new Uint8Array(256);
    const peakValues = new Float32Array(BAR_COUNT);

    // ---------- DOM ----------

    const root = document.createElement('div');
    root.className = 'app-root player-app';
    root.innerHTML = `
      <header class="pl-top">
        <div class="pl-brand">
          <img class="pl-brand-icon" src="assets/icons/player.svg" alt="" draggable="false">
          <div class="pl-brand-text">
            <b class="pl-brand-name">MILLENNIUM WALKMAN 2003</b>
            <span class="pl-brand-sub">千禧随身听 · 液态银蓝玻璃面板</span>
          </div>
        </div>
        <div class="pl-lcd" aria-label="LCD 标题与律动频谱">
          <div class="pl-lcd-marquee"><div class="pl-lcd-track"><span class="pl-lcd-text"></span><span class="pl-lcd-text" aria-hidden="true"></span></div></div>
          <div class="pl-eq" aria-hidden="true">
            ${Array.from({ length: 14 }, (_, i) => `<i style="animation-delay:${(-0.13 * i).toFixed(2)}s;animation-duration:${(0.6 + (i % 5) * 0.12).toFixed(2)}s"></i>`).join('')}
          </div>
        </div>
      </header>

      <nav class="pl-tabs" role="tablist" aria-label="播放器模式">
        <button type="button" class="pl-tab" id="pl-tab-netease" role="tab" data-tab="netease" aria-selected="true" aria-controls="pl-panel-netease">千禧电台（网易云歌单）</button>
        <button type="button" class="pl-tab" id="pl-tab-synth" role="tab" data-tab="synth" aria-selected="false" aria-controls="pl-panel-synth" tabindex="-1">未来合成 &amp; 本地拖歌（真 FFT 频谱）</button>
      </nav>

      <div class="pl-panels">
        <section class="pl-panel pl-panel--radio" id="pl-panel-netease" role="tabpanel" aria-labelledby="pl-tab-netease">
          <div class="pl-radio-source" hidden></div>
          <div class="pl-radio-frame-wrap">
            <iframe class="pl-radio-frame" id="pl-radio-frame" title="网易云音乐外链播放器" frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="no-referrer-when-downgrade"></iframe>
            <div class="pl-radio-loading" role="status" aria-live="polite">
              <span class="pl-radio-loading-spinner" aria-hidden="true"></span>
              <strong class="pl-radio-loading-title">正在连接网易云音乐外链播放器…</strong>
              <span class="pl-radio-loading-tip">若网络较慢或浏览器拦截了第三方 iframe，可点击下方「网易云原页打开 ↗」直接收听歌单。</span>
            </div>
          </div>
          <p class="pl-radio-foot">
            <span>更多千禧金曲收藏：</span>
            <a class="pl-radio-qq" target="_blank" rel="noopener noreferrer"></a>
            <span class="pl-radio-foot-sep" aria-hidden="true">·</span>
            <a class="pl-radio-netease" href="https://music.163.com/" target="_blank" rel="noopener noreferrer" title="在网易云音乐网页版打开原歌单（第三方 iframe 被拦截时的备用入口）">网易云原页打开 ↗</a>
          </p>
        </section>

        <section class="pl-panel pl-panel--synth" id="pl-panel-synth" role="tabpanel" aria-labelledby="pl-tab-synth" hidden>
          <div class="pl-spectrum-wrap">
            <canvas class="pl-spectrum-canvas" role="button" tabindex="0" aria-label="实时 FFT 频谱屏，点击切换柱状与液态霓虹波形风格" title="点击切换频谱风格"></canvas>
            <div class="pl-spectrum-badge" aria-hidden="true">
              <span class="pl-spectrum-label"></span>
              <span class="pl-spectrum-hint">点击切换风格</span>
            </div>
          </div>

          <div class="pl-now">
            <div class="pl-now-info">
              <span class="pl-now-label">NOW PLAYING</span>
              <b class="pl-now-title"></b>
            </div>
            <span class="pl-now-time">00:00 / 00:00</span>
          </div>

          <div class="pl-controls" role="group" aria-label="播放控制">
            <button type="button" class="pl-btn pl-btn--glass" data-action="prev" aria-label="上一首" title="上一首">⏮</button>
            <button type="button" class="pl-btn pl-btn--play" data-action="play" aria-label="播放" title="播放 / 暂停">▶</button>
            <button type="button" class="pl-btn pl-btn--glass" data-action="next" aria-label="下一首" title="下一首">⏭</button>
            <button type="button" class="pl-btn pl-btn--glass pl-btn--loop" data-action="loop" aria-label="循环模式：列表循环" title="循环模式：列表循环（点击切换单曲循环）"><span class="pl-loop-icon" aria-hidden="true">↻</span><span class="pl-loop-text">列表</span></button>
            <div class="pl-volume">
              <button type="button" class="pl-btn pl-btn--glass pl-mute-btn" data-action="mute" aria-label="系统全局静音" title="系统音量：开启（点击静音）">🔊</button>
              <input type="range" class="pl-volume-range" min="0" max="100" step="1" value="70" aria-label="音量">
              <span class="pl-volume-val">70%</span>
            </div>
          </div>

          <div class="pl-playlist-head">
            <span>PLAYLIST · 3 首合成 + 本地拖歌</span>
            <span class="pl-playlist-count">3 TRACKS</span>
          </div>
          <ul class="pl-playlist" role="listbox" aria-label="播放列表"></ul>

          <div class="pl-dropzone">
            <input type="file" class="pl-file-input" accept=".mp3,.wav,.ogg,.flac,audio/mpeg,audio/wav,audio/ogg,audio/flac" multiple hidden>
            <button type="button" class="pl-btn pl-btn--glass pl-btn--import" data-action="import">＋ 导入本地音频</button>
            <span class="pl-drop-hint">或把 .mp3 / .wav / .ogg / .flac 拖到这里加入播放列表</span>
          </div>
        </section>
      </div>
    `;
    container.appendChild(root);

    const tabs = [...root.querySelectorAll('.pl-tab')];
    const neteasePanel = root.querySelector('#pl-panel-netease');
    const synthPanel = root.querySelector('#pl-panel-synth');
    const sourceWrap = root.querySelector('.pl-radio-source');
    const iframeEl = root.querySelector('#pl-radio-frame');
    const radioFrameWrapEl = root.querySelector('.pl-radio-frame-wrap');
    const radioLoadingTitleEl = root.querySelector('.pl-radio-loading-title');
    const radioLoadingTipEl = root.querySelector('.pl-radio-loading-tip');
    const qqLink = root.querySelector('.pl-radio-qq');
    const neteasePageLink = root.querySelector('.pl-radio-netease');
    const lcdTexts = [...root.querySelectorAll('.pl-lcd-text')];
    const spectrumCanvas = root.querySelector('.pl-spectrum-canvas');
    const spectrumLabel = root.querySelector('.pl-spectrum-label');
    const nowTitleEl = root.querySelector('.pl-now-title');
    const timeEl = root.querySelector('.pl-now-time');
    const playBtn = root.querySelector('[data-action="play"]');
    const loopBtn = root.querySelector('[data-action="loop"]');
    const loopText = loopBtn.querySelector('.pl-loop-text');
    const muteBtn = root.querySelector('[data-action="mute"]');
    const volumeRange = root.querySelector('.pl-volume-range');
    const volumeVal = root.querySelector('.pl-volume-val');
    const playlistEl = root.querySelector('.pl-playlist');
    const countEl = root.querySelector('.pl-playlist-count');
    const dropZone = root.querySelector('.pl-dropzone');
    const fileInput = root.querySelector('.pl-file-input');
    const importBtn = root.querySelector('[data-action="import"]');
    specCtx = spectrumCanvas.getContext('2d');

    // ---------- 电台 iframe / B 站切换 / QQ 外链 ----------

    function setRadioSource(source) {
      radioSource = source === 'bili' && RADIO_BILI_URL ? 'bili' : 'netease';
      const useBili = radioSource === 'bili';
      // 切换 / 首次加载时重新显示「加载中」遮罩，iframe load 后再隐藏
      radioFrameWrapEl.classList.remove('is-loaded');
      if (radioLoadingTitleEl) {
        radioLoadingTitleEl.textContent = useBili
          ? '正在连接 B 站怀旧电台外链播放器…'
          : '正在连接网易云音乐外链播放器…';
      }
      if (radioLoadingTipEl) {
        radioLoadingTipEl.textContent = useBili
          ? '若网络较慢或浏览器拦截了第三方 iframe，可稍候重试，或切换回「网易云歌单」收听。'
          : '若网络较慢或浏览器拦截了第三方 iframe，可点击下方「网易云原页打开 ↗」直接收听歌单。';
      }
      iframeEl.src = useBili ? RADIO_BILI_URL : RADIO_NETEASE_URL;
      iframeEl.title = useBili ? 'B 站怀旧电台外链播放器' : '网易云音乐外链播放器';
      sourceWrap.querySelectorAll('.pl-source-btn').forEach((btn) => {
        const active = btn.dataset.radioSource === radioSource;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    iframeEl.addEventListener('load', () => {
      if (!alive) return;
      radioFrameWrapEl.classList.add('is-loaded');
    });

    if (RADIO_BILI_URL) {
      sourceWrap.hidden = false;
      sourceWrap.innerHTML = `
        <span>电台源：</span>
        <button type="button" class="pl-source-btn" data-radio-source="netease" aria-pressed="false">网易云歌单</button>
        <button type="button" class="pl-source-btn" data-radio-source="bili" aria-pressed="false">B 站怀旧电台</button>
      `;
      sourceWrap.querySelectorAll('.pl-source-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (radioSource === btn.dataset.radioSource) return;
          ctx.playSound?.('click');
          setRadioSource(btn.dataset.radioSource);
          persist();
        });
      });
    }
    setRadioSource(radioSource);

    if (RADIO.qqUrl) {
      qqLink.href = RADIO.qqUrl;
      qqLink.textContent = `${RADIO.qqTitle} ↗`;
    } else {
      qqLink.remove();
      if (qqLink.previousElementSibling && qqLink.previousElementSibling.classList.contains('pl-radio-foot-sep')) {
        qqLink.previousElementSibling.remove();
      }
    }
    neteasePageLink.href = RADIO_NETEASE_PAGE_URL;
    neteasePageLink.textContent = '网易云原页打开 ↗';
    neteasePageLink.title = '在网易云音乐网页版打开原歌单（第三方 iframe 被拦截时的备用入口）';

    // ---------- 本地音频元素 & 持久化 ----------

    audioEl = new Audio();
    audioEl.preload = 'auto';
    audioEl.playsInline = true;
    audioEl.volume = 1;
    audioEl.muted = false;

    function persist() {
      ctx.setState({
        tab: currentTab,
        trackIndex: currentIndex,
        volume,
        playMode,
        spectrumStyle,
        radioSource,
      });
    }

    // ---------- Web Audio 图谱（synth + local → 同一个 AnalyserNode → outputGain） ----------

    function computeOutputTarget() {
      if (lastMuted) return 0;
      return Math.pow(clamp(volume, 0, 1), 1.25) * 0.92;
    }

    function applyOutputGain(immediate = false) {
      if (!audioCtx || !outputGain) return;
      const target = computeOutputTarget();
      const now = audioCtx.currentTime;
      try {
        outputGain.gain.cancelScheduledValues(now);
        if (immediate) outputGain.gain.setValueAtTime(target, now);
        else outputGain.gain.setTargetAtTime(target, now, 0.025);
      } catch { /* 忽略 */ }
    }

    function getNoiseBuffer() {
      if (!audioCtx) return null;
      if (synthNoiseBuffer) return synthNoiseBuffer;
      const len = Math.floor(audioCtx.sampleRate * 0.2);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      synthNoiseBuffer = buf;
      return buf;
    }

    function ensureAudioGraph() {
      if (audioCtx) return audioCtx;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        audioCtx = new Ctor();
      } catch {
        audioCtx = null;
        return null;
      }
      outputGain = audioCtx.createGain();
      outputGain.gain.value = computeOutputTarget();
      outputGain.connect(audioCtx.destination);

      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.74;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -12;
      analyser.connect(outputGain);
      freqData = new Uint8Array(analyser.frequencyBinCount);
      timeData = new Uint8Array(analyser.fftSize);

      synthInput = audioCtx.createGain();
      synthInput.gain.value = 0.72;
      synthInput.connect(analyser);

      // 给合成器一点空间回声（本地音乐会绕过延迟，保持原汁原味）
      synthDelay = audioCtx.createDelay(1.0);
      synthDelay.delayTime.value = 0.31;
      synthFeedback = audioCtx.createGain();
      synthFeedback.gain.value = 0.2;
      synthInput.connect(synthDelay);
      synthDelay.connect(synthFeedback);
      synthFeedback.connect(synthDelay);
      synthDelay.connect(analyser);

      try {
        mediaSource = audioCtx.createMediaElementSource(audioEl);
        mediaSource.connect(analyser);
      } catch {
        mediaSource = null;
      }
      return audioCtx;
    }

    function makeSynthApi(out) {
      const note = (midi, t, dur, opts = {}) => {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        const start = Math.max(t, now + 0.004);
        const freq = midiToFreq(midi);
        const osc = audioCtx.createOscillator();
        osc.type = opts.type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        if (opts.glideTo) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.glideTo), start + Math.max(0.05, dur * 0.85));
        }
        if (opts.detune) osc.detune.setValueAtTime(opts.detune, start);

        let tail = osc;
        if (opts.filterFreq) {
          const filter = audioCtx.createBiquadFilter();
          filter.type = opts.filterType || 'lowpass';
          filter.Q.value = opts.q ?? 0.8;
          filter.frequency.setValueAtTime(Math.max(40, opts.filterFreq), start);
          if (opts.filterTo) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterTo), start + Math.max(0.05, opts.filterDur ?? dur));
          }
          osc.connect(filter);
          tail = filter;
        }

        const g = audioCtx.createGain();
        const peak = Math.max(0.0002, opts.gain ?? 0.08);
        const attack = Math.max(0.003, Math.min(opts.attack ?? 0.008, Math.max(0.01, dur * 0.5)));
        const release = opts.release ?? 0.15;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + attack);
        if (opts.holdSustain) {
          g.gain.setTargetAtTime(peak * (opts.sustain ?? 0.7), start + attack, Math.max(0.03, opts.decay ?? 0.35));
          g.gain.setTargetAtTime(0.0001, start + Math.max(attack + 0.04, dur - release * 0.35), Math.max(0.03, release * 0.35));
        } else {
          g.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(attack + 0.03, dur));
        }
        tail.connect(g);
        g.connect(out);
        osc.start(start);
        osc.stop(start + dur + release + 0.15);
      };

      const hat = (t, gain = 0.02) => {
        if (!audioCtx) return;
        const buf = getNoiseBuffer();
        if (!buf) return;
        const start = Math.max(t, audioCtx.currentTime + 0.004);
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 7000;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(gain, start);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
        src.connect(hp);
        hp.connect(g);
        g.connect(out);
        src.start(start);
        src.stop(start + 0.07);
      };

      return { note, hat };
    }

    // ---------- 内置合成器排程 ----------

    function scheduleSynth() {
      const run = synthRun;
      if (!run || !audioCtx) return;
      const now = audioCtx.currentTime;

      if (run.pendingSwitchAt !== null) {
        if (now >= run.pendingSwitchAt - 0.03) {
          const nextIndex = (currentIndex + 1) % playlist.length;
          synthPausedElapsed = 0;
          playTrackAt(nextIndex);
        }
        return;
      }

      const horizon = now + 0.22;
      let guard = 0;
      while (run.nextTime < horizon && guard < 18) {
        guard += 1;
        if (synthRun !== run) return;
        const t = Math.max(run.nextTime, now + 0.004);
        try {
          run.track.schedule(run.step, t, run.api);
        } catch { /* 单个音符出错不影响后续排程 */ }
        const wasLast = run.step === run.loopSteps - 1;
        run.nextTime += run.stepDur;
        run.step = (run.step + 1) % run.loopSteps;
        if (wasLast) {
          if (playMode === 'all') {
            run.pendingSwitchAt = run.nextTime;
            break;
          }
          run.pendingSwitchAt = null;
        }
      }
    }

    function stopSynthEngine({ keepPosition = false } = {}) {
      if (synthTimer) {
        window.clearInterval(synthTimer);
        synthTimer = 0;
      }
      const run = synthRun;
      synthRun = null;
      if (!run) return;
      if (keepPosition && audioCtx) {
        const elapsed = ((audioCtx.currentTime - run.startTime) % run.loopDuration + run.loopDuration) % run.loopDuration;
        synthPausedElapsed = elapsed;
      }
      const g = run.gain;
      if (audioCtx) {
        try {
          const now = audioCtx.currentTime;
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(1, now);
          g.gain.linearRampToValueAtTime(0.0001, now + 0.035);
        } catch { /* 忽略 */ }
      }
      window.setTimeout(() => {
        try { g.disconnect(); } catch { /* 忽略 */ }
      }, 95);
    }

    function startSynthRun(track, startElapsed = 0) {
      if (!audioCtx || !synthInput) return false;
      stopSynthEngine({ keepPosition: false });
      const out = audioCtx.createGain();
      out.gain.value = 1;
      out.connect(synthInput);

      const loopDuration = track.loopDuration;
      const clampedElapsed = ((startElapsed % loopDuration) + loopDuration) % loopDuration;
      const startStep = Math.min(track.loopSteps - 1, Math.floor(clampedElapsed / track.stepDur));
      const now = audioCtx.currentTime;
      const baseTime = now + 0.06 - clampedElapsed;
      const nextTime = baseTime + startStep * track.stepDur;
      synthRun = {
        track,
        gain: out,
        api: makeSynthApi(out),
        step: startStep,
        nextTime: Math.max(nextTime, now + 0.01),
        startTime: baseTime,
        loopDuration,
        pendingSwitchAt: null,
      };
      synthPausedElapsed = clampedElapsed;
      scheduleSynth();
      synthTimer = window.setInterval(scheduleSynth, 40);
      return true;
    }

    // ---------- 播放控制 ----------

    function currentSynthElapsed() {
      const track = playlist[currentIndex];
      if (!track || track.kind !== 'synth') return 0;
      if (playingKind === 'synth' && synthRun && audioCtx) {
        return ((audioCtx.currentTime - synthRun.startTime) % synthRun.loopDuration + synthRun.loopDuration) % synthRun.loopDuration;
      }
      return synthPausedElapsed;
    }

    function stopLocalElement() {
      try {
        if (audioEl && !audioEl.paused) audioEl.pause();
      } catch { /* 忽略 */ }
    }

    function stopActivePlayback({ keepSynthPosition = false } = {}) {
      if (playingKind === 'synth') {
        stopSynthEngine({ keepPosition: keepSynthPosition });
      } else if (playingKind === 'local' || playingKind === null) {
        if (synthRun) stopSynthEngine({ keepPosition: keepSynthPosition });
        stopLocalElement();
      }
      isPlaying = false;
      playingKind = null;
    }

    async function startCurrent() {
      const track = playlist[currentIndex];
      if (!track) return;
      const token = ++transportToken;
      const ac = ensureAudioGraph();
      if (!ac) {
        ctx.showToast?.('当前浏览器不支持 Web Audio，无法播放');
        return;
      }
      if (ac.state === 'suspended') {
        try { await ac.resume(); } catch { /* 忽略 */ }
      }
      if (!alive || token !== transportToken) return;
      lastMuted = Boolean(typeof ctx.isMuted === 'function' ? ctx.isMuted() : false);
      syncMuteUi();
      applyOutputGain(true);

      if (track.kind === 'synth') {
        stopLocalElement();
        const ok = startSynthRun(track, synthPausedElapsed);
        if (!ok) return;
        playingKind = 'synth';
        isPlaying = true;
      } else {
        stopSynthEngine({ keepPosition: false });
        if (audioEl.src !== track.url) {
          audioEl.src = track.url;
          audioEl.load();
          try { audioEl.currentTime = 0; } catch { /* 忽略 */ }
        }
        audioEl.loop = playMode === 'one';
        try {
          await audioEl.play();
        } catch {
          if (alive && token === transportToken) {
            isPlaying = false;
            playingKind = null;
            updateTransportUi();
            ctx.showToast?.('无法播放该本地音频文件');
          }
          return;
        }
        if (!alive || token !== transportToken) {
          stopLocalElement();
          return;
        }
        playingKind = 'local';
        isPlaying = true;
      }
      updateTransportUi();
      updateTimeUi();
    }

    function pausePlayback() {
      if (!isPlaying) return;
      transportToken += 1;
      stopActivePlayback({ keepSynthPosition: true });
      updateTransportUi();
      updateTimeUi();
    }

    async function togglePlay() {
      ctx.playSound?.('click');
      if (!playlist.length) return;
      if (isPlaying) pausePlayback();
      else await startCurrent();
    }

    function prepareTrackSource() {
      const track = playlist[currentIndex];
      if (!track) return;
      if (track.kind === 'local') {
        if (audioEl.src !== track.url) {
          audioEl.src = track.url;
          audioEl.load();
        }
      }
    }

    function playTrackAt(index, { silent = false } = {}) {
      if (!playlist.length) return;
      const nextIndex = ((index % playlist.length) + playlist.length) % playlist.length;
      transportToken += 1;
      stopActivePlayback({ keepSynthPosition: false });
      synthPausedElapsed = 0;
      if (playingKind === 'local' || audioEl) stopLocalElement();
      currentIndex = nextIndex;
      const track = playlist[currentIndex];
      if (track.kind === 'local') {
        if (audioEl.src !== track.url) {
          audioEl.src = track.url;
          audioEl.load();
        }
        try { audioEl.currentTime = 0; } catch { /* 忽略 */ }
        audioEl.loop = playMode === 'one';
      } else {
        // 切回合成曲时，若音频元素还挂着本地文件则暂时保留 URL（移除曲目时才释放）
      }
      updateTrackUi();
      persist();
      if (!silent) void startCurrent();
    }

    function skipTrack(delta) {
      if (!playlist.length) return;
      ctx.playSound?.('click');
      const wasPlaying = isPlaying;
      const nextIndex = ((currentIndex + delta) % playlist.length + playlist.length) % playlist.length;
      if (wasPlaying) {
        playTrackAt(nextIndex);
        return;
      }
      transportToken += 1;
      stopActivePlayback({ keepSynthPosition: false });
      synthPausedElapsed = 0;
      currentIndex = nextIndex;
      prepareTrackSource();
      updateTrackUi();
      updateTransportUi();
      persist();
    }

    // ---------- 本地音频：导入 / 拖入 / 移除 ----------

    function addLocalFiles(files) {
      const list = Array.from(files || []);
      if (!list.length) return;
      const accepted = [];
      let rejected = 0;
      for (const file of list) {
        const name = String(file && file.name ? file.name : '');
        if (!/\.(mp3|wav|ogg|flac)$/i.test(name)) {
          rejected += 1;
          continue;
        }
        let url = '';
        try {
          url = URL.createObjectURL(file);
        } catch {
          rejected += 1;
          continue;
        }
        const extMatch = name.match(/\.([^.]+)$/);
        accepted.push({
          id: `local-${(localSeq += 1)}`,
          kind: 'local',
          title: name.replace(/\.[^.]+$/, '') || name,
          fileName: name,
          ext: (extMatch ? extMatch[1] : 'audio').toUpperCase(),
          badge: (extMatch ? extMatch[1] : 'audio').toUpperCase(),
          url,
          duration: 0,
        });
      }
      if (!accepted.length) {
        if (rejected) ctx.showToast?.('请选择 .mp3 / .wav / .ogg / .flac 音频文件');
        return;
      }
      const firstIndex = playlist.length;
      playlist.push(...accepted);
      if (rejected) ctx.showToast?.(`已忽略 ${rejected} 个非音频文件`);
      renderPlaylist();
      playTrackAt(firstIndex);
    }

    function removeLocalTrack(index) {
      const track = playlist[index];
      if (!track || track.kind !== 'local') return;
      const wasCurrent = index === currentIndex;
      const resumePlay = isPlaying;
      if (wasCurrent) {
        transportToken += 1;
        stopActivePlayback({ keepSynthPosition: false });
        synthPausedElapsed = 0;
        if (audioEl.src === track.url) {
          try {
            audioEl.pause();
            audioEl.removeAttribute('src');
            audioEl.load();
          } catch { /* 忽略 */ }
        }
      }
      try { URL.revokeObjectURL(track.url); } catch { /* 忽略 */ }
      playlist.splice(index, 1);
      if (index < currentIndex) currentIndex -= 1;
      else if (wasCurrent) currentIndex = Math.min(index, playlist.length - 1);
      currentIndex = clamp(currentIndex, 0, playlist.length - 1);
      prepareTrackSource();
      updateTrackUi();
      updateTransportUi();
      persist();
      if (wasCurrent && resumePlay && playlist.length) {
        void startCurrent();
      }
    }

    // ---------- UI 同步 ----------

    function updateLcdTitle() {
      const track = playlist[currentIndex];
      const title = currentTab === 'netease' ? RADIO.neteaseTitle : (track ? track.title : '—');
      for (const el of lcdTexts) el.textContent = title;
    }

    function updateSpectrumBadge() {
      spectrumLabel.textContent = SPECTRUM_BADGE[spectrumStyle];
      spectrumCanvas.dataset.style = spectrumStyle;
    }

    function updateTransportUi() {
      root.classList.toggle('is-playing', isPlaying);
      root.classList.toggle('is-one', playMode === 'one');
      playBtn.textContent = isPlaying ? '⏸' : '▶';
      playBtn.setAttribute('aria-label', isPlaying ? '暂停' : '播放');
      playBtn.title = isPlaying ? '暂停' : '播放';
      loopText.textContent = playMode === 'one' ? '单曲' : '列表';
      loopBtn.classList.toggle('is-one', playMode === 'one');
      loopBtn.setAttribute('aria-label', playMode === 'one' ? '循环模式：单曲循环' : '循环模式：列表循环');
      loopBtn.title = playMode === 'one' ? '循环模式：单曲循环（点击切换列表循环）' : '循环模式：列表循环（点击切换单曲循环）';
    }

    function updateVolumeUi() {
      const pct = Math.round(volume * 100);
      volumeRange.value = String(pct);
      volumeRange.style.setProperty('--fill', `${pct}%`);
      volumeRange.setAttribute('aria-valuetext', `${pct}%`);
      volumeVal.textContent = `${pct}%`;
    }

    function syncMuteUi() {
      root.classList.toggle('is-muted', lastMuted);
      muteBtn.textContent = lastMuted ? '🔇' : '🔊';
      muteBtn.classList.toggle('is-muted', lastMuted);
      muteBtn.setAttribute('aria-label', lastMuted ? '系统全局静音（点击取消静音）' : '系统全局静音（点击静音）');
      muteBtn.title = lastMuted ? '系统音量：已静音（点击取消静音）' : '系统音量：开启（点击静音）';
      muteBtn.setAttribute('aria-pressed', lastMuted ? 'true' : 'false');
    }

    function updateTimeUi() {
      const track = playlist[currentIndex];
      if (!track) {
        timeEl.textContent = '00:00 / 00:00';
        return;
      }
      let elapsed = 0;
      let total = 0;
      if (track.kind === 'synth') {
        elapsed = currentSynthElapsed();
        total = track.loopDuration;
      } else {
        elapsed = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
        total = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : (track.duration || 0);
      }
      timeEl.textContent = `${formatTime(elapsed)} / ${Number.isFinite(total) && total > 0 ? formatTime(total) : '--:--'}`;
    }

    function updateTrackUi() {
      const track = playlist[currentIndex];
      nowTitleEl.textContent = track ? track.title : '—';
      renderPlaylist();
      updateLcdTitle();
      updateSpectrumBadge();
      updateTransportUi();
      updateTimeUi();
    }

    function renderPlaylist() {
      playlistEl.replaceChildren();
      playlist.forEach((track, idx) => {
        const li = document.createElement('li');
        li.className = 'pl-track-item';
        li.setAttribute('role', 'presentation');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pl-track${idx === currentIndex ? ' is-current' : ''}`;
        btn.dataset.trackIndex = String(idx);
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', idx === currentIndex ? 'true' : 'false');
        btn.title = `播放：${track.title}`;

        const num = document.createElement('span');
        num.className = 'pl-track-num';
        num.textContent = String(idx + 1).padStart(2, '0');
        const title = document.createElement('span');
        title.className = 'pl-track-title';
        title.textContent = track.title;
        const badge = document.createElement('span');
        badge.className = 'pl-track-badge';
        badge.textContent = track.kind === 'local' ? (track.ext || 'FILE') : 'SYNTH';
        btn.append(num, title, badge);
        btn.addEventListener('click', () => {
          ctx.playSound?.('click');
          playTrackAt(idx);
        });
        li.appendChild(btn);

        if (track.kind === 'local') {
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'pl-track-remove';
          rm.setAttribute('aria-label', `移除 ${track.title}`);
          rm.title = '从播放列表移除';
          rm.textContent = '×';
          rm.addEventListener('click', (event) => {
            event.stopPropagation();
            ctx.playSound?.('click');
            removeLocalTrack(idx);
          });
          li.appendChild(rm);
        }
        playlistEl.appendChild(li);
      });
      countEl.textContent = `${playlist.length} TRACKS`;
    }

    function setTab(tab, { silent = false, save = true } = {}) {
      const next = tab === 'synth' ? 'synth' : 'netease';
      currentTab = next;
      root.dataset.tab = next;
      for (const btn of tabs) {
        const active = btn.dataset.tab === next;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.tabIndex = active ? 0 : -1;
      }
      neteasePanel.hidden = next !== 'netease';
      synthPanel.hidden = next !== 'synth';
      if (!silent) ctx.playSound?.('click');
      updateLcdTitle();
      if (next === 'synth') {
        startSpectrumLoop();
        resizeSpectrum();
      }
      if (save) persist();
    }

    // ---------- 实时 FFT 频谱（柱状 + Peak Hold / 液态霓虹波形） ----------

    function roundRect(ctx2, x, y, w, h, r) {
      const radius = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
      ctx2.beginPath();
      ctx2.moveTo(x + radius, y);
      ctx2.lineTo(x + w - radius, y);
      ctx2.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx2.lineTo(x + w, y + h - radius);
      ctx2.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      ctx2.lineTo(x + radius, y + h);
      ctx2.quadraticCurveTo(x, y + h, x, y + h - radius);
      ctx2.lineTo(x, y + radius);
      ctx2.quadraticCurveTo(x, y, x + radius, y);
      ctx2.closePath();
    }

    function resizeSpectrum() {
      if (!specCtx) return false;
      const rect = spectrumCanvas.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      if (w < 4 || h < 4) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === spectrumW && h === spectrumH && dpr === spectrumDpr) return true;
      spectrumW = w;
      spectrumH = h;
      spectrumDpr = dpr;
      spectrumCanvas.width = Math.round(w * dpr);
      spectrumCanvas.height = Math.round(h * dpr);
      specCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    }

    function drawSpectrum(dt, t) {
      const ctx2 = specCtx;
      if (!ctx2 || !spectrumW || !spectrumH) return;
      const w = spectrumW;
      const h = spectrumH;
      ctx2.setTransform(spectrumDpr, 0, 0, spectrumDpr, 0, 0);

      // 暗黑 LCD 底色
      const bg = ctx2.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#020b12');
      bg.addColorStop(0.55, '#041a27');
      bg.addColorStop(1, '#02090f');
      ctx2.fillStyle = bg;
      ctx2.fillRect(0, 0, w, h);

      // 网格刻度
      ctx2.save();
      ctx2.strokeStyle = 'rgba(90, 200, 240, 0.11)';
      ctx2.lineWidth = 1;
      for (let gy = h - 6; gy > 8; gy -= Math.max(12, h / 4)) {
        ctx2.beginPath();
        ctx2.moveTo(0, gy + 0.5);
        ctx2.lineTo(w, gy + 0.5);
        ctx2.stroke();
      }
      ctx2.restore();

      const live = Boolean(analyser && isPlaying);
      if (live) {
        if (freqData.length !== analyser.frequencyBinCount) freqData = new Uint8Array(analyser.frequencyBinCount);
        if (timeData.length !== analyser.fftSize) timeData = new Uint8Array(analyser.fftSize);
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);
      } else {
        if (freqData.length) freqData.fill(0);
        if (timeData.length) timeData.fill(128);
      }

      if (spectrumStyle === 'bars') {
        const gap = Math.max(1.4, w * 0.006);
        const barW = Math.max(2, (w - gap * (BAR_COUNT + 1)) / BAR_COUNT);
        const baseY = h - 5;
        const maxH = Math.max(10, h - 15);
        const grad = ctx2.createLinearGradient(0, baseY, 0, baseY - maxH);
        grad.addColorStop(0, 'rgba(55, 120, 255, 0.95)');
        grad.addColorStop(0.45, 'rgba(60, 210, 255, 0.96)');
        grad.addColorStop(1, 'rgba(175, 252, 255, 1)');

        for (let i = 0; i < BAR_COUNT; i += 1) {
          const norm = i / (BAR_COUNT - 1);
          const startBin = Math.floor(norm ** 1.55 * (freqData.length * 0.72)) + 1;
          const endBin = Math.max(startBin + 1, Math.floor(((i + 0.72) / (BAR_COUNT - 1)) ** 1.55 * (freqData.length * 0.72)) + 2);
          let sum = 0;
          let n = 0;
          for (let b = startBin; b < endBin && b < freqData.length; b += 1) {
            sum += freqData[b];
            n += 1;
          }
          let val = n ? (sum / n) / 255 : 0;
          if (!live) {
            val = 0.06 + 0.038 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 0.45)) + 0.014 * Math.sin(t * 0.7 - i * 0.2);
          }
          const barH = Math.max(2, Math.min(1, val) * maxH);
          if (peakValues[i] < barH) peakValues[i] = barH;
          else peakValues[i] = Math.max(0, peakValues[i] - dt * 34);

          const x = gap + i * (barW + gap);
          ctx2.save();
          ctx2.shadowColor = 'rgba(70, 215, 255, 0.65)';
          ctx2.shadowBlur = live ? 7 : 2;
          ctx2.fillStyle = grad;
          roundRect(ctx2, x, baseY - barH, barW, barH, Math.min(2, barW / 2));
          ctx2.fill();
          ctx2.restore();

          // 经典 Peak Hold 小横条（缓慢下落）
          if (peakValues[i] > 1.2) {
            const py = baseY - peakValues[i];
            ctx2.fillStyle = 'rgba(205, 252, 255, 0.96)';
            ctx2.fillRect(x, py - 1.6, barW, 2.2);
          }
        }
      } else {
        // 液态霓虹波形
        const mid = h * 0.57;
        const amp = h * 0.31;
        const pts = [];
        const count = 64;
        for (let i = 0; i <= count; i += 1) {
          const x = (i / count) * w;
          let v;
          if (live) {
            const idx = Math.min(timeData.length - 1, Math.floor((i / count) * (timeData.length - 1)));
            v = (timeData[idx] - 128) / 128;
            const fi = Math.min(freqData.length - 1, Math.floor((i / count) * freqData.length * 0.5));
            v += (freqData[fi] / 255 - 0.28) * 0.34 * Math.sin(i * 0.25 + t * 2.2);
          } else {
            v = 0.18 * Math.sin(i * 0.35 + t * 1.8) + 0.08 * Math.sin(i * 0.7 - t * 1.1);
          }
          pts.push([x, mid - clamp(v, -1.2, 1.2) * amp]);
        }

        ctx2.save();
        const fillGrad = ctx2.createLinearGradient(0, 0, w, 0);
        fillGrad.addColorStop(0, 'rgba(60, 200, 255, 0.4)');
        fillGrad.addColorStop(0.5, 'rgba(130, 120, 255, 0.34)');
        fillGrad.addColorStop(1, 'rgba(90, 255, 230, 0.34)');
        ctx2.beginPath();
        ctx2.moveTo(0, mid);
        for (const [x, y] of pts) ctx2.lineTo(x, y);
        ctx2.lineTo(w, mid);
        ctx2.closePath();
        ctx2.fillStyle = fillGrad;
        ctx2.globalAlpha = 0.42;
        ctx2.fill();
        ctx2.globalAlpha = 1;

        const lineGrad = ctx2.createLinearGradient(0, 0, w, 0);
        lineGrad.addColorStop(0, '#68f4ff');
        lineGrad.addColorStop(0.42, '#72b7ff');
        lineGrad.addColorStop(0.75, '#c08fff');
        lineGrad.addColorStop(1, '#7fffe0');

        ctx2.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y)));
        ctx2.strokeStyle = lineGrad;
        ctx2.lineWidth = 2.2;
        ctx2.lineJoin = 'round';
        ctx2.lineCap = 'round';
        ctx2.shadowColor = 'rgba(90, 220, 255, 0.95)';
        ctx2.shadowBlur = 12;
        ctx2.stroke();
        ctx2.shadowBlur = 0;
        ctx2.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx2.lineWidth = 0.8;
        ctx2.stroke();

        // 水面倒影
        ctx2.beginPath();
        pts.forEach(([x, y], i) => {
          const my = mid + (mid - y) * 0.55;
          if (i) ctx2.lineTo(x, my);
          else ctx2.moveTo(x, my);
        });
        ctx2.strokeStyle = 'rgba(120, 210, 255, 0.22)';
        ctx2.lineWidth = 1.2;
        ctx2.stroke();
        ctx2.restore();
      }
    }

    function spectrumFrame(now) {
      if (!alive) return;
      spectrumRaf = requestAnimationFrame(spectrumFrame);
      const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
      lastFrameTime = now;
      visualTime += dt;
      if (currentTab === 'synth' && resizeSpectrum()) {
        drawSpectrum(dt, visualTime);
      }
      if (now - lastTimeUi > 120) {
        lastTimeUi = now;
        updateTimeUi();
      }
    }

    function startSpectrumLoop() {
      if (!spectrumRaf && alive) spectrumRaf = requestAnimationFrame(spectrumFrame);
    }

    function toggleSpectrumStyle() {
      spectrumStyle = spectrumStyle === 'bars' ? 'wave' : 'bars';
      updateSpectrumBadge();
      persist();
      ctx.playSound?.('click');
      if (currentTab === 'synth' && resizeSpectrum()) drawSpectrum(0.016, visualTime);
    }

    // ---------- 事件绑定 ----------

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab !== currentTab) setTab(btn.dataset.tab);
      });
      btn.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const nextTab = currentTab === 'netease' ? 'synth' : 'netease';
        setTab(nextTab);
        const nextBtn = tabs.find((b) => b.dataset.tab === nextTab);
        if (nextBtn) nextBtn.focus({ preventScroll: true });
      });
    });

    playBtn.addEventListener('click', () => { void togglePlay(); });
    root.querySelector('[data-action="prev"]').addEventListener('click', () => skipTrack(-1));
    root.querySelector('[data-action="next"]').addEventListener('click', () => skipTrack(1));

    loopBtn.addEventListener('click', () => {
      playMode = playMode === 'one' ? 'all' : 'one';
      ctx.playSound?.('click');
      audioEl.loop = playMode === 'one';
      if (playMode === 'one' && synthRun) synthRun.pendingSwitchAt = null;
      updateTransportUi();
      persist();
    });

    volumeRange.addEventListener('input', () => {
      volume = clamp(Number(volumeRange.value) / 100, 0, 1);
      applyOutputGain();
      updateVolumeUi();
      persist();
    });

    muteBtn.addEventListener('click', () => {
      const next = !lastMuted;
      if (typeof ctx.setMuted === 'function') ctx.setMuted(next);
      lastMuted = Boolean(typeof ctx.isMuted === 'function' ? ctx.isMuted() : next);
      if (!next) ctx.playSound?.('click');
      syncMuteUi();
      applyOutputGain();
    });

    spectrumCanvas.addEventListener('click', toggleSpectrumStyle);
    spectrumCanvas.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleSpectrumStyle();
      }
    });

    importBtn.addEventListener('click', () => {
      ctx.playSound?.('click');
      fileInput.click();
    });
    fileInput.addEventListener('change', () => {
      const files = fileInput.files;
      addLocalFiles(files);
      fileInput.value = '';
    });

    const hasFiles = (event) => Boolean(event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files'));
    root.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (currentTab !== 'synth') setTab('synth');
      dropZone.classList.add('is-dragover');
    });
    root.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      if (currentTab !== 'synth') setTab('synth');
      dropZone.classList.add('is-dragover');
    });
    root.addEventListener('dragleave', (event) => {
      if (!hasFiles(event)) return;
      if (!root.contains(event.relatedTarget)) dropZone.classList.remove('is-dragover');
    });
    root.addEventListener('drop', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      event.stopPropagation();
      dropZone.classList.remove('is-dragover');
      if (currentTab !== 'synth') setTab('synth');
      addLocalFiles(event.dataTransfer.files);
    });

    audioEl.addEventListener('ended', () => {
      if (!alive) return;
      const track = playlist[currentIndex];
      if (!track || track.kind !== 'local') return;
      if (playMode === 'one') {
        try {
          audioEl.currentTime = 0;
          audioEl.play().catch(() => {});
        } catch { /* 忽略 */ }
        return;
      }
      playTrackAt((currentIndex + 1) % playlist.length);
    });
    audioEl.addEventListener('loadedmetadata', () => {
      const track = playlist[currentIndex];
      if (track && track.kind === 'local' && Number.isFinite(audioEl.duration)) {
        track.duration = audioEl.duration;
        updateTimeUi();
      }
    });
    audioEl.addEventListener('error', () => {
      if (!alive) return;
      const track = playlist[currentIndex];
      if (!track || track.kind !== 'local') return;
      isPlaying = false;
      playingKind = null;
      updateTransportUi();
      ctx.showToast?.('本地音频无法播放或格式不受支持');
    });

    // 轮询系统全局静音状态（托盘音量 / 管家 / 其他应用修改时同步静音输出）
    const muteTimer = window.setInterval(() => {
      if (!alive) return;
      const muted = Boolean(typeof ctx.isMuted === 'function' ? ctx.isMuted() : false);
      if (muted !== lastMuted) {
        lastMuted = muted;
        syncMuteUi();
        applyOutputGain();
      }
    }, 120);

    // ---------- 初始化 ----------

    updateVolumeUi();
    syncMuteUi();
    setTab(currentTab, { silent: true, save: false });
    updateTrackUi();
    startSpectrumLoop();

    // 预留 bvid 时如果保存的是 B 站源，setRadioSource 已处理

    // ---------- 清理（关闭窗口自动停止所有声音、清理定时器 / rAF / ObjectURL） ----------

    function cleanup() {
      if (!alive) return;
      alive = false;
      transportToken += 1;
      window.clearInterval(muteTimer);
      if (synthTimer) {
        window.clearInterval(synthTimer);
        synthTimer = 0;
      }
      if (spectrumRaf) {
        cancelAnimationFrame(spectrumRaf);
        spectrumRaf = 0;
      }
      const run = synthRun;
      synthRun = null;
      if (run) {
        try { run.gain.disconnect(); } catch { /* 忽略 */ }
      }
      try { audioEl.pause(); } catch { /* 忽略 */ }
      try {
        audioEl.removeAttribute('src');
        audioEl.load();
      } catch { /* 忽略 */ }
      for (const track of playlist) {
        if (track.kind === 'local' && track.url) {
          try { URL.revokeObjectURL(track.url); } catch { /* 忽略 */ }
          track.url = '';
        }
      }
      try { mediaSource?.disconnect(); } catch { /* 忽略 */ }
      try { synthInput?.disconnect(); } catch { /* 忽略 */ }
      try { synthDelay?.disconnect(); } catch { /* 忽略 */ }
      try { synthFeedback?.disconnect(); } catch { /* 忽略 */ }
      try { analyser?.disconnect(); } catch { /* 忽略 */ }
      try { outputGain?.disconnect(); } catch { /* 忽略 */ }
      if (audioCtx) {
        const closing = audioCtx;
        audioCtx = null;
        outputGain = null;
        analyser = null;
        synthInput = null;
        synthDelay = null;
        synthFeedback = null;
        mediaSource = null;
        try { closing.close().catch(() => {}); } catch { /* 忽略 */ }
      }
    }

    container.__playerCleanup = cleanup;
  },

  unmount(container) {
    if (typeof container.__playerCleanup === 'function') {
      container.__playerCleanup();
      delete container.__playerCleanup;
    }
    container.replaceChildren();
  },
};
