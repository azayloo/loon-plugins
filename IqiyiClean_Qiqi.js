// 爱奇艺净化·七七自写 v20270102 iqclean-v20270102-points-banner
// 目标：去开屏/大屏推荐/信息流广告，底栏只留首页/会员/我的。保播放/登录/搜索。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  let obj = JSON.parse(body);
  const adAlias = (a) => !!a && /(^|_)(ad|ads|advertise|advertising|advertisement|commercial|ppc|sponsor|sponsored|marketing)(_|$)|ad_mobile|ad_trueview|focus|vip_opr|banner_ad|promotion/.test(String(a).toLowerCase());
  const nonEmpty = (v) => v != null && v !== "" && v !== false && v !== 0 && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Object.keys(v).length);
  const isAdItem = (i) => {
    if (!i || typeof i !== "object" || Array.isArray(i)) return false;
    if (adAlias(i.alias_name || i.alias)) return true;
    if (["block_321", "block_415", "block_416"].includes(i.block_name)) return true;
    if (Array.isArray(i.buttons) && i.buttons.some(b => b?.id === "ad")) return true;
    if (i.is_ad === true || i.is_ad === 1 || i.is_ad === "1" || i.isAd === true) return true;
    if (typeof i.ad_label === "string" && i.ad_label.includes("广告")) return true;
    if (["ad_info", "advertiser", "advertisement", "ad_data", "ad_content"].some(k => nonEmpty(i[k]))) return true;
    const t = String(i.card_type || i.item_type || i.type || "").toLowerCase();
    if (/(^|_)(ad|ads|advertise|commercial|ppc|sponsor)(_|$)/.test(t)) return true;
    // 分类页运营横幅：积分兑好物/吃喝玩乐券包（电视剧/电影/综艺/动漫频道共用下发）
    const s = JSON.stringify(i);
    if (s.length < 4000 && /积分兑好物|吃喝玩乐券包|券包随心领/.test(s)) return true;
    return false;
  };
  const deepClean = (o, depth) => {
    if (depth > 15 || !o || typeof o !== "object") return o;
    if (Array.isArray(o)) return o.filter(i => !isAdItem(i)).map(i => deepClean(i, depth + 1));
    for (const k of Object.keys(o)) {
      if (k === "ad_str") { delete o[k]; continue; }
      o[k] = deepClean(o[k], depth + 1);
    }
    return o;
  };


  const cleanBottom = (root) => {
    const keepIds=["29","31","34"], dropIds=["35","184"];
    const keepT=["首页","会员中心","会员","我的"], dropT=["随刻视频","随刻","发现","免费"];
    const titleOf=i=>String(i?.title||i?.name||i?.text||i?.tab_name||i?.tabName||i?.label||"").trim();
    const idOf=i=>{const m=String(i?._id??i?.id??i?.tab_id??"").match(/\d+/);return m?m[0]:"";};
    const schemeOf=i=>JSON.stringify(i||{}).toLowerCase();
    const isTab=i=>i&&typeof i==="object"&&!Array.isArray(i)&&(keepIds.includes(idOf(i))||dropIds.includes(idOf(i))||[...keepT,...dropT].includes(titleOf(i)));
    const keep=i=>{const id=idOf(i); if(dropIds.includes(id))return false; if(keepIds.includes(id))return true; const t=titleOf(i); if(dropT.includes(t))return false; if(keepT.includes(t))return true; const x=schemeOf(i); if(/suike|faxian|discover_tab/.test(x))return false; return true;};
    const walk=(o,depth)=>{
      if(depth>12||!o||typeof o!=="object")return;
      if(Array.isArray(o)){o.forEach(v=>walk(v,depth+1));return;}
      const keys=Object.keys(o);
      // 字典形底栏: {"29":{...},"35":{...},"184":{...}}
      if(keys.some(k=>keepIds.includes(k))&&keys.some(k=>dropIds.includes(k))){
        dropIds.forEach(k=>delete o[k]);
      }
      for(const k of Object.keys(o)){
        let v=o[k];
        if(typeof v==="string"&&v.length>10&&(v.includes("随刻")||v.includes("bottom")||v.includes("184"))){
          const t=v.trim();
          if(t.startsWith("{")||t.startsWith("[")){
            try{const j=JSON.parse(t); walk(j,depth+1); o[k]=JSON.stringify(j); continue;}catch(e){}
          }
        }
        if(Array.isArray(v)&&v.length>=3&&v.length<=10&&v.filter(isTab).length>=3){
          const f=v.filter(keep);
          if(f.length>=2&&f.length<v.length){
            o[k]=f;
            f.forEach((it,idx)=>{if(it&&typeof it==="object"){["show_order","sort","order","index"].forEach(fk=>{if(fk in it)it[fk]=idx+1;});}});
            f.forEach(it=>walk(it,depth+1));
            continue;
          }
        }
        walk(v,depth+1);
      }
    };
    walk(root,0);
  };
  if (url.includes("/bottom_theme") || url.includes("/common_switch") || url.includes("/init_proxy") || url.includes("/bundle/") || url.includes("/carrier/")) {
    cleanBottom(obj);
    if (url.includes("/common_switch") && obj?.content?.resource) ["activities","ai_guide","cast_device_ad","flow_promotion","growth_award","ip_restriction_ad","ppc_feed_insert","second_floor_guide","speed_ad","vip_tips","vipgrowth_value","vr"].forEach(k=>delete obj.content.resource[k]);
    // 底栏只留首页/会员/我的。条目靠 _id 区分：29首页 31会员中心 34我的 35发现 184随刻视频（旧版按标题过滤会漏）
    const keepIds = ["29", "31", "34"];
    const dropIds = ["35", "184"];
    const keepTitles = ["首页", "会员", "我的"];
    const dropTitles = ["随刻", "发现", "免费"];
    const titleOf = (i) => String(i?.title || i?.name || i?.text || i?.tab_name || i?.tabName || "");
    const keepItem = (i) => {
      if (!i || typeof i !== "object") return false;
      const id = i._id != null ? String(i._id) : "";
      if (dropIds.includes(id)) return false;
      if (keepIds.includes(id)) return true;
      // 标题可能不在 title 字段：整项 JSON 串里找随刻/发现/首页/会员/我的
      const s = titleOf(i) || JSON.stringify(i);
      if (dropTitles.some(d => s.includes(d))) return false;
      return keepTitles.some(k => s.includes(k));
    };
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o && typeof o === "object") {
        for (const k of Object.keys(o)) {
          const v = o[k];
          if (Array.isArray(v) && v.length >= 3 && v.some(i => i && typeof i === "object" && (keepIds.includes(String(i._id)) || dropIds.includes(String(i._id)) || dropTitles.some(d => JSON.stringify(i).includes(d))))) {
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
  } else if (url.includes("/views_search") || url.includes("/views_home") || url.includes("/waterfall") || url.includes("/views_category")) {
    // 首页/分类/搜索信息流广告递归深清：任意层级 alias/广告字段/广告按钮命中即删，保正文/分页/搜索历史
    obj = deepClean(obj, 0);
  }
  $done({body: JSON.stringify(obj)});
} catch (e) { $done({}); }
