// ============================================================
// BackToTheFuture OS 2026 — scripts/agent/local-butler.js
// 默认离线适配器：中文 / 英文指令解析与人设对话（不发起任何网络请求）
// 依赖：无（应用列表与主题列表由 main.js 注入）
// ============================================================

const APP_ALIASES = {
  blog: ['我的日志', '博客', '日志', '文章', 'blog'],
  timecheck: ['timecheck', 'time check', '未来对照', '时空校准', '校准器', '时间校准', '现实对照', '现实校验', '预言', '校准'],
  'showcase-folder': ['2003 未来展厅', '2003未来展厅', '未来展厅', '展厅', '资源管理器', '文件夹', 'showcase-folder', 'showcase', 'explorer'],
  butler: ['机器人管家', '管家', 'butler', '机器人'],
  'lunar-travel': ['月球国际旅行社', '月球旅行社', '月球旅行', '月球游', '月球', '旅行社', 'lunar', '登月'],
  skycar: ['飞天汽车4s店', '飞天汽车4s', '飞天汽车', '4s店', '4s', '飞行汽车', '飞车', 'skycar', '车行'],
  futurenet: ['未来网', '浏览器', 'futurenet', 'internet explorer', '门户', '上网'],
  recycle: ['回收站', '垃圾桶', 'recycle', '回收'],
  player: ['千禧随身听', '随身听', '音乐播放器', '播放器', '音乐', '放首歌', '听歌', 'player', 'walkman'],
  'holo-messenger': ['全息通讯 2003', '全息通讯', '全息聊天', '找人聊天', '找人聊', '聊天', 'msn', 'holo-messenger', 'holo'],
  minesweeper: ['经典扫雷', '量子排雷 2026', '量子排雷', '扫雷', '排雷', '玩游戏', '游戏', 'minesweeper'],
  guestbook: ['时光留言板', '复古留言板', '留言板', '留言簿', '留言', 'guestbook'],
  display: ['显示属性', '显示设置', '主题设置', '壁纸设置', 'display', '显示'],
  about: ['关于本机', '关于', '系统属性', '系统信息', '本机', 'about'],
};

const FALLBACK_APP_TITLES = {
  blog: '我的日志',
  timecheck: '未来对照 TimeCheck 2026',
  'showcase-folder': '2003 未来展厅',
  butler: '机器人管家',
  'lunar-travel': '月球国际旅行社',
  skycar: '飞天汽车 4S 店',
  futurenet: '未来网',
  recycle: '回收站',
  player: '千禧随身听 2003',
  'holo-messenger': '全息通讯 2003',
  minesweeper: '经典扫雷 · 量子排雷 2026',
  guestbook: '时光留言板',
  display: '显示属性',
  about: '关于本机',
};

const FALLBACK_THEME_NAMES = {
  luna: 'Luna 2001',
  chrome: 'Chrome 2003',
  aero: 'Aero 2006',
};

const THEME_LINES = {
  luna: '蓝天、草坡和翠绿开始按钮，经典得刚刚好。',
  chrome: '液态铬金属已经就位，未来感拉满！',
  aero: '碧水、绿叶和毛玻璃，像把 2006 年的美梦装进了屏幕。',
};

const HELP_TEXT = [
  '我是您的 2003 款家用机器人管家，本地规则引擎离线待命，可以帮您：',
  '· 打开 / 关闭未来程序：「打开未来对照」「关闭未来网」「看看飞天汽车」',
  '· 博客与机主：「打开博客」「看日志」「最新文章」「关于博主」',
  '· 切换桌面主题：「切换到 Aero」「换成铬金属」「回到经典 XP」',
  '· 听音乐：「打开音乐」「放首歌」「千禧随身听」',
  '· 新程序：「打开全息通讯」「找人聊」「来局扫雷」「玩游戏」「看看留言板」',
  '· 未来展厅：「打开展厅」「2003 未来展厅」——收纳月球旅行社、飞天汽车、未来网、扫雷与机器人管家，也可直接说程序名打开',
  '· 屏幕保护：「打开屏保」「气泡屏保」「3D 管道」「星空屏保」',
  '· 控制声音：「静音」「打开声音」',
  '· 关闭时间机器：「关机」',
  '· 触发彩蛋：「蓝屏」「毁灭吧」「时间悖论」',
  '· 陪我聊天：「现在几几年」「你是谁」「2026 年有飞行汽车吗」',
  '想接入外部 Agent？在控制台调用 window.BTF.registerAgent(adapter) 即可接管我。',
].join('\n');

