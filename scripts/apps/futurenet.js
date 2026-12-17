// ============================================================
// BackToTheFuture OS 2026 — scripts/apps/futurenet.js
// 未来网：IE6 时代复古浏览器外壳 + 2000 年代中文门户页
// （未来新闻、访客计数器、建站中徽章、友情链接、CSS 滚动公告）
// 联动：头条下方的「机主最新日志」直链卡片（读取 posts/index.json）；
//       友情链接页提供机主的 GitHub 入口（来自 data/profile.js），
//       profile.friends 非空时才额外展示真实友链区块（默认留空不渲染）
// 依赖：data/profile.js（通过 ctx 调用系统能力）
// ============================================================

import profile from '../../data/profile.js';

export const NEWS = [
  {
    id: 'n1',
    tag: '科技',
    title: '2026 年人人都能视频通话？专家：可视电话将走进千家万户',
    date: '2003-10-21',
    lead: '本报讯 在昨日举行的未来通信峰会上，专家演示了新一代可视电话：只要按下按钮，通话双方的影像就会出现在屏幕上。专家预测，到 2026 年，家家户户都将拥有一部可视电话，面对面聊天不再是梦想。',
  },
  {
    id: 'n2',
    tag: '出行',
    title: '国产飞天汽车预计 2020 年量产，空中高速规划图首次曝光',
    date: '2003-06-08',
    lead: '记者从飞天汽车概念厂获悉，首款家用悬浮轿车「星云 S1」已完成风洞测试，预计最快 2020 年量产。规划图显示，未来城市之间将建成多层空中高速，限高 800 米，堵车将成为历史名词。',
  },
  {
    id: 'n3',
    tag: '旅游',
    title: '月球国际旅行社挂牌成立，首批「月海七日游」名额今日开抢',
    date: '2003-11-02',
    lead: '本报讯 月球国际旅行社今日正式挂牌，首批推出月海七日游、环形山蜜月、地球观测站三条线路，最早 2026 年出发。负责人表示：只要攒够太空币，普通家庭也能去月球过周末。',
  },
  {
    id: 'n4',
    tag: '电脑',
    title: '专家预测：到 2026 年电脑将听懂人话，还会帮小学生写作业',
    date: '2003-09-15',
    lead: '在近日召开的软件博览会上，多位专家一致认为，人工智能将在二十年内取得突破：电脑不仅能听懂人话，还能替主人写文章、查资料、安排日程，成为名副其实的「机箱里的秘书」。',
  },
  {
    id: 'n5',
    tag: '办公',
    title: '本网特稿：无纸化办公还有多远？专家称 2010 年前纸厂将转型',
    date: '2003-08-30',
    lead: '随着电子文档与网络会议的普及，越来越多的公司开始尝试「无纸化办公」。有专家乐观预计，2010 年前办公室将不再出现一张纸。不过也有网友留言：打印机旁边的便利贴表示不服。',
  },
  {
    id: 'n6',
    tag: '生活',
    title: '机器人管家何时走进寻常百姓家？厂商：5 年内价格将降至轿车水平',
    date: '2003-07-12',
    lead: '会做饭、会拖地、会在你回家时说「欢迎回来」的机器人管家，一直是科幻电影里的常客。多家厂商昨日透露，随着电子宠物与机器狗的热销，全能型机器人管家有望在 5 年内进入普通家庭。',
  },
  {
    id: 'n7',
    tag: '通信',
    title: '全息通话技术取得突破：未来打电话能「见到」对方',
    date: '2003-05-19',
    lead: '实验室里，研究人员对着镜头挥手，远在另一端的房间里立刻出现了他的立体影像。专家表示，全息通话走进家庭只是时间问题，到 2026 年，打电话时对方的全息影像将坐在你对面。',
  },
  {
    id: 'n8',
    tag: '调查',
    title: '调查：八成网友相信 2026 年人类将建成月球酒店',
    date: '2003-12-01',
    lead: '本网联合多家论坛发起「你最期待的未来」投票，共吸引两万余名网友参与。结果显示，八成网友相信 2026 年人类将建成月球酒店，七成网友期待飞行汽车，还有网友认真提问：月球酒店能拨号上网吗？',
  },
];

