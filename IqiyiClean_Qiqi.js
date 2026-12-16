// 爱奇艺净化·七七自写 v20261216 iqclean-v20261216-bottomtitle
// 目标：去开屏/大屏推荐/信息流广告，底栏只留首页/会员/我的。保播放/登录/搜索。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  let obj = JSON.parse(body);
  const adAlias = (a) => !!a && /(^|_)(ad|ads)(_|$)|ad_mobile|ad_trueview|focus|vip_opr|banner_ad|promotion/.test(a);

  if (url.includes("/bottom_theme")) {
    // 底栏只留首页/会员/我的。条目靠 _id 区分：29首页 31会员中心 34我的 35发现 184随刻视频（旧版按标题过滤会漏）
    const keepIds = ["29", "31", "34"];
    const keepTitles = ["首页", "会员", "我的"];
    const dropTitles = ["随刻", "发现", "免费"];
    const titleOf = (i) => String(i?.title || i?.name || i?.text || i?.tab_name || i?.tabName || "");
    const keepItem = (i) => {
      const t = titleOf(i);
      // 标题优先：15.8 若 _id 变更，只认 _id 会整表放弃过滤（表现为没变化）
      if (t) return keepTitles.some(k => t.includes(k)) && !dropTitles.some(d => t.includes(d));
      return i && i._id != null && keepIds.includes(String(i._id));
    };
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o && typeof o === "object") {
        for (const k of Object.keys(o)) {
          const v = o[k];
          if (Array.isArray(v) && v.length >= 3 && v.some(i => i && (keepIds.includes(String(i._id)) || dropTitles.some(d => titleOf(i).includes(d)) || keepTitles.some(k => titleOf(i).includes(k))))) {
            const filtered = v.filter(keepItem);
            if (filtered.length >= 2) { o[k] = filtered; filtered.forEach((it, idx) => { if (it && typeof it === "object" && "show_order" in it) it.show_order = idx + 1; }); continue; }
          }
          walk(v);
        }
      }
    };
    walk(obj);
  } else if (url.includes("/home_top_menu")) {
    if (obj?.cards?.[0]?.items) obj.cards[0].items = obj.cards[0].items.filter(i => !["1017","8196","4525518866820370"].includes(String(i._id)));
  } else if (url.includes("/mixer")) {
    if (obj?.errorCode === 0) { delete obj.adSlots; delete obj.splashLottieFile; delete obj.splashUiConfig; }
  } else if (url.includes("/common_switch")) {
    if (obj?.content?.resource) ["activities","ai_guide","cast_device_ad","flow_promotion","growth_award","ip_restriction_ad","ppc_feed_insert","second_floor_guide","speed_ad","vip_tips","vipgrowth_value","vr"].forEach(k=>delete obj.content.resource[k]);
  } else if (url.includes("/getMyMenus")) {
    // 我的页：清运营模块/入口，保下载/历史/收藏/预约/订单/设置/客服等
    const opRe = /金币|任务中心|福利中心|商城|游戏中心|抽奖|问卷|借钱|贷款|保险|活动中心|奇秀|会员购|签到|积分兑换|赚钱|直播中心|藏品|免流量|创作中心|桃豆|一起聊|观影报告|钱包/;
    const keepRe = /设置|客服|帮助|下载|历史|收藏|预约|订单|账号|设备|离线|观看|反馈|青少年/;
    const tOf = (i) => String(i?.title || i?.name || i?.text || i?.menuName || i?.label || "");
    const isOp = (i) => { const t = tOf(i); return !!t && opRe.test(t) && !keepRe.test(t); };
    if (Array.isArray(obj?.data)) {
      obj.data = obj.data.filter(i => !["wd_liebiao_2","wd_liebiao_3","wd_liebiao_4"].includes(i?.statistic?.block) && !isOp(i));
      for (const item of obj.data) {
        if (Array.isArray(item?.menuList)) item.menuList = item.menuList.filter(i => i?.menuType !== 121 && !isOp(i));
        if (Array.isArray(item?.list)) item.list = item.list.filter(i => !isOp(i));
      }
      obj.data = obj.data.filter(i => !(Array.isArray(i?.menuList) && i.menuList.length === 0 && isOp(i)));
    }
  } else if (url.includes("search.video.iqiyi.com")) {
    if (obj?.data) obj.data = [{query:"搜索内容"}];
  } else if (url.includes("/views_comment")) {
    if (Array.isArray(obj?.cards)) obj.cards = obj.cards.filter(i => i.hasOwnProperty("alias_name") && !/comment_resource/.test(i.alias_name));
  } else if (url.includes("/views_plt")) {
    if (obj?.kv_pair) ["activity_tab","cloud_cinema","vip_fixed_card"].forEach(k=>delete obj.kv_pair[k]);
    if (Array.isArray(obj?.cards)) obj.cards = obj.cards.filter(i => !adAlias(i.alias_name) && !/vip_promotion|play_ad|water_fall_like|funny_short|play_around|play_vertical/.test(i.alias_name||""));
  } else if (url.includes("/views_home") || url.includes("/waterfall") || url.includes("/views_category")) {
    // 首页大屏推荐(focus) + 信息流广告
    if (obj?.base?.statistics?.ad_str) delete obj.base.statistics.ad_str;
    if (Array.isArray(obj?.cards)) {
      obj.cards = obj.cards.filter(c => !adAlias(c.alias_name));
      for (const c of obj.cards) {
        if (Array.isArray(c.blocks)) c.blocks = c.blocks.filter(b => !["block_321","block_415","block_416"].includes(b.block_name) && b?.buttons?.[0]?.id !== "ad" && !adAlias(b.alias_name));
        if (Array.isArray(c.items)) c.items = c.items.filter(i => !adAlias(i.alias_name) && i?.buttons?.[0]?.id !== "ad");
      }
    }
  }
  $done({body: JSON.stringify(obj)});
} catch (e) { $done({}); }
