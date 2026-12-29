// 京东净化·七七自写 v20261229-2
// v1失效根源：functionId多在POST body不在URL，URL正则没命中。v2全量client.action触发，脚本内解析fid。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  const reqBody = String(($request && $request.body) || "");
  const fid = ((url + "&" + reqBody).match(/functionId[="':\s]+([A-Za-z0-9_]+)/) || [])[1] || "";
  // 敏感接口不碰：下单/支付/登录/购物车/搜索结果/商品详情
  if (/order|pay|login|cart|trade|checkout|wareBusiness|search|productDetail|itemDetail/i.test(fid)) { $done({}); throw "skip"; }
  let obj = JSON.parse(body);
  const nonEmpty = (v) => v != null && v !== "" && v !== false && v !== 0 && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Object.keys(v).length);
  const adWord = /(^|_)(ad|ads|advert|advertise|advertising|advertisement|commercial|ppc|sponsor|sponsored|marketing|promotion|promo|bubble|corner|lottery|float|floating|popup|pop_up|splash|jzt|dsp)(_|$)|adinfo|advertiser|redpacket|red_packet/i;
  const isProduct = (i) => !!(i && typeof i === "object" && (i.skuId || i.sku_id || i.wareId || i.productId || i.price != null || i.jdPrice != null || i.finalPrice != null || i.salePrice != null));
  const marketingTitle = /立即抽奖|抽红包|抽88|年度账单|领5元|无门槛|红包雨|天天领|签到领|免费领|0元领/;
  const isAdItem = (i) => {
    if (!i || typeof i !== "object" || Array.isArray(i)) return false;
    if (isProduct(i)) return false;
    // 广告标识字段
    for (const k of Object.keys(i)) {
      if (/^(adId|ad_id|advertId|advert_id|adInfo|ad_info|advertiser|advertisement|adData|ad_data|adUrl|ad_url|isAd|is_ad|adLabel|ad_label)$/i.test(k) && nonEmpty(i[k]) && i[k] !== "0") return true;
    }
    const t = String(i.type || i.cardType || i.card_type || i.itemType || i.floorType || i.templateType || i.alias || i.name || i.moduleType || "");
    if (adWord.test(t)) return true;
    const title = String(i.title || i.text || i.subTitle || i.name || i.label || "");
    if (marketingTitle.test(title) || /广告/.test(String(i.adLabel || i.label || ""))) return true;
    const link = String(i.url || i.link || i.jumpUrl || i.scheme || i.clickUrl || i.jump_url || "");
    if (/(dsp\.jd\.com|x\.jd\.com|jzt\.jd\.com|union\.jd\.com|kepler\.jd\.com|pro\.m\.jd\.com\/mall\/active)/i.test(link)) return true;
    // 推荐流横幅卡：有图有跳转、无商品信息、带关闭按钮字段
    const hasImg = !!(i.image || i.imgUrl || i.imageUrl || i.picUrl || i.img || i.bannerImg);
    const hasClose = Object.keys(i).some(k => /close|dismiss/i.test(k));
    if (hasImg && link && hasClose) return true;
    return false;
  };
  const dropKeys = /^(splash|popup|popUp|pop_up|bubble|cornerCarousel|corner|floating|floatWindow|lottery|redPacket|red_packet|adInfo|ad_info|advertisement|marketing|promotion|promo|float|adList|ad_list|ads)$/i;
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
