// YoukuClean_Qiqi.js 自建：底栏删短剧/淘好片 + 特定接口广告字段清除
// 2026-12-19 加码：底栏清理扩大到所有 mtop 响应（acs/un-acs/acs.m.taobao/api.youku），
// 递归找 bottomTabList / type 型 tab 数组 / 短剧淘好片入口，一律只留首页/会员/我的。
// 广告字段清除仍只对特定接口，避免过宽致 App 回退默认广告。
const KEEP_TYPES = ["HOME", "VIP_MEMBER", "NEW_UCENTER"];
const ALL_TYPES = ["HOME", "DONGTAI", "SEARCH", "VIP_MEMBER", "NEW_UCENTER"];
const BAD_TABS = ["短剧", "淘好片"];
const BAD_IDS = ["dongtai", "shortdrama", "short_drama", "duanju", "taohaopian", "tao_hao_pian", "zhaopian"];
const AD_KEY = /(^|_)(ad|ads|advert|advertisement|splash|promotion|promo)(_|$)|adinfo|ad_info|adlist|ad_list|splashad/i;
function isBadTab(o) {
  if (!o || typeof o !== "object") return false;
  const s = [o.name, o.title, o.tabName, o.text, o.label, o.tabTitle].filter(Boolean).join(" ");
  if (BAD_TABS.some((t) => s === t)) return true;
  const id = String(o.type || o.id || o.tabId || o.code || o.key || o.nodeKey || "").toLowerCase();
  return BAD_IDS.some((b) => id === b || id.startsWith(b + "_") || id.startsWith(b + "-"));
}
// 递归底栏清理：任何 bottomTabList 键、任何含已知 type 的 tab 数组、短剧/淘好片入口项
function cleanTabs(v) {
  if (Array.isArray(v)) {
    let arr = v;
    const types = arr.map((x) => x && x.type).filter(Boolean);
    if (types.length >= 2 && types.every((t) => ALL_TYPES.includes(t))) {
      arr = arr.filter((x) => KEEP_TYPES.includes(x && x.type));
      arr.forEach((x, i) => { if (x && typeof x === "object") x.menuIndex = i + 1; });
    } else {
      arr = arr.filter((x) => !isBadTab(x));
    }
    return arr.map(cleanTabs);
  }
  if (v && typeof v === "object") {
    for (const k of Object.keys(v)) {
      if (/bottomTabList|bottomNavigate|tabList|tabBar/i.test(k)) {
        v[k] = cleanTabs(v[k]);
      } else {
        v[k] = cleanTabs(v[k]);
      }
    }
    return v;
  }
  if (typeof v === "string" && (v.startsWith("{") || v.startsWith("[")) && /bottomTab|DONGTAI|NEW_UCENTER|短剧|淘好片/.test(v)) {
    try { return JSON.stringify(cleanTabs(JSON.parse(v))); } catch (e) { return v; }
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
  const obj = JSON.parse($response.body);
  const adIface = /appconfig\.get|columbus\.|soku\.yksearch|youthmode|play\.ups\.appinfo|get_push_interval|xspace/i.test(url);
  const out = adIface ? cleanTabs(cleanAds(obj)) : cleanTabs(obj);
  $done({ body: JSON.stringify(out) });
} catch (e) {
  $done({});
}
