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
];

export function getApp(id) {
  return registry.find((app) => app.id === id) || null;
}
