// 滴滴净化 Qiqi：首页去运营横幅/一键领取/推销图标，底栏隐藏消息/行程，我的页去营销；保定位上车点、目的地、打车、顺风车、代驾、预约、接送机、支付、设置
const url = (typeof $request !== 'undefined' && $request.url) || '';
let obj;
try { obj = JSON.parse($response.body); } catch (e) { $done({}); }
if (obj && obj.data) {
  const data = obj.data;
  const DROP_CARD = /(marketing|super_banner|car_owner|guess|welfare|rent_car|coupon|activity|banner|communicate|riding_code|scan_card|new_loss|borrow|loan|finance_promo|member_promo)/i;
  const KEEP_NAV = ['dache_anycar','carmate','driverservice','yuancheng','pincheche'];
  function dropCards(container) {
    if (!container || typeof container !== 'object') return;
    for (const k of Object.keys(container)) {
      if (DROP_CARD.test(k)) delete container[k];
    }
  }
  // 底栏：递归删标题为消息/行程的 tab 项（只删 tab 类数组项，不动订单数据）
  function dropTabs(v) {
    if (Array.isArray(v)) {
      return v.filter(it => {
        if (it && typeof it === 'object') {
          const t = it.title || it.name || it.tab_name || it.tabName || it.text || '';
          const id = String(it.nav_id || it.tab_id || it.id || it.code || '');
          if ((t === '消息' || t === '行程') && /(tab|nav|message|trip|order|msg)/i.test(id + JSON.stringify(Object.keys(it)))) return false;
          if (/^(message|msg|trip|journey)$/i.test(id)) return false;
        }
        return true;
      }).map(dropTabs);
    }
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) v[k] = dropTabs(v[k]);
    }
    return v;
  }
  if (url.includes('/homepage/v1/core')) {
    const nav = data.disorder_cards && data.disorder_cards.top_nav_list;
    if (nav && nav.data && Array.isArray(nav.data.top_nav_info)) {
      nav.data.top_nav_info = nav.data.top_nav_info.filter(n => n.nav_id === 'chu_xing');
    }
    if (Array.isArray(data.order_cards_list)) {
      data.order_cards_list = data.order_cards_list.filter(k => ['inprogress_order_card','call_car_card_80','nav_list_card'].includes(k));
    }
    const navList = data.order_cards && data.order_cards.nav_list_card;
    if (navList && Array.isArray(navList.data)) {
      navList.data = navList.data.filter(n => KEEP_NAV.includes(n.nav_id));
    }
    dropCards(data.order_cards); dropCards(data.disorder_cards);
    dropTabs(data);
  } else if (url.includes('/homepage/v1/other/')) {
    dropCards(data.order_cards); dropCards(data.disorder_cards);
    if (Array.isArray(data.order_cards_list)) data.order_cards_list = data.order_cards_list.filter(k => !DROP_CARD.test(k));
  } else if (url.includes('/common/v5/usercenter/layout')) {
    const inst = data.instances || {};
    for (const k of Object.keys(inst)) {
      if (/(marketing|member_card|enterprise|promo|borrow|loan|welfare|activity|banner)/i.test(k)) delete inst[k];
    }
    if (data.layout && Array.isArray(data.layout.order)) {
      data.layout.order = data.layout.order.filter(x => inst[x] !== undefined || !/(marketing|member|enterprise|promo|borrow|loan)/i.test(String(x)));
    }
    // 工具区只留支付/收藏/设置类，删借钱等推销项（按标题）
    const DROP_TITLE = /(借钱|贷款|会员|开通|权益|商城|保险|理财|信用卡|活动|领券|福利)/;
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
      } else if (v && typeof v === 'object') {
        for (const k of Object.keys(v)) cleanTitles(v[k]);
      }
    })(inst);
  } else if (url.includes('/resapi/activity/')) {
    // 开屏/弹窗：递归清空所有 pas_* 与 start_page/notice/splash 类字段
    (function clearPas(v) {
      if (Array.isArray(v)) { v.forEach(clearPas); return; }
      if (v && typeof v === 'object') {
        for (const k of Object.keys(v)) {
          if (/^(pas_|start_page|splash|notice_webview|popup|ad_)/i.test(k)) v[k] = Array.isArray(v[k]) ? [] : (typeof v[k] === 'object' && v[k] ? {} : v[k]);
          else clearPas(v[k]);
        }
      }
    })(data);
  } else if (url.includes('/homepage/v1/get_all_config')) {
    dropTabs(data);
  }
  $done({ body: JSON.stringify(obj) });
} else {
  $done({});
}
