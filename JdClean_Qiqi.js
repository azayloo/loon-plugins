// 京东净化·七七自写 v20261229-4
// v4补漏（仓库核对）：弹窗queryPagePopWindow/挂件pendant/getWidget/底栏角标bottomNavigationCorner/
// 发现角标discoverCorner/气泡hourOrder_entrance_bubble/videoRedPacket/引导babelGetGuideTips/
// stationPullService/searchBoxWord整包清空；beta-api/api-ai双域名+xview模板一并覆盖。
const url = $request.url;
let body = $response.body;
if (!body) $done({});
try {
  const reqBody = String(($request && $request.body) || "");
  const fid = ((url + "&" + reqBody).match(/functionId[=\"':\s]+([A-Za-z0-9_]+)/) || [])[1] || "";
  if (/^(submitOrder|createOrder|orderSubmit|orderConfirm|pay|payment|login|cart|trade|checkout|coupon|redPacketReceive|receiveRed|signIn|checkIn)/i.test(fid) || /(OrderSubmit|SubmitOrder|Pay|Payment|Checkout)$/.test(fid)) { $done({}); throw "skip"; }
  let obj;
  try { obj = JSON.parse(body); }
  catch (e) {
    const m = String(body).match(/^[A-Za-z_$][\w$]*\((.*)\)\s*;?$/s);
    if (!m) { $done({}); throw "notjson"; }
    obj = JSON.parse(m[1]);
  }
  const nonEmpty = (v) => v != null && v !== "" && v !== false && v !== 0 && v !== "0" && !(Array.isArray(v) && !v.length) && !(typeof v === "object" && !Object.keys(v).length);
  const adWord = /(^|_)(ad|ads|advert|advertise|advertising|advertisement|commercial|ppc|sponsor|sponsored|marketing|promotion|promo|bubble|corner|lottery|float|floating|popup|pop_up|pendant|widget|splash|jzt|dsp)(_|$)|adinfo|advertiser|redpacket|red_packet|popwindow/i;
  const isProduct = (i) => !!(i && typeof i === "object" && (i.skuId || i.sku_id || i.wareId || i.productId || i.price != null || i.jdPrice != null || i.finalPrice != null || i.salePrice != null));
  const marketingTitle = /立即抽奖|抽红包|抽88|年度账单|领5元|无门槛|红包雨|天天领|签到领|免费领|0元领|幸运抽奖|砸金蛋|摇一摇|领红包|赚现金|现金红包|瓜分|免费抽|天天赚钱|邀请.*得|助力.*得|红包签到|做任务.*(钱|红包)/;
  const strongAd = (i) => {
    for (const k of Object.keys(i)) {
      if (/^(adId|ad_id|advertId|advert_id|adInfo|ad_info|advertiser|advertisement|adData|ad_data|adUrl|ad_url|adType|ad_type|adFlag|isAd|is_ad|isAdvertisement|creativeId|materialId|adPlanId|adPlan|exposureUrl|exposure_url|clickMonitor|impressionUrl|trackUrl)$/i.test(k) && nonEmpty(i[k])) return true;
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
  const dropKeys = /^(splash|splashAd|popup|popUp|pop_up|popWindow|bubble|cornerCarousel|corner|floating|floatWindow|floatAd|lottery|redPacket|red_packet|adInfo|ad_info|advertisement|marketing|promotion|promo|float|adList|ad_list|ads|adFloor|recommendAd|marketingFloor|pendant|guideTips|widget|popNotice|cornerMark|bottomCorner|discoverCorner)$/i;
  const switchOff = /(ad|marketing|popup|pop|bubble|pendant|corner|float|lottery|splash).*(switch|enable|enabled|show|display|status|flag)|(switch|enable|enabled|show|display).*(ad|marketing|popup|bubble|pendant|corner|float|lottery|splash)/i;
  const deepClean = (o, depth) => {
    if (depth > 15 || !o || typeof o !== "object") return o;
    if (Array.isArray(o)) return o.filter(i => !isAdItem(i)).map(i => deepClean(i, depth + 1));
    for (const k of Object.keys(o)) {
      if (dropKeys.test(k)) { delete o[k]; continue; }
      if (switchOff.test(k) && (typeof o[k] === "boolean" || typeof o[k] === "number" || /^(true|false|1|0|on|off|yes|no)$/i.test(String(o[k])))) {
        o[k] = typeof o[k] === "boolean" ? false : (typeof o[k] === "number" ? 0 : "0");
        continue;
      }
      o[k] = deepClean(o[k], depth + 1);
    }
    return o;
  };
  const emptyOut = /^(cornerCarousel|getBubbleInfo|getBubbleFrequencyRuleInfo|queryPagePopWindow|babelGetGuideTips|getWidget\w*|stationPullService|pendant|videoRedPacket|hourOrder_entrance_bubble|discoverCorner\w*|bottomNavigationCorner\w*|searchBoxWord|popNotice\w*)$/;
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
  } else if (emptyOut.test(fid)) {
    if (obj && typeof obj === "object") {
      for (const k of Object.keys(obj)) {
        if (/^(data|result|list|items|content|pendant|bubble|corner|popWindow|widget)$/i.test(k)) obj[k] = Array.isArray(obj[k]) ? [] : {};
      }
      obj = deepClean(obj, 0);
    }
  } else {
    obj = deepClean(obj, 0);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});
}
