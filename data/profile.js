// ============================================================
// BackToTheFuture OS 2026 — data/profile.js
// 机主 / 博主配置：只改这一个文件，即可全站更新
//   · 博客「我的日志」：名片卡、横幅、头像、About Me
//   · 关于本机「当前机主 · About Me」区块
//   · 未来网「友情链接」的真实友链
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
    "author": "Kasyou",
    "language": "zh-CN"
  },

  // 昵称与一句话签名
  nickname: "Kasyou",
  signature: "把未来过成过去想象中的样子。",

  // About Me 简介（支持多段，用 \n 分段）
  about: "白天写代码，晚上折腾旧系统美学。相信技术乐观主义，喜欢千禧年的玻璃高光与蓝天草坡，也喜欢用零依赖的原生 Web 技术，把脑子里的怪点子亲手搭出来。\n\n这台「BackToTheFuture OS 2026」就是我的数字自留地：既是一台来自 2003 年的未来概念机，也是我写技术折腾与思考随笔的个人博客。",

  // 头像与博客横幅（默认使用原创胶囊头像与 Aero 2006 壁纸）
  avatar: "assets/icons/avatar-default.svg",
  banner: "assets/wallpapers/aero.jpg",

  // 社媒 / 邮箱链接
  socials: [
    { label: "GitHub", url: "https://github.com/Kasyou" },
    { label: "Email", url: "mailto:54538717+Kasyou@users.noreply.github.com" },
    { label: "Workbench", url: "https://kasyou.github.io/workbench/" },
  ],

  // 真实友链（展示在「未来网 → 友情链接」与博客侧栏，均为真实可访问的网站）
  friends: [
    { name: "Workbench", url: "https://kasyou.github.io/workbench/", desc: "Kasyou 的十件浏览器小工具索引" },
    { name: "阮一峰的网络日志", url: "https://www.ruanyifeng.com/blog/", desc: "科技爱好者周刊与前端技术随笔" },
    { name: "少数派", url: "https://sspai.com/", desc: "高效工作，品质生活" },
    { name: "IndieWeb", url: "https://indieweb.org/", desc: "倡导拥有自己网站的独立网络社区" },
  ],
};

export default profile;