export const INTERNAL_LINKS = [
  { app: 'blog', name: '我的日志', desc: '双栖个人博客：技术折腾与思考随笔，支持直达链接与专注阅读', icon: 'assets/icons/blog.svg' },
  { app: 'timecheck', name: '未来对照 TimeCheck 2026', desc: '12 项 2003 年预言 vs 2026 年现实，时空校准器在线校验', icon: 'assets/icons/timecheck.svg' },
  { app: 'lunar-travel', name: '月球国际旅行社', desc: '月海七日游、环形山蜜月、地球观测站，2026 航季开放预订', icon: 'assets/icons/lunar-travel.svg' },
  { app: 'skycar', name: '飞天汽车 4S 店', desc: '星云 S1 现车到店，配置您的专属飞天汽车，预约空中试飞', icon: 'assets/icons/skycar.svg' },
  { app: 'butler', name: '机器人管家', desc: '2003 款家用机器人管家，本地规则引擎离线待命', icon: 'assets/icons/butler.svg' },
  { app: 'display', name: '显示属性', desc: '切换 Luna 2001 / Chrome 2003 / Aero 2006 三套主题壁纸', icon: 'assets/icons/display.svg' },
];

export const NEIGHBOR_SITES = [
  { name: '千禧年网页设计协会', url: 'http://www.millennium-web-design.org.cn/' },
  { name: 'Y2K 闪图素材库（大量免费 Gif）', url: 'http://www.y2k-gifs-2000.net/' },
  { name: '小霸王学习机爱好者联盟', url: 'http://www.subor-fans.cn/' },
  { name: '2046 未来论坛', url: 'http://bbs.future2046.net/' },
];

