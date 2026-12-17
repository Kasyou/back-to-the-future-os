// ============================================================
// BackToTheFuture OS 2026 — data/holo-contacts.js
// 「全息通讯 2003」三位时空联系人剧本与本地关键词规则（纯数据，零依赖）
// 结构：
//   nodes[nodeId] = { messages: string[], action?: { label, app }, options?: Option[] }
//   Option = { label, userText?, next?, special?: 'latest-post' | 'lunar-glitch', nudge?: boolean }
//   keywordRules = [{ pattern: '正则字符串', reply: string | string[], action?: { label, app } }]
// 应用层负责：剧本推进、special 效果（读取 posts/index.json / 乱码抖动）、窗口抖动、状态持久化
// ============================================================

export const HOLO_CONTACTS = [
  {
    id: 'self-2003',
    name: '2003 年的自己',
    shortName: '2003 年的自己',
    glyph: '我',
    signature: '刚配了新电脑，幻想 2026 年的生活中…',
    statusText: '在线 · 跨时空量子链路',
    theme: 'cyan',
    startNode: 'start',
    nodes: {
      start: {
        messages: [
          '喂喂？是 2026 年的我吗！我刚把新买的电脑装好，128MB 内存，感觉能用到下个世纪。',
          '2026 年过得怎么样？当年幻想的未来实现几个了？现在在写什么博客呀？',
        ],
        options: [
          { label: '过得还行，就是飞行汽车还在堵车', userText: '2026 过得还行，只是飞行汽车还在堵车', next: 'future-ok' },
          { label: '我正在写博客，记录这个时代', userText: '我正在写博客，记录这个时代', next: 'blog-talk' },
          { label: '你猜我变成了什么样的人？', userText: '你猜我变成了什么样的人？', next: 'who-am-i' },
        ],
      },
      'future-ok': {
        messages: [
          '哈哈哈，飞行汽车还没普及？那我 2003 年画在课本边上的反重力车岂不是白画了！',
          '不过只要视频通话、网上购物和会说话的电脑都实现了，未来就算及格。你最近在忙什么？',
        ],
        options: [
          { label: '看看我的最新日志，写得很认真', userText: '想看看我现在写的最新日志', special: 'latest-post', next: 'after-blog' },
          { label: '聊聊 2026 年的遗憾吧', userText: '聊聊 2026 年的遗憾吧', next: 'regrets' },
          { label: '其实我还在折腾旧系统美学', userText: '其实我还在折腾旧系统美学', next: 'nostalgia' },
        ],
      },
      'blog-talk': {
        messages: [
          '写博客！我就知道，2003 年的我连日记都坚持不了三天……',
          '你的博客叫什么名字？最新一篇写了什么？快说快说，我要记在小本本上。',
        ],
        options: [
          { label: '帮我读一下最新日志标题', userText: '帮我读一下我的最新日志标题', special: 'latest-post', next: 'after-blog' },
          { label: '写的是零依赖和原生前端', userText: '写的是零依赖和原生前端', next: 'blog-zero' },
        ],
      },
      'who-am-i': {
        messages: [
          '让我猜猜——你肯定还是那个喜欢盯着屏幕发呆、看到蓝天草坡和玻璃高光就走不动路的人。',
          '而且大概率，你依然在用某种方式写代码，把脑子里奇奇怪怪的点子做成能点的东西。',
        ],
        options: [
          { label: '猜得还挺准，看看我写的日志', userText: '猜得还挺准，看看我写的日志', special: 'latest-post', next: 'after-blog' },
          { label: '你就不想知道 2026 年的音乐长啥样？', userText: '2026 年的音乐长啥样', next: 'music-talk' },
        ],
      },
      'blog-zero': {
        messages: [
          '零依赖、原生前端……听起来像是「不用现成轮子自己造车」，很符合我的风格。',
          '不过 2026 年的浏览器应该不会还把 CSS 当成按钮了吧？',
        ],
        options: [
          { label: '读一下我最新的文章', userText: '读一下我最新的文章', special: 'latest-post', next: 'after-blog' },
          { label: '你那时候都用什么上网？', userText: '你那时候都用什么上网', next: 'nostalgia' },
        ],
      },
      'music-talk': {
        messages: [
          '音乐？2003 年大家都在听 CD，我刚用新电脑刻了一张合辑！',
          '2026 年应该已经能在脑袋里直接听歌了吧？记得偶尔也听听带点水汽和玻璃质感的电子乐。',
        ],
        options: [
          { label: '带我去看看你在写的日志', userText: '带我去看看你在写的日志', special: 'latest-post', next: 'after-blog' },
        ],
      },
      'after-blog': {
        messages: [
          '写下来真好。2003 年的我要是能看到这些文字，一定会觉得未来没白等。',
          '继续写吧，我会在时间线这头帮你盯着。',
        ],
        options: [
          { label: '再聊聊 2026 年的遗憾', userText: '再聊聊 2026 年的遗憾', next: 'regrets' },
          { label: '回到刚才的话题', userText: '回到刚才的话题', next: 'start' },
        ],
      },
      regrets: {
        messages: [
          '遗憾啊……大概就是月球酒店还没开张，飞行背包也只在科幻片里飞。',
          '但换个角度想，你们至少还有互联网、智能手机和随时能查资料的能力，别太贪心啦！',
        ],
        options: [
          { label: '那倒也是，我去看看最新日志', userText: '我去看看最新日志', special: 'latest-post', next: 'after-blog' },
          { label: '聊点开心的：音乐', userText: '聊点开心的音乐', next: 'music-talk' },
        ],
      },
      nostalgia: {
        messages: [
          '旧系统美学！蓝天草坡、半透明玻璃、圆润按钮——我就说我的审美领先 23 年！',
          '记得把你折腾的东西都写进日志，改天我也照着装一台 2003 年概念机。',
        ],
        options: [
          { label: '给我看看你的最新日志', userText: '给我看看你的最新日志', special: 'latest-post', next: 'after-blog' },
        ],
      },
    },
    keywordRules: [
      { pattern: '飞行汽车|飞车', reply: ['飞行汽车还没普及？那我当年画在课本边上的反重力车算白画了……不过想想也合理，毕竟 2026 年连月球酒店都还没开张。'] },
      { pattern: '月球|酒店|广寒', reply: ['月球酒店居然还没开业？我 2003 年就已经攒好零花钱准备去住一晚了！'] },
      { pattern: '2026|未来|现在', reply: ['2026 年听起来像一场很远的梦，没想到对你来说已经是普通的一天了。今天的天气还好吗？'] },
      { pattern: '音乐|歌|随身听|网易云|听歌', reply: ['说到音乐，我昨天刚在电脑上刻录了一张合辑；你那边要是还有「随身听」这种东西，记得放一首轻快的。'] },
      { pattern: '扫地|机器人|管家', reply: ['全能机器人管家还没有普及吗？那你们那边扫地机器人总该会自己撞墙了吧！'] },
      { pattern: '扫雷|游戏|排雷', reply: ['扫雷！我新电脑里也装了，不过我老是第一下就踩雷……你们 2026 年的扫雷应该更高级了吧？'] },
      { pattern: '你好|嗨|hi|hello', reply: ['你好呀，另一个时空的我！信号很清楚，你那边应该没有拨号上网的滴嘟声了吧？'] },
      { pattern: '谢谢|感谢', reply: ['跟我还客气什么，未来的我！记得替我多看几眼 2026 年的蓝天。'] },
    ],
    postPrefix: '我刚刚顺着时间线翻了下你的博客',
    postSuffix: '——写得很认真嘛，未来的我果然没有荒废文笔！',
    postFallback: '未来的网络好像有点延迟，我这边没翻到你的博客索引……不过我知道你一直在认真写日志。',
    fallbackReplies: [
      '这个我 2003 年的脑袋有点转不过来……不过你说什么我都爱听，再多讲一点 2026 年的事！',
      '听起来好厉害！等我攒钱再升级一次内存，也许就能理解你说的东西了。',
      '你们那边的世界一定比我想象的还要奇怪——记得把有趣的事都写进日志里。',
    ],
    nudgeReply: '别抖啦别抖啦！我刚喝了一口汽水，全息投影都被你抖出残影了！',
  },
  {
    id: 'lunar-clerk',
    name: '月球广寒宫酒店 · 前台小林',
    shortName: '月球广寒宫酒店 · 前台小林',
    glyph: '月',
    signature: '2026 宁静海穹顶套房火热预订中',
    statusText: '在线 · 月球静海基地',
    theme: 'teal',
    startNode: 'start',
    nodes: {
      start: {
        messages: [
          '您好！这里是月球广寒宫酒店前台小林，您 2026 年预订的「登月蜜月舱位」需要确认一下哦～',
          '请问是确认出行，还是需要调整行程呢？',
        ],
        options: [
          { label: '确认预订！帮我留一套宁静海穹顶套房', userText: '确认预订，帮我留一套宁静海穹顶套房', next: 'confirmed' },
          { label: '2026 年月球还没有酒店吧？', userText: '2026 年月球还没有酒店', special: 'lunar-glitch', next: 'coupon' },
          { label: '先介绍一下你们酒店吧', userText: '先介绍一下你们酒店', next: 'intro' },
        ],
      },
      intro: {
        messages: [
          '咱们酒店位于宁静海，主打全息星空天窗、低重力泡泡浴和 24 小时月尘叫醒服务！',
          '最近还有 2003 年网友五星好评：「睡在月球上，连梦都轻了三斤。」',
        ],
        options: [
          { label: '听起来不错，确认预订', userText: '听起来不错，确认预订', next: 'confirmed' },
          { label: '可 2026 年月球还没有酒店呀', userText: '2026 年月球还没有酒店', special: 'lunar-glitch', next: 'coupon' },
        ],
      },
      confirmed: {
        messages: [
          '收到！已为您锁定「宁静海穹顶蜜月舱」，窗外正对地球升起的景观位～',
          '登月舱干燥剂和低重力拖鞋都给您备好啦。出发前记得到旅行社核对一下登月船票哦！',
        ],
        action: { label: '打开月球国际旅行社核对船票', app: 'lunar-travel' },
        options: [
          { label: '等等，2026 年月球真的有酒店吗？', userText: '2026 年月球还没有酒店吧', special: 'lunar-glitch', next: 'coupon' },
          { label: '好的，谢谢小林！', userText: '好的谢谢小林', next: 'thanks' },
        ],
      },
      coupon: {
        messages: [],
        options: [
          { label: '好吧，那我就等酒店开业', userText: '好吧那我就等酒店开业', next: 'thanks' },
        ],
      },
      thanks: {
        messages: [
          '不客气～期待在宁静海为您拉开穹顶窗帘！',
          '（小声）如果到时候还没开业，您就拿那张延期致歉电子券来找我。',
        ],
        options: [],
      },
    },
    glitchMessages: [
      '▒▒ 滋啦——信号乱码 ▒▒ 2026 月球度假区数据包校验失败 ▒▒ 重新检索广寒宫酒店开业记录……',
      '……咳咳。前台小林什么都没听见，刚才只是月尘干扰了全息链路。',
    ],
    couponMessage: '【延期致歉电子券】尊敬的地球旅客：若 2026 年月球酒店尚未开业，凭此券可在「月球国际旅行社」兑换一次云登月体验，有效期至月球酒店正式营业。',
    couponAction: { label: '打开月球国际旅行社', app: 'lunar-travel' },
    keywordRules: [
      { pattern: '月球|酒店|广寒|宁静海|蜜月', reply: ['这里是月球广寒宫酒店前台小林～宁静海穹顶套房正在火热预订中，请问需要帮您确认 2026 年的蜜月舱位吗？'], action: { label: '打开月球国际旅行社', app: 'lunar-travel' } },
      { pattern: '飞行汽车|飞车', reply: ['飞行汽车？您要是坐飞天车来月球，记得提前预约停机坪哦，我们酒店门口的月尘停车位可紧张啦！'] },
      { pattern: '2026|未来|现在', reply: ['2026 年可是月球旅游的黄金年代呢！……至少我们酒店的预订宣传册上是这么写的。'] },
      { pattern: '音乐|歌|随身听|网易云', reply: ['酒店大堂 24 小时播放宁静海环境音乐，偶尔还会混进一点点地球的复古电子乐哦～'] },
      { pattern: '扫雷|游戏|排雷', reply: ['排雷？我们酒店不提供这个项目啦，月尘里可没有反物质地雷，您放心入住！'] },
      { pattern: '你好|您好|嗨|hi|hello', reply: ['您好！月球广寒宫酒店前台小林竭诚为您服务，请问有什么可以帮您？'] },
      { pattern: '谢谢|感谢', reply: ['不客气～期待在宁静海与您相见！'] },
    ],
    postPrefix: '您好，月球前台这边收到您的博客信号了',
    postSuffix: '——欢迎把旅途见闻投递到广寒宫留言簿哦！',
    postFallback: '月球到地球的博客信号好像掉线了……等您登月的时候再当面讲给我听吧！',
    fallbackReplies: [
      '收到您的留言～小林先帮您记在前台备忘录上，等月球酒店开业就第一时间通知您！',
      '这位旅客问得真细致，我差点以为您已经住进我们宁静海穹顶套房了呢。',
      '全息链路偶尔会有月尘干扰，但小林的服务热情永远在线～',
    ],
    nudgeReply: '哎呀，您这一抖，我桌上的月尘都飘起来啦！',
  },
  {
    id: 'skycar-coach',
    name: '星际驾校 · 王教练',
    shortName: '星际驾校 · 王教练',
    glyph: '驾',
    signature: '科目二反重力侧方停车包过',
    statusText: '在线 · 空中训练场',
    theme: 'gold',
    startNode: 'start',
    nodes: {
      start: {
        messages: [
          '喂？学员！我是星际驾校王教练！你的飞天车科目二课时还差 6 个学时，什么时候来练车？',
          '别怪我没提醒你，反重力侧方停车再不来，就要约到下个世纪了！',
        ],
        options: [
          { label: '教练好，我这就去约飞天汽车试驾', userText: '教练好，我这就去约飞天汽车试驾', next: 'book', nudge: true },
          { label: '科目二能不能包过啊？', userText: '科目二能不能包过啊', next: 'pass', nudge: true },
          { label: '最近在忙，改天再练…', userText: '最近在忙，改天再练', next: 'push', nudge: true },
        ],
      },
      book: {
        messages: [
          '这还差不多！先看车、选配置，反重力引擎和自动导航都给我勾上！',
          '点下面的按钮直接去「飞天汽车 4S 店」，报我王教练的名字——不打折，但停机坪给你留最宽的那个。',
        ],
        action: { label: '打开飞天汽车 4S 店', app: 'skycar' },
        options: [
          { label: '好的教练，我这就去！', userText: '好的教练，我这就去', next: 'farewell' },
        ],
      },
      pass: {
        messages: [
          '包过？当然包过！你只要记住口诀：先开反重力，再收起落架，看后视镜，打方向盘，别怼上空中高架！',
          '理论学完还得实车摸摸，不然 2026 年的飞天车你连车门都找不到。',
        ],
        action: { label: '去飞天汽车 4S 店看看', app: 'skycar' },
        options: [
          { label: '教练，飞行汽车在 2026 年普及了吗？', userText: '飞行汽车在 2026 年普及了吗', next: 'reality' },
        ],
      },
      reality: {
        messages: [
          '普及？现在能飞的都是试飞和概念车！空中高架还堵着呢，所以才更需要我王教练！',
          '不过说真的，想体验 2026 款飞天车，去 4S 店试驾一下又不要钱。',
        ],
        action: { label: '打开飞天汽车 4S 店', app: 'skycar' },
        options: [],
      },
      push: {
        messages: [
          '忙？再忙能比我还忙吗！我一边带学员绕地球飞，一边还要回你消息！',
          '行吧，给你发个窗口抖动提提神——下次记得来练车啊！',
        ],
        action: { label: '预约飞天汽车试驾', app: 'skycar' },
        options: [
          { label: '好好好，我这就去 4S 店', userText: '好好好，我这就去 4S 店', next: 'book', nudge: true },
        ],
      },
      farewell: {
        messages: ['这才像话！油门轻踩，起飞稳一点，别把驾校的锥桶撞飞了！'],
        options: [],
      },
    },
    keywordRules: [
      { pattern: '飞行汽车|飞车|试驾|飞天汽车|科目二|侧方停车', reply: ['问得好！飞天车讲究的就是反重力起降和人车合一！先来 4S 店挑一台顺眼的，教练亲自带你绕空中高架两圈！'], action: { label: '打开飞天汽车 4S 店', app: 'skycar' } },
      { pattern: '月球|酒店|广寒', reply: ['月球酒店？等我带完这批学员，就开着飞天车去月球给你捧场！不过现在嘛，先把科目二过了再说。'] },
      { pattern: '2026|未来|现在', reply: ['2026 年？路还是那条路，天还是那片天，就是飞天车终于能试驾了——所以还不快来练车！'] },
      { pattern: '音乐|歌|随身听|网易云', reply: ['练车的时候别老听歌！注意力集中！……不过你要是有千禧年的车载合辑，倒是可以带来给教练听听。'] },
      { pattern: '扫雷|游戏|排雷', reply: ['排雷和开车一个道理：看不清的地方先插旗，别一股脑往前冲！这可是教练我的独门绝技。'] },
      { pattern: '你好|教练好|嗨|hi|hello', reply: ['少套近乎！课时还差 6 个学时呢，什么时候来驾校报到？'] },
      { pattern: '谢谢|感谢', reply: ['谢就免了，下次练车别把反重力档杆掰断就行！'] },
    ],
    postPrefix: '哟，还写博客呢？教练我训练间隙也瞄了一眼',
    postSuffix: '——文笔不错，但别忘了练车！',
    postFallback: '空中信号不好，教练这边没刷出你的最新文章——先来驾校练两圈，回头再慢慢给我看！',
    fallbackReplies: [
      '学员，你这问题有点超纲啊！教练我只会教飞天车，要不先报个科目二再聊？',
      '嗯……教练记下了！不过说一千道一万，什么时候来练车？',
      '你这思路挺野，跟反重力侧方停车一样野。下次来驾校，教练手把手教你！',
    ],
    nudgeReply: '抖什么抖！方向盘都握不稳了是吧？下次来驾校给我多练两圈！',
  },
];

export default HOLO_CONTACTS;
