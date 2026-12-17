// ============================================================
// BackToTheFuture OS 2026 — scripts/os/audio.js
// Web Audio 实时合成音效引擎（不加载任何音频文件）
// 支持：boot / click / open / close / minimize / error / notify / shutdown
// 依赖：state.js
// ============================================================

import { state, emit } from './state.js';

let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
let unlocked = false;
let unlockBound = false;

function ensureContext() {
  if (audioCtx) return audioCtx;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  try {
    audioCtx = new AudioCtor();
  } catch (err) {
    console.warn('[audio] 当前浏览器无法创建 AudioContext：', err);
    return null;
  }
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.55;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}

/** 首次交互解锁 Web Audio（可在任意用户手势中多次调用） */
export function unlockAudio() {
  const ctx = ensureContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  unlocked = true;
  return true;
}

export function isAudioUnlocked() {
  return Boolean(unlocked && audioCtx && audioCtx.state === 'running');
}

/** 在 window 上绑定一次性的首次交互解锁监听（pointerdown / keydown，捕获阶段） */
export function bindAudioUnlock() {
  if (unlockBound) return;
  unlockBound = true;
  const handler = () => {
    unlockAudio();
    window.removeEventListener('pointerdown', handler, true);
    window.removeEventListener('keydown', handler, true);
  };
  window.addEventListener('pointerdown', handler, true);
  window.addEventListener('keydown', handler, true);
}

// ---------- 合成基元 ----------

function tone({
  type = 'sine',
  freq = 440,
  endFreq = null,
  start = 0,
  duration = 0.2,
  gain = 0.1,
  attack = 0.006,
}) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + start;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(t0);
  osc.stop(t0 + duration + 0.04);
}

function getNoiseBuffer() {
  if (!audioCtx) return null;
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(audioCtx.sampleRate * 0.25);
  noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function noise({
  start = 0,
  duration = 0.04,
  gain = 0.08,
  filterType = 'bandpass',
  filterFreq = 2200,
  q = 0.9,
}) {
  if (!audioCtx) return;
  const buffer = getNoiseBuffer();
  if (!buffer) return;
  const t0 = audioCtx.currentTime + start;
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, t0);
  filter.Q.setValueAtTime(q, t0);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(filter);
  filter.connect(g);
  g.connect(masterGain);
  src.start(t0);
  src.stop(t0 + duration + 0.02);
}

// ---------- 8 种原创音效 ----------

