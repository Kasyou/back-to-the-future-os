// ============================================================
// BackToTheFuture OS 2026 — data/profile.js
// 机主 / 博主配置：只改这一个文件，即可全站更新
//   · 博客「我的日志」：名片卡、横幅、头像、社交链接（GitHub）
//   · 关于本机「当前机主 · About Me」区块与个人作品站入口
//   · 桌面 .lnk 快捷方式「个人作品站」（portfolioTitle / portfolioUrl）
//   · 千禧随身听 2003（music：网易云歌单 / B 站电台 / QQ 音乐收藏外链）
//   · 时光留言板（giscus：填入后升级为 GitHub Discussions 全网留言）
//   · 未来网：机主的 GitHub 入口（可选 friends 友链默认留空）
//   · tools/sync_posts.py 生成 rss.xml 时读取 site 区块
// 注意：site 区块请保持双引号 key/value 与 JSON 兼容的写法（末尾不要多逗号），
//      这样零依赖的 Python 同步脚本才能直接解析它。
// ============================================================

export const profile = {
  // 站点信息（RSS 标题 / 链接 / 描述 / 作者 / 语言）
  site: {
    "title": "我的日志 · BackToTheFuture OS 2026",
    "url": "https://kasyou.github.io/backtothefuture/",
    "description": "一台 2003 年未来概念机里的个人博客：技术折腾与思考随笔，记录回到过去想象中的未来。",
    "author": "Jamie",
    "language": "zh-CN"
  },

  // 昵称与一句话签名
  nickname: "Jamie",
  signature: "把未来过成过去想象中的样子。",

  // About Me 简介（支持多段，用 \n 分段）
  about: "白天写代码，晚上折腾旧系统美学。相信技术乐观主义，喜欢千禧年的玻璃高光与蓝天草坡，也喜欢用零依赖的原生 Web 技术，把脑子里的怪点子亲手搭出来。\n\n这台「BackToTheFuture OS 2026」就是我的数字自留地：既是一台来自 2003 年的未来概念机，也是我写技术折腾与思考随笔的个人博客。",

  // 头像与博客横幅（使用原创视觉素材：博客头像 blog-avatar.jpg 与未来客厅横幅 blog-banner.jpg）
  avatar: "assets/apps/blog-avatar.jpg",
  banner: "assets/apps/blog-banner.jpg",

  // 社交链接：只保留自己的 GitHub
  socials: [
    { label: "GitHub", url: "https://github.com/Kasyou" },
  ],

  // 个人作品站：桌面 .lnk 快捷方式与「关于本机」共用；换成自己的作品站网址即可
  portfolioTitle: "Jamie · 作品站",
  portfolioUrl: "https://jamie-protfolio.netlify.app/",

  // 千禧随身听 2003：歌单与外链电台配置
  // bilibiliBvid 预留：留空时不显示 B 站切换；填入 BV 号后 Tab 1 会出现网易云 / B 站怀旧电台切换
  music: {
    neteasePlaylistId: "13336104463",
    neteaseTitle: "千禧年代 Frutiger Aero — 被承诺过的未来",
    bilibiliBvid: "",
    qqPlaylistUrl: "https://y.qq.com/n/ryqq_v2/playlist/8616705998",
    qqPlaylistTitle: "千禧年到 09 年巅峰金曲 100 首 (QQ音乐)",
  },

  // 时光留言板：本地留言簿 / GitHub 全网留言（Giscus）二合一
  // 默认 repoId 为空：显示「复古本地草稿板」（留言保存在这台设备的 localStorage，零后端零成本）。
  // 以后部署到 GitHub Pages 想启用全网留言时：
  //   1. 仓库安装 Giscus App（https://github.com/apps/giscus），并确保仓库 Discussions 已开启；
  //   2. 打开 https://giscus.app ，填入仓库名，选择 Discussion 分类（例如 Announcements / General）；
  //   3. 把页面生成的 repo / repoId / category / categoryId 填到下面四项（mapping 可保持 "pathname"）。
  // 填好并重新部署后，留言板会自动加载官方 https://giscus.app/client.js，同时仍保留顶部「复古本地草稿板」切换标签。
  giscus: {
    repo: "",
    repoId: "",
    category: "",
    categoryId: "",
    mapping: "pathname",
  },

  // 友链：默认留空；如以后填写，会显示在未来网「友情链接」的真实友链区块（博客侧栏不展示友链）
  friends: [],
};

export default profile;
