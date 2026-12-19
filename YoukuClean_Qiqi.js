// YoukuClean_Qiqi.js 自建：底栏删短剧/淘好片 + 明文广告字段清除
// 依据 2026-12-19 抓包 151：主接口未明文出现，脚本对 mtop/api 明文 JSON 生效；加密响应原样放行
const BAD_TABS = ["短剧", "淘好片"];
const AD_KEY = /(^|_)(ad|ads|advert|advertisement|splash|promotion|promo)(_|$)|adinfo|ad_info|adlist|ad_list|splashad/i;
function isBadTab(o) {
  if (!o || typeof o !== "object") return false;
  const s = [o.name, o.title, o.tabName, o.text, o.label].filter(Boolean).join(" ");
  return BAD_TABS.some((t) => s.includes(t));
}
function clean(v) {
  if (Array.isArray(v)) {
    return v.filter((x) => !isBadTab(x)).map(clean);
  }
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v)) {
      if (AD_KEY.test(k)) continue;
      out[k] = clean(v[k]);
    }
    return out;
  }
  return v;
}
try {
  const body = $response.body;
  const obj = JSON.parse(body);
  $done({ body: JSON.stringify(clean(obj)) });
} catch (e) {
  $done({});
}
