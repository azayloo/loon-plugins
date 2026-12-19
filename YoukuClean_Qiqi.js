// YoukuClean_Qiqi.js 自建：底栏删短剧/淘好片 + 明文广告字段清除
// 底栏接口 acs.youku.com/gw/mtop.youku.haidai.lantern.appconfig.get（公开规则思路，脚本自建）
// 2026-12-19 修复：原 MITM 写 acs.m.youku.com，底栏接口在 acs.youku.com，未拦到
const BAD_TABS = ["短剧", "淘好片"];
const BAD_IDS = ["shortdrama", "short_drama", "duanju", "taohaopian", "tao_hao_pian"];
const AD_KEY = /(^|_)(ad|ads|advert|advertisement|splash|promotion|promo)(_|$)|adinfo|ad_info|adlist|ad_list|splashad/i;
function isBadTab(o) {
  if (!o || typeof o !== "object") return false;
  const s = [o.name, o.title, o.tabName, o.text, o.label, o.tabTitle].filter(Boolean).join(" ");
  if (BAD_TABS.some((t) => s.includes(t))) return true;
  const id = String(o.id || o.tabId || o.code || o.key || o.type || "").toLowerCase();
  return BAD_IDS.some((t) => id.includes(t));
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
  const obj = JSON.parse($response.body);
  $done({ body: JSON.stringify(clean(obj)) });
} catch (e) {
  $done({});
}
