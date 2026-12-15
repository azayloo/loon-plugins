// 爱奇艺净化·七七自写 v20261215
// 目标：去开屏/大屏推荐/信息流广告，底栏只留首页/会员/我的。保播放/登录/搜索。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  let obj = JSON.parse(body);
  const adAlias = (a) => !!a && /(^|_)(ad|ads)(_|$)|ad_mobile|ad_trueview|focus|vip_opr|banner_ad|promotion/.test(a);

  if (url.includes("/bottom_theme")) {
    // 底栏接口下发：只留首页/会员/我的，免费和中间加号清掉（按标题过滤，不依赖 id）
    const keep = ["首页", "会员", "我的"];
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach(walk); return o; }
      if (o && typeof o === "object") {
        for (const k of Object.keys(o)) {
          if (Array.isArray(o[k]) && o[k].length && o[k].some(i => i && (i.title || i.name || i.text))) {
            const filtered = o[k].filter(i => {
              const t = String(i.title || i.name || i.text || "");
              return keep.some(kk => t.includes(kk));
            });
            if (filtered.length >= 2) o[k] = filtered;
          } else walk(o[k]);
        }
      }
      return o;
    };
    walk(obj);
    // 修复排序
    const fix = (o) => { if (o && typeof o === "object") { if (Array.isArray(o)) o.forEach((v,i)=>{ if(v&&typeof v==="object"&&"show_order" in v) v.show_order=i+1; fix(v);}); else Object.values(o).forEach(fix); } };
    fix(obj);
  } else if (url.includes("/home_top_menu")) {
    if (obj?.cards?.[0]?.items) obj.cards[0].items = obj.cards[0].items.filter(i => !["1017","8196"].includes(String(i._id)));
  } else if (url.includes("/mixer")) {
    if (obj?.errorCode === 0) { delete obj.adSlots; delete obj.splashLottieFile; delete obj.splashUiConfig; }
  } else if (url.includes("/common_switch")) {
    if (obj?.content?.resource) ["activities","ai_guide","cast_device_ad","flow_promotion","growth_award","ip_restriction_ad","ppc_feed_insert","speed_ad","vip_tips","vipgrowth_value","vr"].forEach(k=>delete obj.content.resource[k]);
  } else if (url.includes("/getMyMenus")) {
    if (Array.isArray(obj?.data)) obj.data = obj.data.filter(i => !["wd_liebiao_2","wd_liebiao_3","wd_liebiao_4"].includes(i?.statistic?.block));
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
