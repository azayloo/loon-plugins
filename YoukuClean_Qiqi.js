// YoukuClean_Qiqi.js 自建：底栏删短剧/淘好片 + 个人中心清推广 + 特定接口广告字段清除
// 2026-12-19 二次加码：个人中心 uc.query 按标题删推广只留登录/历史/下载/收藏/设置；
// 底栏判定放宽（标题包含/type大小写/nodeKey），脚本命中打日志便于 Loon 记录核对。
const KEEP_TYPES = ["HOME", "VIP_MEMBER", "NEW_UCENTER"];
const ALL_TYPES = ["HOME", "DONGTAI", "SEARCH", "VIP_MEMBER", "NEW_UCENTER"];
const BAD_TABS = ["短剧", "淘好片"];
const BAD_IDS = ["dongtai", "shortdrama", "short_drama", "duanju", "taohaopian", "tao_hao_pian", "zhaopian"];
const PROMO_WORDS = ["会员权益", "兴趣活动", "福利中心", "5折秒杀", "秒杀", "文娱公益", "优酷购", "联合会员", "即点即玩", "卡友专享", "福利社", "优酷小卡", "免流量", "专属推荐", "进站必看", "新用户专享", "新用户特惠", "立即开通", "天骄之争", "游戏横幅", "资产·服务", "资产服务", "我的订单", "我的卡券", "TV助手"];
const KEEP_WORDS = ["登录", "历史记录", "我的下载", "下载", "我的收藏", "收藏", "在追预约", "我的常看", "设置", "酷金币"];
const AD_KEY = /(^|_)(ad|ads|advert|advertisement|splash|promotion|promo)(_|$)|adinfo|ad_info|adlist|ad_list|splashad/i;
function textOf(o) {
  if (!o || typeof o !== "object") return "";
  return [o.name, o.title, o.tabName, o.text, o.label, o.tabTitle, o.mainTitle, o.subTitle, o.desc, o.description].filter(Boolean).join(" ");
}
function isBadTab(o) {
  if (!o || typeof o !== "object") return false;
  const s = textOf(o);
  if (BAD_TABS.some((t) => s.includes(t))) return true;
  const id = String(o.type || o.id || o.tabId || o.code || o.key || o.nodeKey || "").toLowerCase();
  return BAD_IDS.some((b) => id === b || id.startsWith(b + "_") || id.startsWith(b + "-") || id.includes(b));
}
function cleanTabs(v) {
  if (Array.isArray(v)) {
    let arr = v;
    const types = arr.map((x) => x && typeof x.type === "string" ? x.type.toUpperCase() : null).filter(Boolean);
    if (types.length >= 2 && types.every((t) => ALL_TYPES.includes(t))) {
      arr = arr.filter((x) => KEEP_TYPES.includes(String(x && x.type).toUpperCase()));
      arr.forEach((x, i) => { if (x && typeof x === "object") x.menuIndex = i + 1; });
    } else {
      arr = arr.filter((x) => !isBadTab(x));
    }
    return arr.map(cleanTabs);
  }
  if (v && typeof v === "object") {
    for (const k of Object.keys(v)) v[k] = cleanTabs(v[k]);
    return v;
  }
  if (typeof v === "string" && (v.startsWith("{") || v.startsWith("[")) && /bottomTab|DONGTAI|NEW_UCENTER|短剧|淘好片/i.test(v)) {
    try { return JSON.stringify(cleanTabs(JSON.parse(v))); } catch (e) { return v; }
  }
  return v;
}
// 个人中心：删推广入口/板块，保登录/历史/下载/收藏/设置。
// 板块对象若标题命中推广但内部含保留项，只递归不清整块，避免误删设置。
function hasKeepDeep(v, depth) {
  if (depth > 6 || v == null) return false;
  if (typeof v === "string") return KEEP_WORDS.some((w) => v.includes(w));
  if (Array.isArray(v)) return v.some((x) => hasKeepDeep(x, depth + 1));
  if (typeof v === "object") return Object.values(v).some((x) => hasKeepDeep(x, depth + 1));
  return false;
}
function isPromoItem(o) {
  if (!o || typeof o !== "object") return false;
  const s = textOf(o);
  if (!s) return false;
  if (KEEP_WORDS.some((w) => s.includes(w)) && !PROMO_WORDS.some((w) => s.includes(w))) return false;
  if (!PROMO_WORDS.some((w) => s.includes(w))) return false;
  // 含保留子项的板块不整删，交给递归
  const childArrays = Object.values(o).filter(Array.isArray);
  if (childArrays.length && hasKeepDeep(childArrays, 0)) return false;
  return true;
}
function cleanPersonal(v) {
  if (Array.isArray(v)) return v.filter((x) => !isPromoItem(x) && !isBadTab(x)).map(cleanPersonal);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) {
      if (AD_KEY.test(k)) continue;
      out[k] = cleanPersonal(v[k]);
    }
    return out;
  }
  if (typeof v === "string" && (v.startsWith("{") || v.startsWith("[")) && PROMO_WORDS.some((w) => v.includes(w))) {
    try { return JSON.stringify(cleanPersonal(JSON.parse(v))); } catch (e) { return v; }
  }
  return v;
}
function cleanAds(v) {
  if (Array.isArray(v)) return v.filter((x) => !isBadTab(x)).map(cleanAds);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) {
      if (AD_KEY.test(k)) continue;
      out[k] = cleanAds(v[k]);
    }
    return out;
  }
  if (typeof v === "string" && (v.startsWith("{") || v.startsWith("["))) {
    try { return JSON.stringify(cleanAds(JSON.parse(v))); } catch (e) { return v; }
  }
  return v;
}
try {
  const url = ($request && $request.url) || "";
  const path = url.split("?")[0];
  console.log("[YoukuClean] hit " + path);
  const obj = JSON.parse($response.body);
  const isUc = /columbus\.uc\.query|uc\.query|usercenter|personal/i.test(url);
  const adIface = /appconfig\.get|columbus\.|soku\.yksearch|youthmode|play\.ups\.appinfo|get_push_interval|xspace/i.test(url);
  let out = cleanTabs(obj);
  if (isUc) out = cleanPersonal(out);
  else if (adIface) out = cleanAds(out);
  $done({ body: JSON.stringify(out) });
} catch (e) {
  console.log("[YoukuClean] skip " + e);
  $done({});
}