function normalize(text) {
  return String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function createLocalButler({ apps = [], themes = [] } = {}) {
  const appTitles = { ...FALLBACK_APP_TITLES };
  for (const app of apps) {
    if (app && app.id) appTitles[app.id] = app.title || appTitles[app.id] || app.id;
  }
  const themeNames = { ...FALLBACK_THEME_NAMES };
  for (const theme of themes) {
    if (theme && theme.id) themeNames[theme.id] = theme.name || themeNames[theme.id] || theme.id;
  }

  function titleOf(appId) {
    return appTitles[appId] || appId;
  }

  function themeNameOf(themeId) {
    return themeNames[themeId] || themeId;
  }

  /** 在文本里寻找应用别名（优先匹配更长的别名，避免「显示」抢在「显示属性」前面） */
  function findApp(text) {
    let best = null;
    let bestLen = 0;
    for (const [appId, aliases] of Object.entries(APP_ALIASES)) {
      for (const alias of aliases) {
        if (text.includes(alias) && alias.length > bestLen) {
          best = appId;
          bestLen = alias.length;
        }
      }
    }
    return best;
  }

  function findThemeTarget(text) {
    if (/(aero|玻璃|水滴|生态|极光|毛玻璃|碧水|翠绿)/.test(text)) return 'aero';
    if (/(chrome|铬|液态|金属|银|y2k)/.test(text)) return 'chrome';
    if (/(luna|xp|经典|草坡|蓝天|bliss|怀旧)/.test(text)) return 'luna';
    return null;
  }

  function formatNow(context) {
    const raw = context && context.time ? new Date(context.time) : new Date();
    const date = Number.isNaN(raw.getTime()) ? new Date() : raw;
    const y = date.getFullYear();
    const m = date.getMonth() + 1;
    const d = date.getDate();
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return { y, m, d, hh, mm };
  }

  async function send({ messages = [], context = {} } = {}) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const rawText = lastUser ? lastUser.text : '';
    const text = normalize(rawText);

    if (!text) {
      return { text: '您好，我在听。试试说「帮助」看看我能做什么。', actions: [] };
    }

    const contextApps = Array.isArray(context.availableApps) ? context.availableApps : Object.keys(APP_ALIASES);
    const hasApp = (id) => contextApps.includes(id) || Object.prototype.hasOwnProperty.call(APP_ALIASES, id);

    // ---------- 1. 帮助 ----------
    if (/(帮助|指令|命令|你能做什么|你会什么|怎么用|有哪些功能|菜单|help|commands?)/.test(text)) {
      return { text: HELP_TEXT, actions: [] };
    }

    // ---------- 1.5 时空悖论蓝屏彩蛋 ----------
    if (/(蓝屏|bsod|毁灭吧|时间悖论)/.test(text)) {
      return {
        text: '检测到您的暴躁值已经突破 2003 年的安全阈值——既然您诚心诚意地召唤，那就请欣赏一场跨越 23 年的时空悖论蓝屏吧！放心，按任意键或点一下画面就能回来，所有窗口都给您原样留着。',
        actions: [{ type: 'bsod' }],
      };
    }

    // ---------- 2. 关机 ----------
    if (/(关机|关闭时间机器|关掉时间机器|关闭系统|关闭电脑|关掉电脑|shutdown|power off|turn off)/.test(text)) {
      return {
        text: '正在为您关闭时间机器，晚安，未来见！',
        actions: [{ type: 'shutdown' }],
      };
    }

    // ---------- 3. 声音控制（取消静音必须先于静音判断，因为「取消静音」包含「静音」） ----------
    const wantsUnmute = /(取消静音|解除静音|打开声音|开启声音|恢复声音|打开音量|开启音量|声音打开|声音开|unmute|sound on|turn on sound|enable sound)/.test(text);
    const wantsMute = !wantsUnmute && /(静音|关闭声音|关掉声音|关闭音量|关掉音量|声音关|别出声|安静|mute|silence)/.test(text);
    if (wantsUnmute) {
      if (context.muted === false) {
        return { text: '声音本来就是开着的哦，现在可以听到我的合成音效。', actions: [] };
      }
      return {
        text: '声音已恢复，系统音效重新上线！',
        actions: [{ type: 'set-muted', muted: false }],
      };
    }
    if (wantsMute) {
      if (context.muted === true) {
        return { text: '我现在已经静音啦，想听声音可以说「打开声音」。', actions: [] };
      }
      return {
        text: '已静音，世界安静了。想恢复的话说一声「打开声音」。',
        actions: [{ type: 'set-muted', muted: true }],
      };
    }

    // ---------- 4. 闲聊彩蛋（先于应用别名匹配，避免「2026 年有飞行汽车吗」被当作打开应用） ----------
    if (/(几几年|哪一年|哪年|今年是哪|现在是.*年|几点|几号|几月|现在.*时间|what year|what time|what'?s the time)/.test(text)) {
      const { y, m, d, hh, mm } = formatNow(context);
      const askClock = /(几点|时间|what time|what'?s the time)/.test(text);
      const body = askClock
        ? `现在是 ${y} 年 ${m} 月 ${d} 日 ${hh}:${mm}（本机时钟永远显示 2026 年）。`
        : `现在是 ${y} 年 ${m} 月。`;
      return {
        text: `${body}对一台 2003 年出厂的概念机来说，未来已经到站啦——欢迎来到 2026！`,
        actions: [],
      };
    }

    if (/(你是谁|你叫什么|你的名字|介绍.*自己|who are you|your name)/.test(text)) {
      return {
        text: '我是 BTF-2003 号家用机器人管家，2003 年随这台未来概念机一起出厂，目前运行在本地规则引擎上（离线待命，不联网、不偷懒）。您可以让我打开未来程序、切换主题或静音；接入外部 Agent 后，我还能变得更聪明。',
        actions: [],
      };
    }

    if (/(飞行汽车|飞车).*(吗|有没有|有吗|真的|实现|怎么样|能飞|普及)|有.*(飞行汽车|飞车)/.test(text)) {
      return {
        text: '您问到点子上了！飞行汽车在 2026 年只能算「部分实现」：电动垂直起降飞行器已经试飞，但空中高速还没修到您家楼下。想看看 2026 款的话，可以对我说「打开飞天汽车」。',
        actions: [],
      };
    }

    if (/(月球酒店|太空度假|月球旅行|去月球).*(吗|有没有|真的|能去|实现|怎么样)|(2026).*(月球|太空)/.test(text)) {
      return {
        text: '月球酒店在 2026 年仍然落空——太空旅游只属于极少数人。不过在「月球国际旅行社」里，2026 航季的船票已经开放预订啦，说「打开月球旅行社」就能逛一逛。',
        actions: [],
      };
    }

    if (/^(你好|您好|嗨|哈喽|哈啰|早上好|下午好|晚上好|hi|hello|hey|yo)(\b|$|\s|[!！,，。.~～])/.test(text) || (/^(你好|您好|嗨|哈喽|哈啰)/.test(text) && text.length <= 16)) {
      return {
        text: '您好，未来访客！我是您的机器人管家。需要我帮您打开什么程序，还是换个桌面主题？',
        actions: [],
      };
    }

    if (/(谢谢|感谢|多谢|thank|thanks|thx)/.test(text)) {
      return {
        text: '不客气！为您服务是 2003 年就写进我芯片里的最高指令。',
        actions: [],
      };
    }

    if (/(笑话|讲个|无聊|开心|难过|心情|在吗|天气|吃了吗|晚安|早安)/.test(text)) {
      if (/笑话|讲个|无聊/.test(text)) {
        return {
          text: '为什么时间机器从不迟到？因为它总是「提前」出发！……抱歉，这是我芯片里库存的 2003 年冷笑话。要不要打开「未来网」逛逛转移一下注意力？',
          actions: [],
        };
      }
      if (/晚安/.test(text)) {
        return { text: '晚安，未来访客。需要的话可以说「关机」，我会替您安全关闭时间机器。', actions: [] };
      }
      if (/天气/.test(text)) {
        return {
          text: '本机没有接入天气传感器；不过根据 2003 年的想象，2026 年的天气应该每天都适合飞行。',
          actions: [],
        };
      }
      return {
        text: '我一直都在！无聊的话，试试「切换到 Aero」换换心情，或者打开「未来网」逛逛 2003 年的门户首页。',
        actions: [],
      };
    }

    // ---------- 4.5 博客与机主（先于通用应用匹配，便于携带 params） ----------
    if (/(最新文章|最新一篇|最新日志|最新的文章|最近写的|最近的文章|最新博文|latest (post|article)|newest (post|article))/.test(text)) {
      if (hasApp('blog')) {
        return {
          text: '好的，这就为您翻到机主最新的一篇日志。',
          actions: [{ type: 'open-app', app: 'blog', params: { latest: true } }],
        };
      }
    }
    if (/(关于博主|关于机主|关于作者|机主是谁|博主是谁|作者是谁|who is the (author|blogger|owner)|about the (author|blogger|owner))/.test(text)) {
      return {
        text: '这就为您打开「关于本机」——里面新增了「当前机主 · About Me」区块，可以认识一下机主。',
        actions: [{ type: 'open-app', app: 'about' }],
      };
    }

    // ---------- 4.6 千禧随身听（音乐播放器） ----------
    const saysClose = /(关闭|关掉|退出|收起|关一下|close|quit|exit)/.test(text);
    if (!saysClose && /(放首歌|放一首歌|来首歌|听歌|想听歌|来点音乐|播放音乐|千禧随身听|随身听|音乐播放器|walkman)/.test(text)) {
      if (hasApp('player')) {
        const opened = Array.isArray(context.openApps) && context.openApps.includes('player');
        return {
          text: opened
            ? '千禧随身听已经开着啦，这就为您切到最前面——液态银蓝面板和真 FFT 频谱都准备好了。'
            : '好的，正在为您启动「千禧随身听 2003」——网易云歌单、未来合成与本地拖歌都准备好了。',
          actions: [{ type: 'open-app', app: 'player' }],
        };
      }
    }

    // ---------- 4.7 屏幕保护程序预览 ----------
    const wantsSaver = /(屏保|屏幕保护|screensaver)/.test(text);
    let saverId = null;
    let saverLabel = '';
    if (/(气泡|bubble|aero)/.test(text)) { saverId = 'bubbles'; saverLabel = '折射玻璃大气泡'; }
    else if (/(管道|pipe|tube)/.test(text)) { saverId = 'pipes'; saverLabel = '经典 3D 彩色管道'; }
    else if (/(星空|星域|曲速|隧道|star|warp|星舰)/.test(text)) { saverId = 'starfield'; saverLabel = '3D 曲速星空隧道'; }
    const explicitSaverPhrase = /(3d\s*管道|3d管道|彩色管道|曲速星空)/.test(text);
    if (wantsSaver || (saverId && explicitSaverPhrase)) {
      if (!saverId) { saverId = 'bubbles'; saverLabel = '折射玻璃大气泡'; }
      return {
        text: `好的，正在为您启动「${saverLabel}」屏幕保护预览——移动鼠标超过 15px、点击画面或按任意键就能回来。`,
        actions: [{ type: 'start-screensaver', saver: saverId }],
      };
    }

    // ---------- 5. 主题切换 ----------
    const hasThemeWord = /(主题|皮肤|风格|壁纸|换肤|theme|skin|桌面)/.test(text);
    const hasSwitchVerb = /(切换|换|切成|改成|变成|回到|切到|改用|用一下|set|switch|change)/.test(text);
    const themeTarget = findThemeTarget(text);
    if (themeTarget && (hasThemeWord || hasSwitchVerb || /(aero|chrome|luna)/.test(text))) {
      const targetId = themeTarget;
      const targetName = themeNameOf(targetId);
      if (context.theme === targetId) {
        return {
          text: `现在已经是「${targetName}」主题啦，要不要试试另外两套？比如「切换到 Chrome」或「切换到 Aero」。`,
          actions: [],
        };
      }
      return {
        text: `已换装完成：${targetName}。${THEME_LINES[targetId] || ''}`,
        actions: [{ type: 'set-theme', theme: targetId }],
      };
    }
    if (hasThemeWord && !themeTarget && hasSwitchVerb) {
      return {
        text: '本机共有三套主题：Luna 2001（经典蓝天草坡）、Chrome 2003（液态铬金属）、Aero 2006（毛玻璃碧水绿叶）。您想换哪一套？',
        actions: [],
      };
    }

    // ---------- 6. 打开 / 关闭应用 ----------
    const appId = findApp(text);
    const asksClose = /(关闭|关掉|退出|收起|关一下|close|quit|exit)/.test(text);
    const asksOpen = /(打开|开启|启动|进入|运行|看看|看一下|看|读|浏览|逛逛|访问|open|launch|start|run|show)/.test(text);

    if (asksClose && appId) {
      if (Array.isArray(context.openApps) && !context.openApps.includes(appId)) {
        return { text: `「${titleOf(appId)}」现在并没有打开哦。需要我帮您打开它吗？`, actions: [] };
      }
      return {
        text: `已为您收起「${titleOf(appId)}」。`,
        actions: [{ type: 'close-app', app: appId }],
      };
    }

    if (asksClose && !appId && /(当前|窗口|这个|它|刚才|active)/.test(text)) {
      if (context.activeApp) {
        const activeId = context.activeApp;
        return {
          text: `已为您收起当前窗口「${titleOf(activeId)}」。`,
          actions: [{ type: 'close-app', app: activeId }],
        };
      }
      return { text: '现在没有打开的窗口可以关闭哦。', actions: [] };
    }

    if (asksOpen && appId && hasApp(appId)) {
      const opened = Array.isArray(context.openApps) && context.openApps.includes(appId);
      return {
        text: opened
          ? `「${titleOf(appId)}」已经开着啦，这就为您切到最前面。`
          : `好的，正在为您启动「${titleOf(appId)}」。`,
        actions: [{ type: 'open-app', app: appId }],
      };
    }

    // 仅说出应用名称（无动词）也尝试打开
    if (appId && hasApp(appId) && text.length <= 24 && !asksClose) {
      return {
        text: `正在为您打开「${titleOf(appId)}」。`,
        actions: [{ type: 'open-app', app: appId }],
      };
    }

    if (/(2026)/.test(text)) {
      return {
        text: '2026 年已经到站！视频通话、AI 助手、网上购物都已实现；飞行汽车、月球酒店和全能机器人管家还在路上。您可以去「未来对照 TimeCheck 2026」看看 12 项预言的成绩单。',
        actions: [],
      };
    }

    // ---------- 7. 兜底 ----------
    return {
      text: '抱歉，我的本地规则引擎还没学会这句话。可以试试「帮助」查看我会的指令，或者说「打开未来对照」「切换到 Aero」「静音」。',
      actions: [],
    };
  }

  return {
    name: 'local-butler',
    send,
  };
}
