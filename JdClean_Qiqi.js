// 京东净化·七七自写 v20261229-3
// v1失效：functionId多在POST body不在URL，URL正则没命中。
// v2失效：jsDelivr的.lpx缓存没刷新，手机拉到的还是v1触发正则。
// v3：触发放宽全量client.action；同版脚本另由MCP直写进现行配置[Script]本地生效，不等CDN。
// 判定做狠：带sku/价格的广告卡只要有明确广告标记（adId/isAd/adLabel含广告/adInfo等）照删，
// 商品保护只挡弱信号（标题/链接/横幅猜测）。保登录/下单/支付/购物车/领券接口整包不碰。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  const reqBody = String(($request && $request.body) || "");
  const fid = ((url + "&" + reqBody).match(/functionId[=\"':\s]+([A-Za-z0-9_]+)/) || [])[1] || "";
  if (/order|pay|login|cart|trade|checkout|coupon|redPacketReceive|receiveRed|signIn|checkIn/i.test(fid)) { $done({}); throw "skip"; }
  let obj;
  try { obj = JSON.parse(body); }
  catch (e) {
    const m = String(body).match(/^[A-Za-z_$][\w$]*\((.*)\)\s*;?$/s);
    if (!m) { $done({}); throw "notjson"; }
    obj = JSON.parse(m[1]);
  }
  const nonEmpty = (v) => v != null && v !== "" && v !== false && v !== 0 && v !== "0" && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Object.keys(v).length);
  const adWord = /(^|_)(ad|ads|advert|advertise|advertising|advertisement|commercial|ppc|sponsor|sponsored|marketing|promotion|promo|bubble|corner|lottery|float|floating|popup|pop_up|splash|jzt|dsp)(_|$)|adinfo|advertiser|redpacket|red_packet/i;
  const isProduct = (i) => !!(i && typeof i === "object" && (i.skuId || i.sku_id || i.wareId || i.productId || i.price != null || i.jdPrice != null || i.finalPrice != null || i.salePrice != null));
  const marketingTitle = /立即抽奖|抽红包|抽88|年度账单|领5元|无门槛|红包雨|天天领|签到领|免费领|0元领|幸运抽奖|砸金蛋|摇一摇/;
  const strongAd = (i) => {
    for (const k of Object.keys(i)) {
      if (/^(adId|ad_id|advertId|advert_id|adInfo|ad_info|advertiser|advertisement|adData|ad_data|adUrl|ad_url|adType|ad_type|adFlag|isAd|is_ad|isAdvertisement|creativeId|materialId)$/i.test(k) && nonEmpty(i[k])) return true;
      if (/^(adLabel|ad_label|adTag|ad_tag)$/i.test(k) && nonEmpty(i[k])) return true;
    }
    for (const k of ["label","tag","tags","badge","cornerMark","mark","subLabel","descLabel"]) {
      const v = i[k];
      if (typeof v === "string" && /广告/.test(v)) return true;
      if (Array.isArray(v) && v.some(x => typeof x === "string" && /广告/.test(x))) return true;
    }
    const src = String(i.sourceType || i.source || i.fromType || "");
    if (/^(ad|ads|advert|dsp|jzt)$/i.test(src)) return true;
    return false;
  };
  const isAdItem = (i) => {
    if (!i || typeof i !== "object" || Array.isArray(i)) return false;
    if (strongAd(i)) return true;
    if (isProduct(i)) return false;
    const t = String(i.type || i.cardType || i.card_type || i.itemType || i.floorType || i.templateType || i.alias || i.name || i.moduleType || i.floorId || "");
    if (adWord.test(t)) return true;
    const title = String(i.title || i.text || i.subTitle || i.name || i.label || "");
    if (marketingTitle.test(title)) return true;
    const link = String(i.url || i.link || i.jumpUrl || i.scheme || i.clickUrl || i.jump_url || i.mUrl || "");
    if (/(dsp\.jd\.com|x\.jd\.com|jzt\.jd\.com|union\.jd\.com|kepler\.jd\.com|pro\.m\.jd\.com\/mall\/active|u\.jd\.com)/i.test(link)) return true;
    const hasImg = !!(i.image || i.imgUrl || i.imageUrl || i.picUrl || i.img || i.bannerImg || i.imagePath);
    const hasClose = Object.keys(i).some(k => /close|dismiss/i.test(k));
    if (hasImg && link && hasClose) return true;
    return false;
  };
  const dropKeys = /^(splash|splashAd|popup|popUp|pop_up|popWindow|bubble|cornerCarousel|corner|floating|floatWindow|floatAd|lottery|redPacket|red_packet|adInfo|ad_info|advertisement|marketing|promotion|promo|float|adList|ad_list|ads|adFloor|recommendAd|marketingFloor)$/i;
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
