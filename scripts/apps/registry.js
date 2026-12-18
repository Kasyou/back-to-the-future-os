// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/registry.js
// 全部 14 个应用的元数据注册与统一挂载表（blog 排在桌面与开始菜单第 1 位）
// 桌面仅保留 8 项常用入口；其余 5 个经典程序收纳进「2003 未来展厅」（showcase-folder），
// 开始菜单仍保持全部应用可直达。
// ============================================================

import { app as blog } from './blog.js';
import { app as timecheck } from './timecheck.js';
import { app as showcaseFolder } from './showcase-folder.js';
import { app as butler } from './butler.js';
import { app as lunarTravel } from './lunar-travel.js';
import { app as skycar } from './skycar.js';
import { app as futurenet } from './futurenet.js';
import { app as recycle } from './recycle.js';
import { app as player } from './player.js';
import { app as holoMessenger } from './holo-messenger.js';
import { app as minesweeper } from './minesweeper.js';
import { app as guestbook } from './guestbook.js';
import { app as display } from './display.js';
import { app as about } from './about.js';

// 桌面端（>768px）自适应默认尺寸比例：defaultSize 作为下限，按工作区宽高比例放大并受上限约束。
// 仅用于主要内容窗口；display / about / recycle / minesweeper / player 等小工具窗口保持固定中小尺寸。
const DESKTOP_RATIO_PRESETS = {
  // 博客：width = clamp(840, work.width * 0.66, 1140)，height = clamp(580, work.height * 0.84, 800)
  blog: { widthRatio: 0.66, heightRatio: 0.84, maxWidth: 1140, maxHeight: 800 },
  timecheck: { widthRatio: 0.58, heightRatio: 0.8, maxWidth: 1000, maxHeight: 740 },
  'showcase-folder': { widthRatio: 0.58, heightRatio: 0.78, maxWidth: 1000, maxHeight: 740 },
  butler: { widthRatio: 0.56, heightRatio: 0.78, maxWidth: 960, maxHeight: 740 },
  'lunar-travel': { widthRatio: 0.6, heightRatio: 0.8, maxWidth: 1040, maxHeight: 740 },
  skycar: { widthRatio: 0.61, heightRatio: 0.8, maxWidth: 1040, maxHeight: 740 },
  futurenet: { widthRatio: 0.58, heightRatio: 0.79, maxWidth: 1000, maxHeight: 740 },
  'holo-messenger': { widthRatio: 0.58, heightRatio: 0.78, maxWidth: 1000, maxHeight: 740 },
  guestbook: { widthRatio: 0.56, heightRatio: 0.78, maxWidth: 960, maxHeight: 740 },
};

function withDefaultRatio(app) {
  const defaultRatio = DESKTOP_RATIO_PRESETS[app.id];
  return defaultRatio ? { ...app, defaultRatio } : app;
}

export const registry = [
  blog,
  timecheck,
  showcaseFolder,
  butler,
  lunarTravel,
  skycar,
  futurenet,
  recycle,
  player,
  holoMessenger,
  minesweeper,
  guestbook,
  display,
  about,
].map(withDefaultRatio);

export function getApp(id) {
  return registry.find((app) => app.id === id) || null;
}
