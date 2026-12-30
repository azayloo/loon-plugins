// 中国电信首页配置清洗 v2（学移动精准清洗，含嵌套JSON字符串）：删推广/直播/弹窗字段，只保核心（登录/话费/流量/账单/充值）
const DROP_KEY = /(^|_)(ad|ads|advert|banner|popup|pop_up|live|promotion|promo|recommend|activity|float|carousel|swiper|splash|welcome|market|mall|shop|game|video|feed|discover|guangguang|shijie)(_|$)/i;
const DROP_TITLE = /(直播|视界|逛逛|商城|会员|奖励|大放送|日包|随心订|TeleAgent|1GB|老友|积分商城|买手机|宽带到家|AI新品|流量优选|网易云|天翼词元|资费专区|星播客|短剧)/;
const KEEP_KEY = /(balance|flow|traffic|bill|charge|recharge|login|token|phone|mobile|package|plan|account|user|fee|amount|remain|used|total|search)/i;
function clean(v) {
  if (typeof v === 'string') {
    const t = v.trim();
    if ((t[0] === '{' || t[0] === '[') && t.length > 2) {
      try { return JSON.stringify(clean(JSON.parse(t))); } catch (e) { return v; }
    }
    return v;
  }
  if (Array.isArray(v)) {
    return v.filter(it => {
      if (it && typeof it === 'object') {
        const t = it.title || it.name || it.tabName || it.tab_name || it.label || it.text || '';
        if (typeof t === 'string' && DROP_TITLE.test(t)) return false;
        const code = it.code || it.tabCode || it.tab_code || it.type || it.key || '';
        if (typeof code === 'string' && /^(live|video|mall|shop|discover|market|guangguang|shijie)$/i.test(code)) return false;
      }
      return true;
    }).map(clean);
  }
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, val] of Object.entries(v)) {
      if (DROP_KEY.test(k) && !KEEP_KEY.test(k)) continue;
      out[k] = clean(val);
    }
    return out;
  }
  return v;
}
const url = (typeof $request !== 'undefined' && $request.url) || '';
if (/search|sousuo/i.test(url)) {
  $done({});
} else {
  const body = $response.body;
  try {
    const obj = JSON.parse(body);
    const out = JSON.stringify(clean(obj));
    $done(out === body ? {} : { body: out });
  } catch (e) { $done({}); }
}
