// YoukuClean_Qiqi.js 自建：底栏删短剧/淘好片 + 特定接口广告字段清除
// 2026-12-19：脚本只命中 appconfig/信息流/搜索/开屏/弹窗特定 mtop 接口（lpx 正则收窄），
// 不再对 acs 全域响应递归删字段，避免误伤响应致 App 回退默认广告。
// 底栏 bottomTabList 项只有 type：HOME首页/DONGTAI短剧/SEARCH淘好片/VIP_MEMBER会员/NEW_UCENTER我的
const KEEP_TYPES = ["HOME", "VIP_MEMBER", "NEW_UCENTER"];
const BAD_TABS = ["短剧", "淘好片"];
const BAD_IDS = ["dongtai", "shortdrama", "short_drama", "duanju", "taohaopian", "tao_hao_pian"];
const AD_KEY = /(^|_)(ad|ads|advert|advertisement|splash|promotion|promo)(_|$)|adinfo|ad_info|adlist|ad_list|splashad/i;
function isBadTab(o) {
  if (!o || typeof o !== "object") return false;
  const s = [o.name, o.title, o.tabName, o.text, o.label, o.tabTitle].filter(Boolean).join(" ");
  if (BAD_TABS.some((t) => s.includes(t))) return true;
  const id = String(o.type || o.id || o.tabId || o.code || o.key || "").toLowerCase();
  return BAD_IDS.includes(id);
}
function cleanBottom(obj) {
  try {
    const bottom = obj && obj.data && obj.data.model && obj.data.model.configInfo && obj.data.model.configInfo.bottomNavigate;
    const list = bottom && bottom.data && bottom.data.bottomTabList;
    if (Array.isArray(list) && list.length) {
      bottom.data.bottomTabList = list.filter((i) => KEEP_TYPES.includes(i && i.type));
      bottom.data.bottomTabList.forEach((i, idx) => { i.menuIndex = idx + 1; });
    }
  } catch (e) {}
  return obj;
}
function clean(v) {
  if (Array.isArray(v)) return v.filter((x) => !isBadTab(x)).map(clean);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) {
      if (AD_KEY.test(k)) continue;
      out[k] = clean(v[k]);
    }
    return out;
  }
  if (typeof v === "string" && (v.startsWith("{") || v.startsWith("["))) {
    try { return JSON.stringify(clean(JSON.parse(v))); } catch (e) { return v; }
  }
  return v;
}
try {
  const url = ($request && $request.url) || "";
  const obj = JSON.parse($response.body);
  if (/appconfig\.get/i.test(url)) {
    $done({ body: JSON.stringify(cleanBottom(obj)) });
  } else {
    $done({ body: JSON.stringify(cleanBottom(clean(obj))) });
  }
} catch (e) {
  $done({});
}
