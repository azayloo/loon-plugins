// 滴滴净化 Qiqi v3：私有长连接通道修复（gwp 网关断、access-web/as/udache 非HTTPS降级、MITM 名单扩 IP 段）；v2 登录态回弹修复。core 底栏 bottom_nav_list 按 id 只留 home_page/user_center（删 message_center/itinerary）；
// 立减横幅 call_car_card_80/new_loss_banner_card 全删；other/fast 删 order_cards 与运营卡；mget 删 mult_home_banner；
// api.udache 打车首页 layout 只留核心实例；我的页去营销。保定位、目的地、打车、顺风车、代驾、预约、接送机、支付、设置。
const url = (typeof $request !== 'undefined' && $request.url) || '';
let obj;
try { obj = JSON.parse($response.body); } catch (e) { $done({}); }
if (obj && typeof obj.data === 'string') { try { obj.data = JSON.parse(obj.data); } catch (e) {} }
if (obj && obj.data && typeof obj.data === 'object') {
  const data = obj.data;
  const DROP_CARD = /(marketing|super_banner|car_owner|guess|welfare|rent_car|coupon|activity|banner|communicate|riding_code|scan_card|new_loss|borrow|loan|finance_promo|member_promo|call_car_card_80|scene_list|not_login_bottom_bar)/i;
  const KEEP_NAV = ['dache_anycar', 'carmate', 'driverservice', 'yuancheng', 'pincheche'];
  const KEEP_BTM = ['home_page', 'user_center'];
  function dropCards(container) {
    if (!container || typeof container !== 'object') return;
    for (const k of Object.keys(container)) if (DROP_CARD.test(k)) delete container[k];
  }
  // 底栏：bottom_nav_list.data 按 id 白名单；递归兜底删 id=message_center/itinerary 的 tab 项
  function cleanBottomNav(v) {
    if (Array.isArray(v)) {
      return v.filter(it => {
        if (it && typeof it === 'object') {
          const id = String(it.id || it.nav_id || it.tab_id || it.code || '');
          if (id === 'message_center' || id === 'itinerary') return false;
          const t = it.title || it.name || it.tab_name || it.tabName || it.text || '';
          if ((t === '消息' || t === '行程') && /(tab|nav|message|itinerary|trip|order|msg)/i.test(id)) return false;
        }
        return true;
      }).map(cleanBottomNav);
    }
    if (v && typeof v === 'object') for (const k of Object.keys(v)) v[k] = cleanBottomNav(v[k]);
    return v;
  }
  function cleanHomepage() {
    const dc = data.disorder_cards || {};
    if (dc.top_nav_list && dc.top_nav_list.data && Array.isArray(dc.top_nav_list.data.top_nav_info)) {
      dc.top_nav_list.data.top_nav_info = dc.top_nav_list.data.top_nav_info.filter(n => n.nav_id === 'chu_xing');
    }
    if (dc.bottom_nav_list && Array.isArray(dc.bottom_nav_list.data)) {
      dc.bottom_nav_list.data = dc.bottom_nav_list.data.filter(n => KEEP_BTM.includes(n.id));
    }
    if (Array.isArray(data.order_cards_list)) {
      data.order_cards_list = data.order_cards_list.filter(k => ['inprogress_order_card', 'nav_list_card'].includes(k));
    }
    const navList = data.order_cards && data.order_cards.nav_list_card;
    if (navList && Array.isArray(navList.data)) {
      navList.data = navList.data.filter(n => KEEP_NAV.includes(n.nav_id));
    }
    dropCards(data.order_cards); dropCards(data.disorder_cards);
    cleanBottomNav(data);
  }
  if (url.includes('/homepage/v1/core') || url.includes('/homepage/v1/get_all_config')) {
    cleanHomepage();
  } else if (url.includes('/homepage/v1/other/fast')) {
    delete data.order_cards;
    dropCards(data.disorder_cards);
    if (data.disorder_cards && data.disorder_cards.car_icon && data.disorder_cards.car_icon.data) {
      delete data.disorder_cards.car_icon.data.icon_info_new_agreement;
    }
    if (Array.isArray(data.order_cards_list)) data.order_cards_list = data.order_cards_list.filter(k => !DROP_CARD.test(k));
    cleanBottomNav(data);
  } else if (url.includes('/homepage/v1/other/slow')) {
    dropCards(data.order_cards); dropCards(data.disorder_cards);
    if (Array.isArray(data.order_cards_list)) data.order_cards_list = data.order_cards_list.filter(k => !DROP_CARD.test(k));
    cleanBottomNav(data);
  } else if (url.includes('/homepage/v1/oversea/layout')) {
    if (data.instances) delete data.instances.oversea_main_banner;
  } else if (url.includes('dache_homepage_layout') || url.includes('pinchengle_homepage_layout')) {
    if (data.instances && typeof data.instances === 'object') {
      for (const k of Object.keys(data.instances)) {
        if (!/(feed_back_|order_container_|dache_main_core_icon|dache_main_card_|main-card|map-|nav-|tool-container)/i.test(k)) delete data.instances[k];
      }
    }
  } else if (url.includes('/common/v5/usercenter/layout') || url.includes('/common/v5/usercenter/me')) {
    const KEEP_INST = ['center_base_info_card', 'center_wallet_finance_card', 'center_order_related_card', 'center_tool_card'];
    const inst = data.instances || {};
    for (const k of Object.keys(inst)) if (!KEEP_INST.includes(k)) delete inst[k];
    if (inst.center_wallet_finance_card && inst.center_wallet_finance_card.data && Array.isArray(inst.center_wallet_finance_card.data.view_info)) {
      inst.center_wallet_finance_card.data.view_info = inst.center_wallet_finance_card.data.view_info.filter(x => x && x.title === '优惠卡券');
    }
    const DROP_TITLE = /(借钱|贷款|会员|开通|权益|商城|保险|理财|信用卡|活动|领券|福利|天天领福利|金融服务|企业服务)/;
    (function cleanTitles(v) {
      if (Array.isArray(v)) {
        for (let i = v.length - 1; i >= 0; i--) {
          const it = v[i];
          if (it && typeof it === 'object') {
            const t = (it.content_data && it.content_data.title) || it.title || it.name || '';
            if (typeof t === 'string' && DROP_TITLE.test(t)) { v.splice(i, 1); continue; }
          }
          cleanTitles(it);
        }
      } else if (v && typeof v === 'object') for (const k of Object.keys(v)) cleanTitles(v[k]);
    })(data);
  } else if (url.includes('/ep/as/toggles') || url.includes('querySellCardSummary') || url.includes('queryWelfareCenter')) {
    for (const k of Object.keys(data)) delete data[k];
  } else if (url.includes('/resapi/activity/')) {
    delete data.mult_home_banner;
    (function clearPas(v) {
      if (Array.isArray(v)) { v.forEach(clearPas); return; }
      if (v && typeof v === 'object') {
        for (const k of Object.keys(v)) {
          if (/^(pas_|start_page|splash|notice_webview|popup|ad_|mult_home_banner)/i.test(k)) v[k] = Array.isArray(v[k]) ? [] : (typeof v[k] === 'object' && v[k] ? {} : v[k]);
          else clearPas(v[k]);
        }
      }
    })(data);
  }
  $done({ body: JSON.stringify(obj) });
} else {
  $done({});
}