const SOUND_BUILDERS = {
  // 温暖上升的千年之交水晶和弦
  boot() {
    const notes = [
      [523.25, 0.0, 0.9],
      [659.25, 0.09, 0.9],
      [783.99, 0.18, 1.0],
      [987.77, 0.27, 1.1],
      [1174.66, 0.36, 1.35],
    ];
    for (const [freq, start, duration] of notes) {
      tone({ type: 'sine', freq, start, duration, gain: 0.13, attack: 0.014 });
      tone({ type: 'triangle', freq: freq * 2, start, duration: duration * 0.55, gain: 0.028, attack: 0.01 });
    }
    tone({ type: 'triangle', freq: 130.81, start: 0, duration: 1.9, gain: 0.07, attack: 0.2 });
    tone({ type: 'sine', freq: 196.0, start: 0.1, duration: 1.8, gain: 0.055, attack: 0.2 });
    tone({ type: 'sine', freq: 2349.3, start: 0.44, duration: 0.65, gain: 0.03, attack: 0.006 });
  },

  // 短促机械微动声
  click() {
    noise({ start: 0, duration: 0.035, gain: 0.11, filterType: 'bandpass', filterFreq: 2600, q: 0.9 });
    tone({ type: 'triangle', freq: 1100, endFreq: 720, start: 0, duration: 0.045, gain: 0.05, attack: 0.002 });
  },

  // 清脆玻璃升调
  open() {
    tone({ type: 'sine', freq: 783.99, start: 0, duration: 0.2, gain: 0.1, attack: 0.004 });
    tone({ type: 'sine', freq: 1174.66, start: 0.075, duration: 0.3, gain: 0.09, attack: 0.004 });
    tone({ type: 'triangle', freq: 1567.98, start: 0.09, duration: 0.16, gain: 0.028, attack: 0.004 });
  },

  // 轻柔降调
  close() {
    tone({ type: 'sine', freq: 880, endFreq: 587.33, start: 0, duration: 0.2, gain: 0.085, attack: 0.004 });
    tone({ type: 'triangle', freq: 587.33, start: 0.06, duration: 0.16, gain: 0.04, attack: 0.004 });
  },

  // 下滑音
  minimize() {
    tone({ type: 'sine', freq: 740, endFreq: 260, start: 0, duration: 0.17, gain: 0.085, attack: 0.004 });
    noise({ start: 0.11, duration: 0.045, gain: 0.035, filterType: 'bandpass', filterFreq: 1200, q: 0.8 });
  },

  // 经典双音低沉提示
  error() {
    tone({ type: 'triangle', freq: 233.08, start: 0, duration: 0.16, gain: 0.14, attack: 0.005 });
    tone({ type: 'sine', freq: 233.08, start: 0, duration: 0.16, gain: 0.07, attack: 0.005 });
    tone({ type: 'triangle', freq: 174.61, start: 0.2, duration: 0.22, gain: 0.14, attack: 0.005 });
    tone({ type: 'sine', freq: 174.61, start: 0.2, duration: 0.22, gain: 0.07, attack: 0.005 });
  },

  // 气泡双连清脆音
  notify() {
    tone({ type: 'sine', freq: 1318.51, endFreq: 1567.98, start: 0, duration: 0.1, gain: 0.085, attack: 0.004 });
    tone({ type: 'sine', freq: 1760, start: 0.1, duration: 0.2, gain: 0.085, attack: 0.004 });
    tone({ type: 'triangle', freq: 2637.02, start: 0.1, duration: 0.08, gain: 0.018, attack: 0.003 });
  },

  // 舒缓下降渐弱和弦
  shutdown() {
    const notes = [
      [783.99, 0.0, 1.2],
      [659.25, 0.16, 1.25],
      [523.25, 0.32, 1.35],
      [392.0, 0.5, 1.65],
    ];
    for (const [freq, start, duration] of notes) {
      tone({ type: 'sine', freq, start, duration, gain: 0.11, attack: 0.02 });
      tone({ type: 'triangle', freq: freq / 2, start, duration, gain: 0.03, attack: 0.03 });
    }
    tone({ type: 'sine', freq: 130.81, start: 0.2, duration: 1.9, gain: 0.06, attack: 0.25 });
  },
};

/**
 * 播放合成音效。静音或尚未解锁时静默跳过。
 * @param {'boot'|'click'|'open'|'close'|'minimize'|'error'|'notify'|'shutdown'} name
 */
export function playSound(name) {
  if (state.muted) return false;
  const builder = SOUND_BUILDERS[name];
  if (!builder || !audioCtx) return false;
  if (audioCtx.state !== 'running') {
    // 首次手势刚调用 resume() 时上下文可能仍是 suspended：恢复后再合成，避免首音被吞
    if (unlocked && audioCtx.state === 'suspended') {
      audioCtx.resume().then(() => {
        if (state.muted || !audioCtx || audioCtx.state !== 'running') return;
        try {
          builder();
        } catch (err) {
          console.warn(`[audio] 播放 "${name}" 失败：`, err);
        }
      }).catch(() => {});
      return true;
    }
    return false;
  }
  try {
    builder();
    return true;
  } catch (err) {
    console.warn(`[audio] 播放 "${name}" 失败：`, err);
    return false;
  }
}

// ---------- 静音控制 ----------

export function setMuted(muted) {
  state.muted = Boolean(muted);
  emit('mutechange', { muted: state.muted });
  return state.muted;
}

export function isMuted() {
  return state.muted;
}

export function toggleMuted() {
  return setMuted(!state.muted);
}
