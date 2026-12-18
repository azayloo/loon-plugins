// txfresh-v20261218-v7-merged-quic-altsvc-personalcache
// 腾讯视频净化（2026-12-18 重新建立，非v6补丁）
// 依据: 网上现行做法交叉(Hey-sayiwanna Surge-Modules四端版2026-12-14维护/ZenmoFeiShi Qx/可莉广告平台拦截器/规则集) + 本地118抓包(未开插件原始流量)
// 永久清除三层: ①配置开关常关(simple_mode底栏三格/splashAdClose开/热启动开屏关/QUIC关/预解析关/GetTabToggle开屏开关) ②每次i.video响应删轮播·个人运营模块+请求防缓存逼全量,登录/杀后台/切前台每次都清 ③广告SDK域名常拦(见.lpx)
// 界面简洁: 底栏推荐·VIP·个人中心(9.04.66可三格); 金币保留; login/pay/playinfo不碰; 番茄零改动
// 不整拦解析调度: 不拦HTTPDNS/edgequery/disp-qryapi/accvideo,避免网络不稳定
(function ($loonRequest, $loonResponse, $loonDone) {
var $request = Object.assign({}, $loonRequest, { bodyBytes: $loonRequest.body });
var $response = typeof $loonResponse === "object" && $loonResponse ? Object.assign({}, $loonResponse, { bodyBytes: $loonResponse.body }) : undefined;
var $done = function (r) {
  if (!r) { $loonDone({}); return; }
  var o = {};
  if (r.bodyBytes) o.body = new Uint8Array(r.bodyBytes);
  else if (r.body !== undefined) o.body = r.body;
  if (r.headers) o.headers = r.headers;
  $loonDone(o);
};
(() => {
  const TAB_DROP_KEYS = ["smallvideo_entrance", "goods_entrance"];
  const TAB_DROP_TITLES = ["短剧", "好物"];
  const TAB_CUT_WHITELIST = "0;2;4";
  const AD_ANY = ["AdResponseInfo", "InnerAdPromotionEventList", "InnerAdCommonPromotionEventActivityList", "AdFeedInfo"];
  const DROP_MODULES = ["carousel_focus","inner_focus_carousel","focus_carousel","channel_mg_inner_focus_carousel","poster_focus","channel_focus","ad_focus","user_center_ad_middle"];
  const OP_TITLES = ["荣耀中心","爱玩有礼","福利中心","活动中心","限时活动","抽奖","红包雨","游戏福利","GOODS商城","免费领绿钻","免费领会员","摸鱼免费玩","个性装扮","我的游戏","草场地订单","我的资产","免流量领会员","领权益送会员","JUMP卡上新","优惠宽带","体育VIP","美团闪购","京东新人福利"];
  const KEEP_TITLES = ["帮助反馈","帮助与反馈","观看历史","下载","预约","加追","收藏","订单资产","设备","设置","专属客服","金币中心","我的金币"];
  const AD_MODULE_IDS = ["outerPaster"];
  const FEED_MODULE_TAGS = ["waterfall_feeds_module_mergeid"];
  const MARKERS = ["AdFeedInfo", "AdResponseInfo", "InnerAd", "GetTabListRsp", "_ad", "teenager_popup_ctrl"].concat(DROP_MODULES).concat(OP_TITLES);
  const BLOCK_FUNCS = [
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashPreload",
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashRealtimePoll",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAd",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAdPoint",
    "/trpc.business_inside_video.ad_ssp_widget.Widget/GetSpeedPanelAd",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSlotAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSearchAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetDownloadAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetAds",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetUnifiedRefreshAds",
    "/trpc.vipcontent.promotional_slot.PromotionalSlot/InPlayTouchpoints",
    "/trpc.vip_ad_promotion.promotion.PromotionHub/GetPromotionHub",
    "/trpc.video_pay_ffgn.vipcenter.VCUpgradeDialogService/getUpgradeDialogData",
    "/trpc.activity.memberExperience.ActivityTcp/getHomeGrowPopupUrl",
    "/trpc.reward_ad_ssp.reward_judgment.pendant/GetRewardPendant",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdDataJ",
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashPreloadJ",
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashRealtimePollJ",
    "/trpc.promotion.adapter.adapter/GetFloatActivityJ",
    "/trpc.flow_pool.gateway.FlowPoolActivity/GetPromotionGlobalConfigJ",
    "/trpc.business_inside_video.ad_ssp_anchor.Anchor/AdAnchor",
    "/trpc.business_inside_video.ad_ssp_anchor.Anchor/AdAnchorReal",
    "/trpc.business_inside_video.ad_ssp_pause.Pause/GetPauseAd",
    "/trpc.business_inside_video.ad_ssp_post.Post/GetPostAd",
    "/trpc.business_feeds.video_ad_ssp_out_paster.RpcAdDetailFeeds/GetAdDetailFeedsDirect",
    "/trpc.vip_ad_promotion.access_adaptor.Adaptor/VideoCardAdaptor",
    "/trpc.vip_ad_promotion.access_adaptor.CommonAccessService/AccessPromotion",
    "/trpc.vip_ad_promotion.surprise_gift_send.SurpriseGiftSend/SendGift",
    "/trpc.vipcontent.vipcenter.VIPCenterPage/UpgradeDialog",
    "/trpc.vipcontent.vipcenter.VIPCenterPage/Promotion",
    "/trpc.video_pay_ffgn.vipcenter.Vipcenter/GetPackagePromotion",
    "/trpc.video_pay_ffgn.vipcenter.Vipcenter/GetUpgradeMsg",
    "/trpc.video_pay_ffgn.vipcenter.Vipcenter/VCOtherTabCards",
    "/trpc.video_pay_ffgn.vipcenter.Vipcenter/GetPackageHintMsg",
    "/trpc.video_pay_ffgn.vipcenter.Vipcenter/GetCouponUpdateMsg",
    "/trpc.video_pay_ffgn.vipcenter.VCLVIP/getBanner",
    "/trpc.activity.memberExperience.ActivityTcp/getMovementUrl",
    "/trpc.activity.memberExperience.ActivityTcp/getNewUserLandingUrl",
    "/trpc.promotion.adapter.adapter/GetFloatActivity",
    "/trpc.flow_pool.gateway.FlowPoolActivity/GetPromotion",
    "/trpc.reward_ad_ssp.account_center.exchange/Exchange",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/GetFollowHeartRewardAdInfo",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/RewardAdBenefitGrant",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/RewardAdNewPlay",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/RewardAdNewUpdate",
    "/trpc.reward_ad_ssp.reward_judgment.reward_free_mode/GetFreeModeRewardInfo",
    "/trpc.reward_ad_ssp.reward_judgment.reward_free_mode/GetRewardEntranceInfo",
    "/trpc.growth_raptor.generic_task.GenericTask/QueryUnlockModuleAdInfos",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchQueryBizAdInfos",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchPullBizAdInfosForWeb",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchPullDynamicVideoAdInfos",
    "/trpc.growth_raptor.generic_task.GenericTask/QueryWelfareTaskAdInfo",
    "/trpc.get_toast.privilege_toast.VipToast/GetPrivilegeToast",
    "/trpc.adapter_group.mobile_sdk_adapter.CMCCPromoPushService/GetSDKInitData",
    "/trpc.attrubution.asa.ReceiveAd/ReceiveAdInfo",
    "/trpc.video_growth_config.gateway.ResourcePreloadService/GetPreloadResourceListJ"
  ];
  const CORE_FUNC = /(login|logout|pay|order|playinfo|getvideoinfo|videourl|drm|license|checktime|iaptype)/i;
  const AD_FUNC_RE = /(ad_ssp|ssp_|slotad|feedad|bannerad|advert|getads|adservice|ad_service|splash|popup|pendant|kandian|reward_ad|personal.*ad|ad.*personal|floatactivity|preloadresource|promotionglobalconfig|followheartreward|rewardadinfo|recentgameslip|getgameinfov2|[_./]ad[_./]|[_./]ads[_./]|creative.*slot|slot.*creative|promotional|vip_ad|adinfos|privilege_toast|cmccpromo|receivead|surprise_gift|upgrade.*dialog)/i;
  function isAdFunc(f){ return !!f && (BLOCK_FUNCS.indexOf(f)>=0 || (!CORE_FUNC.test(f) && AD_FUNC_RE.test(f))); }
  const JCE_TEEN_CONFIG = 89738;
  const JCE_PLAY_TIPS = 126577;
  // 播放器贴片广告(前贴/中插)，body tag2 为广告单列表
  const JCE_ROLL_ADS = [129278, 130273];
  // 暂停广告，body tag1.tag1 为包着广告单列表的 simple list
  const JCE_PAUSE_AD = 129196;
  const JCE_SPLASH = 129279;
  // 广告SDK配置下发(抓包83/97每次冷启动必发): splashConfig.splashAdClose=false/enableHotLaunchSplashAd=true, 此前未处理
  const JCE_AD_CONFIG = 129513;
  const DROP = {};

  function utf8(s) {
    const e = encodeURIComponent(s), a = [];
    for (let i = 0; i < e.length; i++) {
      if (e[i] === "%") { a.push(parseInt(e.substr(i + 1, 2), 16)); i += 2; }
      else a.push(e.charCodeAt(i));
    }
    return new Uint8Array(a);
  }
  function text(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) r += "%" + (b[i] < 16 ? "0" : "") + b[i].toString(16);
    try { return decodeURIComponent(r); } catch (x) { return null; }
  }
  function ascii(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) { if (b[i] < 32 || b[i] > 126) return null; r += String.fromCharCode(b[i]); }
    return r;
  }
  function concat(parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parts) { o.set(p, k); k += p.length; }
    return o;
  }
  function find(h, n, s, e) {
    const f = n[0], m = n.length;
    outer: for (let i = s; i <= e - m; i++) {
      if (h[i] !== f) continue;
      for (let j = 1; j < m; j++) if (h[i + j] !== n[j]) continue outer;
      return i;
    }
    return -1;
  }
  function u32(b, p) { return ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3]; }
  function put32(b, p, v) { b[p] = (v >>> 24) & 255; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function toU8(x) {
    if (!x) return null;
    const tag = Object.prototype.toString.call(x);
    if (tag === "[object Uint8Array]") return x;
    if (tag === "[object ArrayBuffer]") return new Uint8Array(x);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    return null;
  }
  function toBuf(u) { return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }

  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const CLO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function huff(len, n) {
    const count = new Uint16Array(16), offs = new Uint16Array(16), sym = new Uint16Array(n);
    for (let i = 0; i < n; i++) count[len[i]]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    for (let i = 0; i < n; i++) if (len[i]) sym[offs[len[i]]++] = i;
    return { count: count, sym: sym };
  }
  function inflate(src, start) {
    let ip = start, bb = 0, bc = 0, op = 0, out = new Uint8Array(src.length * 4 + 4096);
    function room(n) {
      if (op + n <= out.length) return;
      let l = out.length * 2;
      while (l < op + n) l *= 2;
      const o = new Uint8Array(l);
      o.set(out.subarray(0, op));
      out = o;
    }
    function bits(n) {
      while (bc < n) { if (ip >= src.length) throw new Error("inflate eof"); bb |= src[ip++] << bc; bc += 8; }
      const v = bb & ((1 << n) - 1);
      bb >>>= n; bc -= n;
      return v;
    }
    function dec(h) {
      let code = 0, first = 0, index = 0;
      for (let l = 1; l < 16; l++) {
        code |= bits(1);
        const c = h.count[l];
        if (code - c < first) return h.sym[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      throw new Error("inflate code");
    }
    let fl = null, fd = null;
    for (;;) {
      const last = bits(1), type = bits(2);
      if (type === 0) {
        bb = 0; bc = 0;
        const n = src[ip] | (src[ip + 1] << 8);
        ip += 4;
        if (ip + n > src.length) throw new Error("inflate stored");
        room(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n;
      } else if (type === 1 || type === 2) {
        let hl, hd;
        if (type === 1) {
          if (!fl) {
            const l = new Uint8Array(288);
            for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
            fl = huff(l, 288);
            const d = new Uint8Array(30).fill(5);
            fd = huff(d, 30);
          }
          hl = fl; hd = fd;
        } else {
          const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
          const cl = new Uint8Array(19);
          for (let i = 0; i < nc; i++) cl[CLO[i]] = bits(3);
          const ch = huff(cl, 19), ls = new Uint8Array(nl + nd);
          for (let i = 0; i < nl + nd;) {
            const s = dec(ch);
            if (s < 16) ls[i++] = s;
            else {
              let r, v = 0;
              if (s === 16) { if (!i) throw new Error("inflate rep"); v = ls[i - 1]; r = 3 + bits(2); }
              else if (s === 17) r = 3 + bits(3);
              else r = 11 + bits(7);
              if (i + r > nl + nd) throw new Error("inflate rep");
              while (r--) ls[i++] = v;
            }
          }
          hl = huff(ls.subarray(0, nl), nl); hd = huff(ls.subarray(nl), nd);
        }
        for (;;) {
          let s = dec(hl);
          if (s < 256) { room(1); out[op++] = s; }
          else if (s === 256) break;
          else {
            s -= 257;
            if (s >= 29) throw new Error("inflate len");
            const len = LB[s] + bits(LE[s]), ds = dec(hd);
            if (ds >= 30) throw new Error("inflate dist");
            const dist = DB[ds] + bits(DE[ds]);
            if (dist > op) throw new Error("inflate back");
            room(len);
            for (let i = 0; i < len; i++, op++) out[op] = out[op - dist];
          }
        }
      } else throw new Error("inflate type");
      if (last) break;
    }
    return { data: out.subarray(0, op), end: ip };
  }
  function gunzip(b) {
    if (b[0] !== 0x1f || b[1] !== 0x8b || b[2] !== 8) throw new Error("not gzip");
    const f = b[3];
    let p = 10;
    if (f & 4) p += 2 + (b[p] | (b[p + 1] << 8));
    if (f & 8) { while (b[p]) p++; p++; }
    if (f & 16) { while (b[p]) p++; p++; }
    if (f & 2) p += 2;
    const r = inflate(b, p);
    if (r.end + 8 > b.length) throw new Error("gzip trailer");
    const isize = (b[r.end + 4] | (b[r.end + 5] << 8) | (b[r.end + 6] << 16) | (b[r.end + 7] << 24)) >>> 0;
    if (isize !== (r.data.length >>> 0)) throw new Error("gzip size");
    return r.data;
  }
  let CRC = null;
  function crc32(b) {
    if (!CRC) {
      CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
    }
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function gzip(d) {
    const blocks = Math.max(1, Math.ceil(d.length / 65535));
    const o = new Uint8Array(10 + blocks * 5 + d.length + 8);
    o.set([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]);
    let p = 10;
    for (let i = 0; i < blocks; i++) {
      const s = i * 65535, n = Math.min(65535, d.length - s);
      o[p++] = i === blocks - 1 ? 1 : 0;
      o[p++] = n & 255; o[p++] = n >> 8; o[p++] = ~n & 255; o[p++] = (~n >> 8) & 255;
      o.set(d.subarray(s, s + n), p); p += n;
    }
    const c = crc32(d), z = d.length >>> 0;
    o[p++] = c & 255; o[p++] = (c >>> 8) & 255; o[p++] = (c >>> 16) & 255; o[p++] = c >>> 24;
    o[p++] = z & 255; o[p++] = (z >>> 8) & 255; o[p++] = (z >>> 16) & 255; o[p++] = z >>> 24;
    return o;
  }

  let VP = 0;
  function rv(b, p, e) {
    let x = 0, m = 1, c;
    do {
      if (p >= e || m > 72057594037927936) return -1;
      c = b[p++];
      x += (c & 127) * m;
      m *= 128;
    } while (c & 128);
    VP = p;
    return x;
  }
  function ev(v) {
    const a = [];
    while (v >= 128) { a.push((v % 128) | 128); v = Math.floor(v / 128); }
    a.push(v);
    return new Uint8Array(a);
  }
  function lenField(f, d) { return concat([ev(f * 8 + 2), ev(d.length), d]); }
  function parse(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const ts = p, k = rv(b, p, e);
      if (k < 8) return null;
      p = VP;
      const f = Math.floor(k / 8), w = k % 8;
      if (w === 0) {
        const v = rv(b, p, e);
        if (v < 0) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: VP, v: v });
        p = VP;
      } else if (w === 1 || w === 5) {
        const n = w === 1 ? 8 : 4;
        if (p + n > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + n });
        p += n;
      } else if (w === 2) {
        const l = rv(b, p, e);
        if (l < 0) return null;
        p = VP;
        if (p + l > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + l });
        p += l;
      } else return null;
    }
    return out;
  }
  function rebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      const r = edits.get(x);
      parts.push(b.subarray(last, x.s));
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }

  const TYPE = utf8("type.googleapis.com/");
  let ANYV = 0;
  function anyName(b, s, e) {
    if (b[s] !== 0x0a) return null;
    const l = rv(b, s + 1, e);
    if (l < 21 || VP + l > e) return null;
    const p = VP;
    if (find(b, TYPE, p, p + TYPE.length) !== p) return null;
    const t = ascii(b, p, p + l);
    if (!t) return null;
    ANYV = p + l;
    return t.slice(Math.max(t.lastIndexOf("."), t.lastIndexOf("/")) + 1);
  }

  let MARK = {}, ALL = [];
  function indexMarkers(b, s, e) {
    MARK = {}; ALL = [];
    for (const m of MARKERS) {
      const nb = utf8(m), arr = [];
      for (let p = s; (p = find(b, nb, p, e)) >= 0; p += nb.length) arr.push(p);
      MARK[m] = arr;
      ALL = ALL.concat(arr);
    }
    ALL.sort((x, y) => x - y);
  }
  function inRange(arr, s, e) {
    let lo = 0, hi = arr.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < s) lo = mid + 1; else hi = mid; }
    return lo < arr.length && arr[lo] < e;
  }
  function has(m, s, e) { return inRange(m ? MARK[m] || [] : ALL, s, e); }

  function kidsOf(b, recs, f) {
    const r = [];
    for (const x of recs) if (x.f === f && x.w === 2) { const k = parse(b, x.vs, x.e); if (k) r.push(k); }
    return r;
  }
  function blocksAt(b, kids) {
    let level = [kids];
    for (const f of [2, 5, 1]) {
      const next = [];
      for (const k of level) for (const c of kidsOf(b, k, f)) next.push(c);
      level = next;
      if (!level.length) break;
    }
    return level;
  }
  function adBlock(b, k) { return k.some(x => x.f === 4 && x.w === 2 && anyName(b, x.vs, x.e) === "AdFeedInfo"); }
  function adAtPath(b, kids) { return blocksAt(b, kids).some(k => adBlock(b, k)); }
  function adOnlyAtPath(b, kids) {
    const l = blocksAt(b, kids);
    return l.length > 0 && l.every(k => adBlock(b, k));
  }
  function wrapsAny(b, k) {
    if (anyName(b, k.vs, k.e)) return true;
    const w = parse(b, k.vs, k.e);
    return !!w && w.some(z => z.f === 2 && z.w === 2 && anyName(b, z.vs, z.e));
  }
  function hasKeep(b, s, e) {
    for (const t of KEEP_TITLES) {
      const nb = utf8(t);
      for (let p = s; (p = find(b, nb, p, e)) >= 0; p += nb.length) {
        if (t === "下载" && p >= s + 6 && text(b, p - 6, p) === "立即") continue;
        if (t === "下载" && p + nb.length + 6 <= e && text(b, p + nb.length, p + nb.length + 6) === "应用") continue; // 京东卡「下载应用」是广告按钮,非下载入口,不触发保留(2026-12-18定向修复)
        return true;
      }
    }
    return false;
  }
  function isAdElement(b, x, kids) {
    if (x.e - x.vs < 65536 && OP_TITLES.some(t => has(t, x.vs, x.e)) && !hasKeep(b, x.vs, x.e)) return true;
    for (const k of kids) {
      if (k.w !== 2 || (k.f !== 1 && k.f !== 2 && k.f !== 10)) continue;
      if (k.f === 10 && has("AdFeedInfo", k.vs, k.e) && wrapsAny(b, k)) return true;
      const t = anyName(b, k.vs, k.e);
      if (t && AD_ANY.indexOf(t) >= 0) return true;
    }
    const f1 = kids.find(k => k.f === 1 && k.w === 2), f2 = kids.find(k => k.f === 2 && k.w === 2);
    if (f2 && f2.e - f2.vs > 3 && f2.e - f2.vs < 64) {
      const t = ascii(b, f2.vs, f2.e), id = f1 ? ascii(b, f1.vs, f1.e) : null;
      if (t && DROP_MODULES.indexOf(t) >= 0) return true;
      if (t && id !== null && /^[a-z0-9_]+$/.test(t) && /(^ad_|_ad_|_ad$|^mod_ad|adfeed$)/.test(t) && (id === "" || /\.\d+\.\d+$/.test(id) || /^(?:ad_block_|mod_ad)/.test(id))) return true;
      if (id && /^(?:ad_block_\d+|mod_adfeed)$/.test(id) && has("AdFeedInfo", x.vs, x.e)) return true;
    }
    if ((!f1 || f1.e === f1.vs || AD_MODULE_IDS.indexOf(ascii(b, f1.vs, f1.e)) >= 0) && has("AdFeedInfo", x.vs, x.e) && adAtPath(b, kids)) return true;
    if (adOnlyAtPath(b, kids)) return true;
    if (x.f === 1 && adBlock(b, kids)) return true;
    return false;
  }
  function tabFix(b, x) {
    if (anyName(b, x.vs, x.e) !== "GetTabListRsp") return null;
    const rest = parse(b, ANYV, x.e);
    const v = rest && rest.find(r => r.f === 2 && r.w === 2);
    if (!v) return null;
    const vf = parse(b, v.vs, v.e);
    if (!vf) return null;
    const items = vf.filter(r => r.f === 1 && r.w === 2), drop = new Set();
    for (const it of items) {
      const ik = parse(b, it.vs, it.e);
      if (!ik) return null;
      let key = "", title = "";
      for (const r of ik) {
        if (r.f === 3 && r.w === 2) title = text(b, r.vs, r.e) || "";
        if (r.f === 22 && r.w === 2) {
          const rk = parse(b, r.vs, r.e), k1 = rk && rk.find(z => z.f === 1 && z.w === 2);
          if (k1) key = ascii(b, k1.vs, k1.e) || "";
        }
      }
      if (TAB_DROP_KEYS.indexOf(key) >= 0 || TAB_DROP_TITLES.indexOf(title) >= 0) drop.add(it);
    }
    if (!drop.size) return null;
    const edits = new Map();
    const ver = vf.find(r => r.f === 4 && r.w === 2), vold = ver ? ascii(b, ver.vs, ver.e) : null;
    if (vold && /^\d{6,}$/.test(vold)) edits.set(ver, lenField(4, utf8(vold.slice(0, -5) + "02468")));
    let idx = 0;
    for (const it of items) {
      if (drop.has(it)) { edits.set(it, DROP); continue; }
      const ik = parse(b, it.vs, it.e), parts = [];
      if (idx > 0) parts.push(ev(16), ev(idx));
      for (const r of ik) if (!(r.f === 2 && r.w === 0)) parts.push(b.subarray(r.s, r.e));
      edits.set(it, lenField(1, concat(parts)));
      idx++;
    }
    const nv = rebuild(b, v.vs, v.e, vf, edits);
    return lenField(x.f, concat([b.subarray(x.vs, v.s), lenField(2, nv), b.subarray(v.e, x.e)]));
  }
  function clean(b, s, e, depth) {
    if (depth > 48 || !has(null, s, e)) return null;
    const fs = parse(b, s, e);
    if (!fs) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.w !== 2 || x.e - x.vs < 2 || !has(null, x.vs, x.e)) continue;
      const kids = parse(b, x.vs, x.e);
      if (!kids || !kids.length) continue;
      if (isAdElement(b, x, kids)) { edits.set(x, DROP); continue; }
      if (has("GetTabListRsp", x.vs, x.e)) {
        const t = tabFix(b, x);
        if (t) { edits.set(x, t); continue; }
      }
      const r = clean(b, x.vs, x.e, depth + 1);
      if (r) edits.set(x, lenField(x.f, r));
    }
    return rebuild(b, s, e, fs, edits);
  }
  const PC_PAGE = utf8("personal_center_page"), AD_FEED = utf8("pb.AdFeed");
  function transform(b, s, e) {
    const top = parse(b, s, e);
    if (!top) return null;
    if (has("teenager_popup_ctrl", s, e)) {
      const isCtrl = top.some(x => {
        if (x.f !== 7 || x.w !== 2) return false;
        const k = parse(b, x.vs, x.e), v = k && k.find(z => z.f === 2 && z.w === 2);
        return !!v && ascii(b, v.vs, v.e) === "teenager_popup_ctrl";
      });
      if (isCtrl) {
        const edits = new Map();
        for (const x of top) if (x.f === 1) edits.set(x, DROP);
        return rebuild(b, s, e, top, edits);
      }
    }
    if (find(b, PC_PAGE, s, e) >= 0) {
      const f5 = top.find(x => x.f === 5 && x.w === 2 && find(b, PC_PAGE, x.vs, x.e) >= 0);
      if (f5) {
        const edits = new Map();
        for (const x of top) if (x.w === 2 && x !== f5 && find(b, AD_FEED, x.vs, x.e) >= 0) edits.set(x, DROP);
        const cf5 = clean(b, f5.vs, f5.e, 1);
        if (cf5) edits.set(f5, lenField(5, cf5));
        if (edits.size) return rebuild(b, s, e, top, edits);
      }
    }
    return clean(b, s, e, 0);
  }
  function trpcFrame(u8) {
    if (u8.length < 16 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const total = u32(u8, 4), hl = (u8[8] << 8) | u8[9];
    if (total !== u8.length || 16 + hl > total) return null;
    return { hs: 16, he: 16 + hl };
  }
  const ID_KEYS = ["data_identifier","dataIdentifier","cache_identifier","cacheIdentifier","cache_id","cacheId","etag","eTag","identifier","data_id","dataId","page_identifier","pageIdentifier","navi_identifier","config_identifier","update_identifier","refresh_id","version_id","data_version","page_version","cache_version","navi_version"];
  function flipByte(out, p) {
    const c = out[p];
    if (c >= 0x30 && c <= 0x39) out[p] = 0x30 + ((c - 0x30 + 7) % 10);
    else if (c >= 0x61 && c <= 0x7a) out[p] = 0x61 + ((c - 0x61 + 7) % 26);
    else if (c >= 0x41 && c <= 0x5a) out[p] = 0x41 + ((c - 0x41 + 7) % 26);
    else out[p] = c ^ 1;
  }
  function scramble(out, s, e) { for (let p = s; p < e; p++) flipByte(out, p); }
  const ID_KEY_RE = /(identifier|etag)/i;
  const ID_KEY_RE2 = /(cache|data|page|navi|config|update|refresh)[_-]?(id|version|key|token)/i;
  function isIdKey(key) {
    if (!key || /device|user|uid|token|session|guid/i.test(key)) return false;
    if (/^(page|tab|channel|category|module|video|content)_?id$/i.test(key)) return false;
    return ID_KEYS.indexOf(key) >= 0 || ID_KEY_RE.test(key) || ID_KEY_RE2.test(key);
  }
  function dropWalk(b, s, e, depth) {
    // 整条删除缓存标识 map 条目：字段不在，服务端只能全量下发（tv23）
    if (depth > 14 || e - s < 2) return null;
    const fs = parse(b, s, e);
    if (!fs || !fs.length) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.w !== 2 || x.e - x.vs < 2) continue;
      const kids = parse(b, x.vs, x.e);
      if (kids && kids.length) {
        const k1 = kids.find(z => z.f === 1 && z.w === 2);
        const hasV = kids.some(z => z.f === 2);
        if (k1 && hasV && kids.length <= 3) {
          const key = ascii(b, k1.vs, k1.e);
          if (isIdKey(key)) { edits.set(x, DROP); continue; }
        }
      }
      const r = dropWalk(b, x.vs, x.e, depth + 1);
      if (r) edits.set(x, lenField(x.f, r));
    }
    return rebuild(b, s, e, fs, edits);
  }
  function bustJson(b, out, s, e) {
    let n = 0;
    for (const key of ID_KEYS) {
      const nb = utf8('"' + key + '"');
      for (let p = s; (p = find(b, nb, p, e)) >= 0; p += nb.length) {
        let q = p + nb.length;
        while (q < e && (b[q] === 0x20 || b[q] === 0x3a)) q++;
        if (b[q] >= 0x30 && b[q] <= 0x39) { let r = q; while (r < e && b[r] >= 0x30 && b[r] <= 0x39) r++; scramble(out, q, r); n++; continue; }
        if (b[q] !== 0x22) continue;
        let r = q + 1;
        while (r < e && b[r] !== 0x22 && r - q <= 512) r++;
        if (r < e && b[r] === 0x22 && r > q + 1) { scramble(out, q + 1, r); n++; }
      }
    }
    return n;
  }
  function frameFunc(u8, hs, he) {
    const hd = parse(u8, hs, he), fn = hd && hd.find(x => x.f === 7 && x.w === 2);
    return fn ? ascii(u8, fn.vs, fn.e) : null;
  }
  function cleanFrame(u8, s, e) {
    if (e - s < 16 || u8[s] !== 0x09 || u8[s + 1] !== 0x30) return null;
    const total = u32(u8, s + 4), hl = (u8[s + 8] << 8) | u8[s + 9];
    if (total !== e - s || s + 16 + hl > e) return null;
    const rfunc = frameFunc(u8, s + 16, s + 16 + hl);
    if (rfunc && CORE_FUNC.test(rfunc)) return null;
    indexMarkers(u8, s + 16 + hl, e);
    const body = transform(u8, s + 16 + hl, e);
    if (!body) return null;
    const out = concat([u8.subarray(s, s + 16 + hl), body]);
    put32(out, 4, out.length);
    return out;
  }
  function onTrpcResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const fr = trpcFrame(u8);
    if (fr) {
      const out = cleanFrame(u8, 0, u8.length);
      return out ? (gz ? gzip(out) : out) : null;
    }
    const parts = [];
    let p = 0, changed = false;
    while (p + 16 <= u8.length && u8[p] === 0x09 && u8[p + 1] === 0x30) {
      const total = u32(u8, p + 4);
      if (total < 16 || p + total > u8.length) break;
      const c = cleanFrame(u8, p, p + total);
      parts.push(c || u8.subarray(p, p + total));
      if (c) changed = true;
      p += total;
    }
    if (p === u8.length && parts.length > 1) return changed ? (gz ? gzip(concat(parts)) : concat(parts)) : null;
    indexMarkers(u8, 0, u8.length);
    const body = has(null, 0, u8.length) ? transform(u8, 0, u8.length) : null;
    if (!body) return null;
    return gz ? gzip(body) : body;
  }
  function onTrpcRequest(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const fr = trpcFrame(u8);
    if (!fr) {
      const parts = [];
      let p = 0, changed = false;
      while (p + 16 <= u8.length && u8[p] === 0x09 && u8[p + 1] === 0x30) {
        const total = u32(u8, p + 4);
        if (total < 16 || p + total > u8.length) break;
        const c = onTrpcRequest(u8.slice(p, p + total));
        parts.push(c || u8.subarray(p, p + total));
        if (c) changed = true;
        p += total;
      }
      if (p === u8.length && parts.length > 1 && changed) return gz ? gzip(concat(parts)) : concat(parts);
      return null;
    }
    const func = frameFunc(u8, fr.hs, fr.he);
    if (!func) return null;
    if (isAdFunc(func)) {
      const nb = utf8(func.slice(func.lastIndexOf("/") + 1)), out = u8.slice();
      for (let p = fr.hs; (p = find(out, nb, p, fr.he)) >= 0; p += nb.length) out[p] = out[p] === 0x58 ? 0x59 : 0x58;
      return gz ? gzip(out) : out;
    }
    if (CORE_FUNC.test(func)) return null;
    if (!/(getMVLPage|getNaviPage|GetChannelList)/.test(func)) return null;
    // 个人页第二次回填根源之一: 只改第一个data_identifier时, 其余缓存标识仍命中, 服务端回增量/空, App渲染本地原始缓存页(广告全回)
    // 改全部data_identifier/cache标识值(同长), 逼每次全量下发经MITM常清
    const out = u8.slice();
    let changed = 0;
    for (const kn of ["data_identifier","cache_identifier","page_identifier","navi_identifier"]) {
      const key = utf8(kn);
      for (let kp = fr.he; (kp = find(out, key, kp, out.length)) >= 0; kp += key.length) {
        let q = kp + key.length;
        while (q < out.length && (out[q] < 48 || out[q] > 57) && q - kp < key.length + 24) q++;
        const st = q;
        while (q < out.length && out[q] >= 48 && out[q] <= 57) q++;
        if (q <= st) continue;
        const id = utf8(("0000000000000000000" + (Date.now() + changed * 7919)).slice(-(q - st)));
        if (id.length !== q - st) continue;
        out.set(id, st); changed++;
      }
    }
    if (!changed) return null;
    return gz ? gzip(out) : out;
  }

  function jHead(b, p) {
    const c = b[p];
    let tag = c >> 4;
    const t = c & 15;
    p++;
    if (tag === 15) tag = b[p++];
    VP = p;
    return [tag, t];
  }
  function jInt(b, p) {
    const h = jHead(b, p);
    p = VP;
    let v;
    if (h[1] === 12) v = 0;
    else if (h[1] === 0) { v = (b[p] << 24) >> 24; p += 1; }
    else if (h[1] === 1) { v = ((b[p] << 24) >> 16) | b[p + 1]; p += 2; }
    else if (h[1] === 2) { v = u32(b, p) | 0; p += 4; }
    else if (h[1] === 3) { v = u32(b, p) * 4294967296 + u32(b, p + 4); p += 8; }
    else throw new Error("jce int");
    VP = p;
    return v;
  }
  function jSkip(b, p, t, e) {
    let q;
    switch (t) {
      case 0: q = p + 1; break;
      case 1: q = p + 2; break;
      case 2: case 4: q = p + 4; break;
      case 3: case 5: q = p + 8; break;
      case 6: q = p + 1 + b[p]; break;
      case 7: q = p + 4 + u32(b, p); break;
      case 8: case 9: {
        const n = jInt(b, p) * (t === 8 ? 2 : 1);
        q = VP;
        if (n < 0) throw new Error("jce count");
        for (let i = 0; i < n; i++) { const h = jHead(b, q); q = jSkip(b, VP, h[1], e); }
        break;
      }
      case 10: {
        q = p;
        for (;;) {
          const h = jHead(b, q);
          q = VP;
          if (h[1] === 11) break;
          q = jSkip(b, q, h[1], e);
        }
        break;
      }
      case 11: case 12: q = p; break;
      case 13: {
        jHead(b, p);
        const n = jInt(b, VP);
        q = VP + n;
        break;
      }
      default: throw new Error("jce type " + t);
    }
    if (q > e) throw new Error("jce overflow");
    return q;
  }
  function jFields(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const h = jHead(b, p), vs = VP;
      if (h[1] === 11) throw new Error("jce end");
      const q = jSkip(b, vs, h[1], e);
      out.push({ tag: h[0], t: h[1], s: p, vs: vs, e: q });
      p = q;
    }
    if (p !== e) throw new Error("jce tail");
    return out;
  }
  function jHeadEnc(tag, t) { return tag < 15 ? [(tag << 4) | t] : [0xf0 | t, tag]; }
  function jIntEnc(tag, v) {
    if (v === 0) return new Uint8Array(jHeadEnc(tag, 12));
    if (v >= -128 && v <= 127) return new Uint8Array(jHeadEnc(tag, 0).concat([v & 255]));
    if (v >= -32768 && v <= 32767) return new Uint8Array(jHeadEnc(tag, 1).concat([(v >> 8) & 255, v & 255]));
    return new Uint8Array(jHeadEnc(tag, 2).concat([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
  }
  function jSimpleList(tag, d) { return concat([new Uint8Array(jHeadEnc(tag, 13).concat([0])), jIntEnc(0, d.length), d]); }
  function jStr(b, x) {
    if (x.t === 6) return ascii(b, x.vs + 1, x.e);
    if (x.t === 7) return ascii(b, x.vs + 4, x.e);
    return null;
  }
  function jRebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      parts.push(b.subarray(last, x.s));
      const r = edits.get(x);
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }
  function fixTeenConfig(b, s, e) {
    const fs = jFields(b, s, e);
    const code = fs.find(x => x.tag === 9);
    const sc = code ? jStr(b, code) : null;
    if (!sc || !/^[0-9A-F]{32,}$/.test(sc)) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.tag === 4 && x.t !== 12) edits.set(x, jIntEnc(4, 0));
      if ((x.tag === 6 || x.tag === 10) && x.t === 10) edits.set(x, DROP);
    }
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPlayTips(b, s, e) {
    const fs = jFields(b, s, e), m = fs.find(x => x.tag === 1 && x.t === 8);
    if (!m) return null;
    const n = jInt(b, m.vs);
    let q = VP;
    const keep = [];
    let dropped = 0;
    for (let i = 0; i < n; i++) {
      const st = q;
      const hk = jHead(b, q), kvs = VP, ke = jSkip(b, kvs, hk[1], e);
      const key = jStr(b, { t: hk[1], vs: kvs, e: ke });
      const hv = jHead(b, ke), ve = jSkip(b, VP, hv[1], e);
      if (key === "4_operator_info") dropped++;
      else keep.push(b.subarray(st, ve));
      q = ve;
    }
    if (q !== m.e || !dropped) return null;
    const enc = concat([new Uint8Array(jHeadEnc(1, 8)), jIntEnc(0, keep.length)].concat(keep));
    const edits = new Map();
    edits.set(m, enc);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixRollAds(b, s, e) {
    const fs = jFields(b, s, e), l = fs.find(x => x.tag === 2 && x.t === 9);
    if (!l || jInt(b, l.vs) <= 0 || find(b, utf8("livemsg"), l.vs, l.e) < 0) return null;
    const edits = new Map();
    edits.set(l, concat([new Uint8Array(jHeadEnc(2, 9)), jIntEnc(0, 0)]));
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPauseAd(b, s, e) {
    const fs = jFields(b, s, e), w = fs.find(x => x.tag === 1 && x.t === 10);
    if (!w || b[w.e - 1] !== 0x0b) return null;
    const ws = jFields(b, w.vs, w.e - 1), l = ws.find(x => x.tag === 1 && x.t === 13);
    if (!l) return null;
    jHead(b, l.vs);
    const n = jInt(b, VP), ds = VP;
    if (ds + n !== l.e) return null;
    const inner = jFields(b, ds, l.e), list = inner.find(x => x.tag === 0 && x.t === 9);
    if (!list || jInt(b, list.vs) <= 0 || find(b, utf8("livemsg"), list.vs, list.e) < 0) return null;
    const le = new Map();
    le.set(l, jSimpleList(1, concat([new Uint8Array(jHeadEnc(0, 9)), jIntEnc(0, 0)])));
    const nw = concat([b.subarray(w.s, w.vs), jRebuild(b, w.vs, w.e - 1, ws, le), new Uint8Array([0x0b])]);
    const edits = new Map();
    edits.set(w, nw);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixSplash(b, s, e) {
    if (find(b, utf8("ad_splash"), s, e) < 0 && find(b, utf8("SpaServerData"), s, e) < 0) return null;
    const fs = jFields(b, s, e), edits = new Map();
    for (const x of fs) if ((x.tag === 2 || x.tag === 3 || x.tag === 4) && x.t === 9 && jInt(b, x.vs) > 0) edits.set(x, concat([new Uint8Array(jHeadEnc(x.tag, 9)), jIntEnc(0, 0)]));
    return edits.size ? jRebuild(b, s, e, fs, edits) : null;
  }
  function fixAdConfig(b, s, e) {
    const fs = jFields(b, s, e), edits = new Map();
    for (const x of fs) {
      if (x.tag !== 1 || (x.t !== 7 && x.t !== 6)) continue;
      const js = text(b, x.vs + (x.t === 7 ? 4 : 1), x.e);
      if (!js || js.indexOf("splashAdClose") < 0) continue;
      let o;
      try { o = JSON.parse(js); } catch (err) { continue; }
      const sc = o && o.splashConfig;
      if (!sc || typeof sc !== "object") continue;
      if (sc.splashAdClose === true && sc.enableHotLaunchSplashAd === false) continue;
      sc.splashAdClose = true;
      sc.enableHotLaunchSplashAd = false;
      const nb = utf8(JSON.stringify(o)), lb = new Uint8Array(4);
      put32(lb, 0, nb.length);
      edits.set(x, concat([new Uint8Array(jHeadEnc(1, 7)), lb, nb]));
    }
    return edits.size ? jRebuild(b, s, e, fs, edits) : null;
  }
  function onJce(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    let fix = cmd === JCE_TEEN_CONFIG ? fixTeenConfig : cmd === JCE_PLAY_TIPS ? fixPlayTips : JCE_ROLL_ADS.indexOf(cmd) >= 0 ? fixRollAds : cmd === JCE_PAUSE_AD ? fixPauseAd : cmd === JCE_SPLASH ? fixSplash : cmd === JCE_AD_CONFIG ? fixAdConfig : null;
    if (!fix) return null;
    const gz = find(b, new Uint8Array([0x1f, 0x8b, 0x08]), 60, Math.min(n, 140));
    if (gz < 4) return null;
    const inner = gunzip(b.subarray(gz, n - 1));
    const m = inner.length;
    if (u32(b, gz - 4) !== m || m < 18 || inner[0] !== 0x26 || u32(inner, 1) !== m || inner[m - 1] !== 0x28) return null;
    const top = jFields(inner, 16, m - 1), body = top.find(x => x.tag === 1 && x.t === 13);
    if (!body) return null;
    jHead(inner, body.vs);
    const bl = jInt(inner, VP), bs = VP;
    if (bs + bl !== body.e) return null;
    const nb = fix(inner, bs, bs + bl);
    if (!nb) return null;
    const ni = concat([inner.subarray(0, body.s), jSimpleList(1, nb), inner.subarray(body.e, m)]);
    put32(ni, 1, ni.length);
    const head = b.slice(0, gz);
    put32(head, gz - 4, ni.length);
    const out = concat([head, gzip(ni), new Uint8Array([0x03])]);
    put32(out, 1, out.length);
    return out;
  }

  const SIMPLE_KEY = "simple_mode_config";
  function patchSimpleMode(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const fc = o.feature_config && typeof o.feature_config === "object" ? o.feature_config : {};
    if (o.enable === 1 && o.setting_enable === 1 && fc.enable === 1 && fc.tab_bar_cut_enable === 1 && fc.tab_bar_cut_whitelist === TAB_CUT_WHITELIST) return null;
    fc.enable = 1;
    fc.tab_bar_cut_enable = 1;
    fc.tab_bar_cut_whitelist = TAB_CUT_WHITELIST;
    const lc = o.launch_config && typeof o.launch_config === "object" ? o.launch_config : {};
    lc.enable = 1; lc.delay_create_tab_enable = 1;
    if (typeof lc.delay_create_tab_whitelist !== "string") lc.delay_create_tab_whitelist = "";
    o.enable = 1;
    o.setting_enable = 1;
    o.launch_config = lc;
    o.feature_config = fc;
    return JSON.stringify(o);
  }

  function simpleModeJson() {
    return JSON.stringify({ enable: 1, setting_enable: 1, launch_config: { enable: 1, delay_create_tab_enable: 1, delay_create_tab_whitelist: "" }, feature_config: { enable: 1, tab_bar_cut_enable: 1, tab_bar_cut_whitelist: TAB_CUT_WHITELIST } });
  }
  function simpleModeEntry() {
    const v = concat([lenField(1, utf8(simpleModeJson())), ev(16), ev(11276), lenField(4, utf8(SIMPLE_KEY))]);
    return concat([lenField(1, utf8(SIMPLE_KEY)), lenField(2, v)]);
  }
  function patchNoQuic(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    const q = o && o.quic;
    if (!q || typeof q !== "object" || (q.enabled === false && q.allPbReqEnabled === false && q.allJceReqEnabled === false)) return null;
    q.enabled = false;
    q.allPbReqEnabled = false;
    q.allJceReqEnabled = false;
    return JSON.stringify(o);
  }
  function patchNoPreResolve(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o) || (o.enablePreResolve === false && o.enableNac === false && o.enableHdns === false)) return null;
    o.enablePreResolve = false;
    o.enableNac = false;
    o.enableHdns = false;
    return JSON.stringify(o);
  }
   const AB_PATCH = { simple_mode_config: patchSimpleMode, ios_nx_netframework_compatible: patchNoQuic, ios_nx_netframework_compatible_bbtf: patchNoQuic, network_resolve_config: patchNoPreResolve };
  const AB_NEEDLES = [utf8(SIMPLE_KEY), utf8("ios_nx_netframework_compatible"), utf8("network_resolve_config")];
  function onAbConfig(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const top = parse(u8, 0, u8.length);
    if (!top) return null;
    const edits = new Map();
    let found = false;
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2 || !AB_NEEDLES.some(kb => find(u8, kb, x.vs, x.e) >= 0)) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key || !Object.prototype.hasOwnProperty.call(AB_PATCH, key)) continue;
      const vf = parse(u8, v.vs, v.e), j = vf && vf.find(z => z.f === 1 && z.w === 2);
      if (!j) continue;
      if (key === SIMPLE_KEY) found = true;
      const js = text(u8, j.vs, j.e), nj = js ? AB_PATCH[key](js) : null;
      if (!nj) continue;
      const vm = new Map();
      vm.set(j, lenField(1, utf8(nj)));
      const nv = rebuild(u8, v.vs, v.e, vf, vm);
      const em = new Map();
      em.set(v, lenField(2, nv));
      edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
    }
    let out = rebuild(u8, 0, u8.length, top, edits);
    if (!out && !found && top.some(x => x.f === 1 && x.w === 0 && x.v === 100) && top.some(x => x.f === 3 && x.w === 2)) out = concat([u8, lenField(3, simpleModeEntry())]);
    if (!out) return null;
    return gz ? gzip(out) : out;
  }


  // GetTabToggle开屏开关(抓包97实证: field3 map, value.f2 varint, 2=开1=关推断)
  const TOGGLE_SET = { iqad_splash_forbid_splash: 2, iqad_splash_hot_splash_show_when_enter_foreground: 1, iqad_splash_pb_request_force_quic: 1, iqad_splash_use_pb_quic_default_ip: 1, iqad_splash_pb_quic_use_cached_ip: 1, iqad_splash_enable_preload_splash_container_view: 1, iqad_splash_enable_quic_preconnect: 1 };
  function onTabToggle(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const top = parse(u8, 0, u8.length);
    if (!top) return null;
    const edits = new Map();
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key || !Object.prototype.hasOwnProperty.call(TOGGLE_SET, key)) continue;
      const vf = parse(u8, v.vs, v.e), val = vf && vf.find(z => z.f === 2 && z.w === 0);
      if (!val || val.v === TOGGLE_SET[key]) continue;
      const vm = new Map();
      vm.set(val, concat([ev(16), ev(TOGGLE_SET[key])]));
      const nv = rebuild(u8, v.vs, v.e, vf, vm);
      const em = new Map();
      em.set(v, lenField(2, nv));
      edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
    }
    const out = rebuild(u8, 0, u8.length, top, edits);
    if (!out) return null;
    return gz ? gzip(out) : out;
  }
  function isGz(b) { return b && b.length > 2 && b[0] === 0x1f && b[1] === 0x8b; }
  function fixHeaders(orig, bodyLen, gzBody) {
    const h = Object.assign({}, orig || {});
    for (const k of Object.keys(h)) if (/^(if-none-match|if-modified-since|if-match|if-unmodified-since|content-length|content-encoding|etag|last-modified|age|alt-svc)$/i.test(k)) delete h[k];
    h["Content-Length"] = String(bodyLen);
    if (gzBody) h["Content-Encoding"] = "gzip";
    return h;
  }
  function stripAltSvc(orig) {
    const h = Object.assign({}, orig || {});
    let ch = false;
    for (const k of Object.keys(h)) if (/^alt-svc$/i.test(k)) { delete h[k]; ch = true; }
    return ch ? h : null;
  }
  function main() {
    const url = $request.url || "", host = (url.split("/")[2] || "").split(":")[0];
    const isResp = typeof $response !== "undefined" && $response !== null;
    try {
      if (!isResp) {
        const b = ((host === "i.video.qq.com" || host === "pre.video.qq.com")) ? toU8($request.bodyBytes) : null;
        const r = b && b.length ? onTrpcRequest(b) : null;
        // 防缓存: 页面类请求剥校验器+no-cache, 逼服务端全量下发, 杜绝304脏缓存回填轮播/个人广告(登录后回填根源之一)
        const h = Object.assign({}, $request.headers || {});
        let hch = false;
        for (const k of Object.keys(h)) if (/^(if-none-match|if-modified-since|if-match|if-unmodified-since)$/i.test(k)) { delete h[k]; hch = true; }
        if ((host === "i.video.qq.com" || host === "pre.video.qq.com")) { h["Cache-Control"] = "no-cache"; hch = true; }
        if (r && hch) $done({ bodyBytes: toBuf(r), headers: h });
        else if (r) $done({ bodyBytes: toBuf(r) });
        else if (hch) $done({ headers: h });
        else $done({});
        return;
      }
      const b = toU8($response.bodyBytes);
      let r = null;
      if (b && b.length) {
        if ((host === "i.video.qq.com" || host === "pre.video.qq.com")) r = onTrpcResponse(b);
        else if (host === "iacc.qq.com") r = onJce(b);
        else if ((host === "config.ab.qq.com" || host === "tab.video.qq.com" || host === "tconfig.ab.qq.com") && url.split("?")[0].endsWith("/tab/GetTabRemoteConfig")) r = onAbConfig(b);
        else if ((host === "config.ab.qq.com" || host === "tab.video.qq.com" || host === "tconfig.ab.qq.com") && url.split("?")[0].endsWith("/tab/GetTabToggle")) r = onTabToggle(b);
      }
      if (r) {
        // 第二次回填主根源: 此前只回body, 响应alt-svc:quic原样下发, App学到QUIC端点后i.video走UDP绕MITM, 原始页广告全回(底栏config.ab走TCP故三格生效)
        // 回头时剥alt-svc/etag+no-store且Content-Length/Encoding与实际body一致, 防学QUIC+防HTTP缓存
        const h = fixHeaders($response.headers, r.length, isGz(r));
        h["Cache-Control"] = "no-store";
        $done({ bodyBytes: toBuf(r), headers: h });
      } else {
        const h = stripAltSvc($response.headers);
        if (h) { h["Cache-Control"] = "no-store"; $done({ headers: h }); }
        else $done({});
      }
    } catch (e) {
      console.log("txfresh: " + e);
      $done({});
    }
  }
  main();
})();

})($request, typeof $response === "undefined" ? undefined : $response, $done);