// 真实友链：来自 data/profile.js（默认为空，非空时才在友情链接页展示真实友链区块）
export const REAL_FRIENDS = (Array.isArray(profile.friends) ? profile.friends : []).filter((item) => item && /^https?:\/\//i.test(String(item.url || '')));

// 机主的 GitHub 入口：来自 data/profile.js 的 socials
export const OWNER_GITHUB = (Array.isArray(profile.socials) ? profile.socials : [])
  .find((item) => item && /^https?:\/\/github\.com\//i.test(String(item.url || '').trim())) || null;

const ADDRESS = {
  home: 'http://www.future2026.net.cn/index.htm',
  news: 'http://www.future2026.net.cn/news/2026.htm',
  links: 'http://www.future2026.net.cn/links.htm',
};

const TAB_ORDER = ['home', 'news', 'links'];

const TAB_META = {
  home: { label: '首页', icon: '🏠' },
  news: { label: '未来新闻', icon: '📰' },
  links: { label: '友情链接', icon: '🔗' },
};

const MARQUEE_TEXT = '【公告】时空校准器 TimeCheck 2026 已上线，12 项未来预言对照现实 · 【公告】月球国际旅行社 2026 航季船票开放预订 · 【公告】飞天汽车 4S 店 星云 S1 现车到店 · 【公告】本站访客计数器已突破 20 万，感谢各位时空访客支持！';

const MENUS = ['文件(F)', '编辑(E)', '查看(V)', '收藏(A)', '工具(T)', '帮助(H)'];

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCounter(visits) {
  const padded = String(visits).padStart(8, '0');
  return padded.split('').map((digit) => `<span class="fn-digit">${digit}</span>`).join('');
}

export const app = {
  id: 'futurenet',
  title: '未来网 - FutureNet Explorer',
  shortTitle: '未来网',
  subtitle: '信息高速公路入口 · 2003 年的未来新闻',
  icon: 'assets/icons/futurenet.svg',
  desktop: false,
  startMenu: 'left',
  defaultSize: { width: 780, height: 540 },
  minSize: { width: 440, height: 340 },

  mount(container, ctx) {
    const saved = ctx.getState({ visits: 200326, tab: 'home' });
    let visits = Number.isFinite(saved.visits) ? saved.visits : 200326;
    visits += 1; // 每次打开 +1
    let tab = TAB_ORDER.includes(saved.tab) ? saved.tab : 'home';
    ctx.setState({ visits, tab });

    let statusTimer = 0;
    let latestPost = null;
    let disposed = false;

    const root = document.createElement('div');
    root.className = 'app-root fn-app';
    root.innerHTML = `
      <div class="fn-menubar" role="menubar" aria-label="浏览器菜单">
        ${MENUS.map((m) => `<button type="button" class="fn-menu-item" role="menuitem" data-menu="${m}">${m}</button>`).join('')}
      </div>
      <div class="fn-toolbar">
        <button type="button" class="fn-tb-btn" data-action="back" title="后退"><span class="fn-tb-icon" aria-hidden="true">◀</span><span>后退</span></button>
        <button type="button" class="fn-tb-btn" data-action="forward" title="前进"><span class="fn-tb-icon" aria-hidden="true">▶</span><span>前进</span></button>
        <button type="button" class="fn-tb-btn" data-action="refresh" title="刷新"><span class="fn-tb-icon" aria-hidden="true">↻</span><span>刷新</span></button>
        <button type="button" class="fn-tb-btn" data-action="home" title="主页"><span class="fn-tb-icon" aria-hidden="true">⌂</span><span>主页</span></button>
        <div class="fn-address-wrap">
          <label class="fn-address-label" for="fn-address">地址(D)</label>
          <input class="fn-address" id="fn-address" type="text" readonly spellcheck="false" aria-label="网页地址">
          <button type="button" class="fn-go-btn" data-action="go">转到</button>
        </div>
        <div class="fn-globe" title="FutureNet 6.0 · 全球信息高速公路" aria-hidden="true">
          <svg viewBox="0 0 32 32" class="fn-globe-svg">
            <defs>
              <radialGradient id="fnMiniGlobe" cx=".35" cy=".3" r=".85">
                <stop offset="0" stop-color="#d6f6ff"/>
                <stop offset=".4" stop-color="#3fa0ff"/>
                <stop offset="1" stop-color="#0a2f9a"/>
              </radialGradient>
            </defs>
            <circle cx="16" cy="16" r="12.5" fill="url(#fnMiniGlobe)" stroke="#e6f6ff" stroke-width="1.2"/>
            <path d="M9 11 Q13 8 17 11 Q19 14 15 16 Q12 18 11 21 Q7 18 9 11 Z" fill="#8fe8c8" opacity=".85"/>
            <path d="M19 18 Q23 17 24 20 Q23 24 20 25 Q17 23 19 18 Z" fill="#8fe8c8" opacity=".8"/>
            <ellipse cx="16" cy="16" rx="5.5" ry="12.5" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".55"/>
            <ellipse cx="16" cy="16" rx="12.5" ry="4.6" fill="none" stroke="#ffffff" stroke-width="1.2" opacity=".6"/>
          </svg>
        </div>
      </div>
      <div class="fn-page" id="fn-page" tabindex="-1"></div>
      <div class="fn-statusbar">
        <span id="fn-status-text">完成</span>
        <span class="fn-status-right">FutureNet Explorer 6.0 · 量子网络已连接 · 受信任的 2003 站点</span>
      </div>
    `;

    const pageEl = root.querySelector('#fn-page');
    const addressEl = root.querySelector('#fn-address');
    const statusEl = root.querySelector('#fn-status-text');
    const globeEl = root.querySelector('.fn-globe');

    function persist() {
      ctx.setState({ visits, tab });
    }

    function switchTab(nextTab, { sound = true } = {}) {
      if (!TAB_ORDER.includes(nextTab)) return;
      if (sound) ctx.playSound('click');
      tab = nextTab;
      persist();
      renderPage();
    }

    function fakeLoad(message) {
      window.clearTimeout(statusTimer);
      statusEl.textContent = message || '正在打开网页…';
      globeEl.classList.remove('is-spinning');
      void globeEl.offsetWidth;
      globeEl.classList.add('is-spinning');
      statusTimer = window.setTimeout(() => {
        statusEl.textContent = '完成';
      }, 420);
    }

    // ---------- 页面片段 ----------

    function sidebarHtml() {
      return `
        <aside class="fn-side">
          <div class="fn-box">
            <div class="fn-box-title">栏目导航</div>
            <nav class="fn-nav" aria-label="站内栏目">
              ${TAB_ORDER.map((key) => `
                <button type="button" class="fn-nav-btn${tab === key ? ' is-active' : ''}" data-tab="${key}">
                  <span aria-hidden="true">${TAB_META[key].icon}</span>${TAB_META[key].label}
                </button>
              `).join('')}
            </nav>
          </div>
          <div class="fn-box fn-counter-box">
            <div class="fn-box-title">时空访客计数器</div>
            <div class="fn-counter" aria-hidden="true">${renderCounter(visits)}</div>
            <div class="fn-counter-caption">您是第 <b>${String(visits).padStart(8, '0')}</b> 位时空访客</div>
          </div>
          <div class="fn-construction" role="status">🚧 本栏目火热建站中（预计 2025 年完工）</div>
          <div class="fn-box fn-tips">
            <div class="fn-box-title">本站提示</div>
            <ul class="fn-tips-list">
              <li>最佳浏览分辨率：800×600</li>
              <li>推荐使用 FutureNet Explorer 6.0</li>
              <li>最后更新：2003-12-17</li>
              <li>本站已通过「千禧年网页设计大赛」初审</li>
            </ul>
          </div>
        </aside>
      `;
    }

    function headerHtml() {
      return `
        <div class="fn-topstrip">
          <span>欢迎光临未来网！本站已通过 800×600 分辨率测试</span>
          <span class="fn-topstrip-right">简体中文 | 繁体中文 | 未来语（开发中）</span>
        </div>
        <div class="fn-masthead">
          <div class="fn-logo">
            <span class="fn-logo-star" aria-hidden="true">✦</span>
            <span class="fn-logo-cn">未来网</span>
            <span class="fn-logo-en">FutureNet</span>
          </div>
          <div class="fn-slogan">—— 连接 2003 与 2026 的信息高速公路 ——</div>
          <form class="fn-search" autocomplete="off">
            <input class="fn-search-input" type="text" placeholder="站内搜索：飞天汽车 / 月球酒店 / 机器人管家" aria-label="站内搜索">
            <button type="submit" class="fn-search-btn">搜索</button>
          </form>
        </div>
        <div class="fn-marquee" aria-label="滚动公告">
          <span class="fn-marquee-tag">公告</span>
          <div class="fn-marquee-viewport">
            <div class="fn-marquee-track">
              <span class="fn-marquee-copy">${escapeHtml(MARQUEE_TEXT)}</span>
              <span class="fn-marquee-copy" aria-hidden="true">${escapeHtml(MARQUEE_TEXT)}</span>
            </div>
          </div>
        </div>
      `;
    }

    function latestBlogCardHtml() {
      if (!latestPost) return '';
      return `
        <article class="fn-blog-card" aria-label="机主最新日志">
          <div class="fn-blog-card-top">
            <span class="fn-blog-flag">机主最新日志</span>
            <span class="fn-blog-date">${escapeHtml(latestPost.date || '')} · ${escapeHtml(latestPost.category || '')}</span>
          </div>
          <h4 class="fn-blog-card-title">${escapeHtml(latestPost.title || '')}</h4>
          <p class="fn-blog-card-summary">${escapeHtml(latestPost.summary || '')}</p>
          <div class="fn-blog-card-foot">
            <span class="fn-blog-card-meta">${escapeHtml(String(latestPost.readingTime || 1))} 分钟读完 · ${escapeHtml(String(latestPost.wordCount || 0))} 字</span>
            <button type="button" class="fn-blog-open" data-open-blog-slug="${escapeHtml(latestPost.slug || '')}">阅读全文 &gt;&gt;</button>
          </div>
        </article>
      `;
    }

    function homeMainHtml() {
      const [top, ...rest] = NEWS;
      const hot = rest.slice(0, 3);
      return `
        <div class="fn-main">
          <div class="fn-section-head">
            <h3>今日头条</h3>
            <span class="fn-section-date">2003 年 12 月 17 日 · 星期三 · 距 2026 年还有 7679 天</span>
          </div>
          <article class="fn-topnews">
            <h4 class="fn-topnews-title"><span class="fn-tag">${escapeHtml(top.tag)}</span>${escapeHtml(top.title)}</h4>
            <div class="fn-news-meta">${escapeHtml(top.date)} · 未来网编辑部</div>
            <p class="fn-topnews-lead">${escapeHtml(top.lead)}</p>
            <button type="button" class="fn-more-link" data-tab="news">阅读全文并查看全部未来新闻 &gt;&gt;</button>
          </article>
          <div id="fn-blog-card-slot">${latestBlogCardHtml()}</div>
          <div class="fn-box fn-hot">
            <div class="fn-box-title">热点·未来</div>
            <ul class="fn-hot-list">
              ${hot.map((item) => `
                <li>
                  <span class="fn-tag fn-tag--sm">${escapeHtml(item.tag)}</span>
                  <button type="button" class="fn-hot-link" data-tab="news">${escapeHtml(item.title)}</button>
                  <span class="fn-hot-date">${escapeHtml(item.date.slice(5))}</span>
                </li>
              `).join('')}
            </ul>
          </div>
          <div class="fn-home-banner">★ 本站郑重承诺：所有未来新闻均写于 2003 年，当时的人们真诚地相信它们会发生。★</div>
        </div>
      `;
    }

    function newsMainHtml() {
      return `
        <div class="fn-main">
          <div class="fn-section-head">
            <h3>未来新闻</h3>
            <span class="fn-section-date">共 ${NEWS.length} 条 · 2003 年视角</span>
          </div>
          <div class="fn-news-list">
            ${NEWS.map((item) => `
              <article class="fn-news-item">
                <h4 class="fn-news-title"><span class="fn-tag">${escapeHtml(item.tag)}</span>${escapeHtml(item.title)}</h4>
                <div class="fn-news-meta">${escapeHtml(item.date)} · 未来网编辑部</div>
                <p class="fn-news-lead">${escapeHtml(item.lead)}</p>
              </article>
            `).join('')}
          </div>
        </div>
      `;
    }

    function linksMainHtml() {
      return `
        <div class="fn-main">
          <div class="fn-section-head">
            <h3>友情链接</h3>
            <span class="fn-section-date">欢迎交换链接 · 本站图标 88×31</span>
          </div>
          <div class="fn-box">
            <div class="fn-box-title">站内未来程序（点击直接打开）</div>
            <div class="fn-link-grid">
              ${INTERNAL_LINKS.map((item) => `
                <button type="button" class="fn-link-card" data-link-app="${item.app}">
                  <img src="${item.icon}" alt="" draggable="false">
                  <span class="fn-link-card-text">
                    <b>${escapeHtml(item.name)}</b>
                    <span>${escapeHtml(item.desc)}</span>
                  </span>
                </button>
              `).join('')}
            </div>
          </div>
          ${REAL_FRIENDS.length ? `
            <div class="fn-box fn-real-friends">
              <div class="fn-box-title">机主的真实友链 <span class="fn-box-title-note">来自 data/profile.js · 点击直达</span></div>
              <div class="fn-friends-list">
                ${REAL_FRIENDS.map((friend) => `
                  <a class="fn-friend" href="${escapeHtml(friend.url)}" target="_blank" rel="noopener noreferrer">
                    <span class="fn-friend-arrow" aria-hidden="true">↗</span>
                    <span class="fn-friend-main">
                      <b>${escapeHtml(friend.name || '')}</b>
                      <span>${escapeHtml(friend.desc || '')}</span>
                    </span>
                    <span class="fn-friend-url">${escapeHtml(String(friend.url || '').replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span>
                  </a>
                `).join('')}
              </div>
            </div>
          ` : ''}
          ${OWNER_GITHUB ? `
            <div class="fn-box fn-owner-box">
              <div class="fn-box-title">机主的 GitHub</div>
              <div class="fn-friends-list">
                <a class="fn-friend fn-friend--owner" href="${escapeHtml(OWNER_GITHUB.url)}" target="_blank" rel="noopener noreferrer">
                  <span class="fn-friend-arrow" aria-hidden="true">↗</span>
                  <span class="fn-friend-main">
                    <b>${escapeHtml(OWNER_GITHUB.label || 'GitHub')}</b>
                    <span>${escapeHtml(profile.nickname || profile.site?.author || '机主')} 的 GitHub 主页 · 新标签打开</span>
                  </span>
                  <span class="fn-friend-url">${escapeHtml(String(OWNER_GITHUB.url || '').replace(/^https?:\/\//, '').replace(/\/$/, ''))}</span>
                </a>
              </div>
            </div>
          ` : ''}
          <div class="fn-box">
            <div class="fn-box-title">2003 年的邻居站点（点击访问）</div>
            <div class="fn-neighbors">
              ${NEIGHBOR_SITES.map((site) => `
                <button type="button" class="fn-neighbor" data-site-name="${escapeHtml(site.name)}" data-site-url="${escapeHtml(site.url)}">
                  <span class="fn-neighbor-arrow" aria-hidden="true">»</span>
                  <span class="fn-neighbor-name">${escapeHtml(site.name)}</span>
                  <span class="fn-neighbor-url">${escapeHtml(site.url)}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="fn-apply-link">申请友情链接</button>
          </div>
        </div>
      `;
    }

    function renderPage() {
      const mainHtml = tab === 'news' ? newsMainHtml() : tab === 'links' ? linksMainHtml() : homeMainHtml();
      addressEl.value = ADDRESS[tab];
      pageEl.innerHTML = `
        <div class="fn-site">
          ${headerHtml()}
          <div class="fn-columns">
            ${sidebarHtml()}
            ${mainHtml}
          </div>
          <footer class="fn-footer">
            <p>版权所有 © 2003 未来网 · 建议使用 800×600 以上分辨率浏览 · 本站由 5 位编辑和 1 只电子宠物共同维护</p>
            <p class="fn-footer-small">本页所有新闻、计数器与友情链接均为原创虚构内容，仅用于呈现 2003 年对 2026 年的想象。</p>
          </footer>
        </div>
      `;
      pageEl.scrollTop = 0;
    }

    // ---------- 事件 ----------

    root.addEventListener('click', async (event) => {
      const menuItem = event.target.closest('[data-menu]');
      if (menuItem) {
        ctx.playSound('click');
        ctx.showToast(`菜单「${menuItem.dataset.menu}」还在 2003 年的印刷厂里装订，暂时点不开。`);
        return;
      }

      const actionBtn = event.target.closest('[data-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.action;
        const idx = TAB_ORDER.indexOf(tab);
        if (action === 'back') {
          if (idx > 0) {
            switchTab(TAB_ORDER[idx - 1]);
            fakeLoad();
          } else {
            ctx.playSound('error');
            ctx.showToast('已经是最早的网页了，再后退就要回到 2003 年了。');
          }
        } else if (action === 'forward') {
          if (idx < TAB_ORDER.length - 1) {
            switchTab(TAB_ORDER[idx + 1]);
            fakeLoad();
          } else {
            ctx.playSound('error');
            ctx.showToast('前方是 2026 年，尚未开通。');
          }
        } else if (action === 'refresh' || action === 'go') {
          ctx.playSound('click');
          renderPage();
          fakeLoad(action === 'go' ? `正在打开 ${ADDRESS[tab]} …` : '正在刷新页面…');
        } else if (action === 'home') {
          switchTab('home');
          fakeLoad('正在打开主页…');
        }
        return;
      }

      const tabBtn = event.target.closest('[data-tab]');
      if (tabBtn) {
        const next = tabBtn.dataset.tab;
        if (next && next !== tab) {
          switchTab(next);
          fakeLoad();
        }
        return;
      }

      const blogOpen = event.target.closest('[data-open-blog-slug]');
      if (blogOpen) {
        ctx.playSound('click');
        ctx.openApp('blog', { slug: blogOpen.dataset.openBlogSlug });
        return;
      }

      const appLink = event.target.closest('[data-link-app]');
      if (appLink) {
        ctx.playSound('click');
        ctx.openApp(appLink.dataset.linkApp);
        return;
      }

      const siteLink = event.target.closest('[data-site-name]');
      if (siteLink) {
        ctx.playSound('click');
        await ctx.showDialog({
          title: '正在连接 2003 年的邻居站点…',
          type: 'info',
          confirmText: '知道了',
          cancelText: null,
          message: `「${siteLink.dataset.siteName}」\n${siteLink.dataset.siteUrl}\n\n该站点位于 2003 年的另一台服务器上，当前时间线无法访问。\n\n……不过没关系，未来网会一直为您留着这个链接。`,
        });
        return;
      }

      const applyBtn = event.target.closest('.fn-apply-link');
      if (applyBtn) {
        ctx.playSound('click');
        await ctx.showDialog({
          title: '申请友情链接',
          type: 'info',
          confirmText: '好的',
          cancelText: null,
          message: '请将您的站名、网址与 88×31 像素图标发送至未来网编辑部。\n\n通讯地址：2003 年 · 信息高速公路 8 号出口 · 未来网编辑部（收）\n电子邮箱：webmaster@future2026.net.cn（预计 2026 年开通收发）',
        });
      }
    });

    root.addEventListener('submit', (event) => {
      if (!event.target.closest('.fn-search')) return;
      event.preventDefault();
      ctx.playSound('click');
      ctx.showToast('搜索索引正在由 2003 年的爬虫整理中，预计 2025 年完工。');
    });

    renderPage();
    fakeLoad('正在打开主页…');

    container.appendChild(root);
    // 异步读取文章索引：拿到最新一篇日志后填充头条下方的直链卡片（不阻塞首屏）
    fetch('posts/index.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (disposed || !data || !Array.isArray(data.posts) || !data.posts.length) return;
        latestPost = data.posts[0];
        const slot = pageEl.querySelector('#fn-blog-card-slot');
        if (slot) slot.innerHTML = latestBlogCardHtml();
      })
      .catch(() => { /* 离线或索引缺失时静默隐藏卡片 */ });

    container.__fnCleanup = () => {
      disposed = true;
      window.clearTimeout(statusTimer);
    };
  },

  unmount(container) {
    if (typeof container.__fnCleanup === 'function') {
      container.__fnCleanup();
      delete container.__fnCleanup;
    }
  },
};
