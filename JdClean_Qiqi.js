// 京东净化·七七自写 v20261229
// 目标：去开屏/首页信息流广告卡/悬浮抽奖/气泡红包/营销弹窗。保登录/搜索/商品/购物车/下单/支付。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  const fid = (url.match(/functionId=([A-Za-z0-9_]+)/) || [])[1] || "";
  let obj = JSON.parse(body);
  const nonEmpty = (v) => v != null && v !== "" && v !== false && v !== 0 && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Object.keys(v).length);
  const adWord = /(^|_)(ad|ads|advert|advertise|advertising|advertisement|commercial|ppc|sponsor|sponsored|marketing|promotion|promo|bubble|corner|lottery|float|floating|popup|pop_up|splash|jzt|dsp)(_|$)|adinfo|advertiser|redpacket|red_packet/i;
  const isProduct = (i) => !!(i && typeof i === "object" && (i.skuId || i.sku_id || i.wareId || i.productId || i.price != null || i.jdPrice != null || i.finalPrice != null));
  const isAdItem = (i) => {
    if (!i || typeof i !== "object" || Array.isArray(i)) return false;
    if (["adInfo", "ad_info", "advertiser", "advertisement", "adData", "ad_data"].some(k => nonEmpty(i[k]))) return true;
    if (i.isAd === true || i.is_ad === true || i.is_ad === 1) return true;
    const t = String(i.type || i.cardType || i.card_type || i.itemType || i.floorType || i.templateType || i.alias || i.name || "");
    if (adWord.test(t) && !isProduct(i)) return true;
    const title = String(i.title || i.text || i.subTitle || "");
    if (!isProduct(i) && /立即抽奖|抽红包|抽88|年度账单|领5元|无门槛.*领|红包雨|天天领/.test(title)) return true;
    const link = String(i.url || i.link || i.jumpUrl || i.scheme || i.clickUrl || "");
    if (!isProduct(i) && /(dsp\.jd\.com|x\.jd\.com|jzt\.jd\.com|union\.jd\.com|kepler\.jd\.com)/i.test(link)) return true;
    return false;
  };
  const dropKeys = /^(splash|popup|popUp|pop_up|bubble|cornerCarousel|corner|floating|floatWindow|lottery|redPacket|red_packet|adInfo|ad_info|advertisement|marketing|promotion|promo)$/i;
  const deepClean = (o, depth) => {
    if (depth > 15 || !o || typeof o !== "object") return o;
    if (Array.isArray(o)) return o.filter(i => !isAdItem(i)).map(i => deepClean(i, depth + 1));
    for (const k of Object.keys(o)) {
      if (dropKeys.test(k)) { delete o[k]; continue; }
      o[k] = deepClean(o[k], depth + 1);
    }
    return o;
  };
  if (fid === "start") {
    // 开屏：清空广告位与展示时长
    const clear = (o, d) => {
      if (d > 10 || !o || typeof o !== "object") return;
      for (const k of Object.keys(o)) {
        if (/^(images|image|ads|ad|splash|showTime|displayTime|countdown|duration)$/i.test(k)) {
          o[k] = Array.isArray(o[k]) ? [] : (typeof o[k] === "number" ? 0 : "");
        } else clear(o[k], d + 1);
      }
    };
    clear(obj, 0);
  } else if (/^(cornerCarousel|getBubbleInfo|getBubbleFrequencyRuleInfo)$/.test(fid)) {
    // 悬浮抽奖/气泡红包：整包清空数据，保留结构
    if (obj && typeof obj === "object") {
      for (const k of Object.keys(obj)) {
        if (/^(data|result|list|items|content)$/i.test(k)) obj[k] = Array.isArray(obj[k]) ? [] : {};
      }
    }
  } else {
    obj = deepClean(obj, 0);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});
}
