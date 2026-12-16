// txclean-v20261216-ref11 龍爺要求所有广告入口全屏蔽且不影响使用:广告域名全拦(gdt/dp3/mdt/mazu/pgdt/gdtimg/sdk.e等,见插件[Rule])+请求侧广告函数全拦(splash/popup/dialog/pendant/touchpoint/promotion/reward_ad/vip_ad/banner/carousel/slot/feed/search/download/personal广告/ad_ssp/advert等)+响应侧强信号扩(广告+行动词/is_ad/ad_type/sponsored/promotional/creative+landing)+JSON广告对象扩判;核心护栏:login/pay/order/playinfo/videoinfo/getNaviPage/GetTabList不拦,播放/登录/搜索/下滑/历史/下载保留
// Loon 兼容层 + 原样拼接 ZenmoFeiShi/Qx Txvideoad.js(QX 专用)
// 映射:bodyBytes ↔ binary_body_mode 下的 Uint8Array body
(function ($loonRequest, $loonResponse, $loonDone) {
var $request = Object.assign({}, $loonRequest, { bodyBytes: $loonRequest.body });
var $response = typeof $loonResponse === "object" && $loonResponse ? Object.assign({}, $loonResponse, { bodyBytes: $loonResponse.body }) : undefined;
var $done = function (r) {
  $loonDone(r && r.bodyBytes ? { body: new Uint8Array(r.bodyBytes) } : r);
};
(() => {
  const TAB_DROP_KEYS = ["smallvideo_entrance", "goods_entrance"];
  const TAB_DROP_TITLES = ["短剧", "好物"];
  const TAB_CUT_WHITELIST = "0;2;4";
  const AD_ANY = ["AdResponseInfo", "InnerAdPromotionEventList", "InnerAdCommonPromotionEventActivityList", "LoadingConfig", "PreloadResourceInfo", "AdFeedInfo"];
  const DROP_MODULES = ["user_center_more_function"];
  const FEED_MODULE_TAGS = ["waterfall_feeds_module_mergeid"];
  const OP_TITLES = ["金币中心", "游戏福利", "GOODS商城", "免费领绿钻", "免费领会员", "摸鱼免费玩", "个性装扮", "体育VIP", "JUMP卡上新", "优惠宽带送VIP", "更多", "我的金币", "我的游戏", "草场地订单", "草场地", "我的资产", "免流量领会员", "领权益送会员", "我的钱包", "福利中心", "任务中心", "活动中心", "游戏中心", "积分商城", "金币商城", "我的权益", "权益中心", "领金币", "赚金币", "领绿钻", "我的装扮", "装扮商城", "会员购", "领权益"];
  const KEEP_TITLES = ["观看历史", "预约/加追", "预约/收藏", "订单资产", "专属客服", "视频VIP", "帮助反馈", "帮助与反馈", "查看全部", "查看收藏更新", "订单/积分/钻石", "查看登录设备", "查看收藏内容", "查看积分/钻石"];
  let IN_PC = false;
  const AD_MODULE_IDS = ["outerPaster"];
  const POPUP_RE = /(popup|dialog|pendant|float_window|floatwindow|splash|highlight_popup|kandian)/i;
  const MARKERS = ["AdFeedInfo", "AdResponseInfo", "InnerAd", "LoadingConfig", "PreloadResourceInfo", "GetTabListRsp", "_ad", "teenager_popup_ctrl", "pb.AdFeed", "popup", "Popup", "dialog", "Dialog", "pendant", "float_window", "splash", "Splash", "看点", "点击查看更多", "了解详情", "广告创意", "广告", "ad_info", "is_ad", "ad_type", "advertiser", "feed_ad", "banner_ad", "AdFeed", "advert", "ad_label", "ad_mark", "adMark", "sponsored", "creative_id", "creative_info", "advertiser_id", "landing_url", "landing_page", "promotion_info", "ad_click", "is_advertisement", "slot_id", "ad_slot", "carousel_ad", "bannerAd", "feedAd", "ad_ssp", "reward_ad", "vip_ad", "promotional", "promotion", "sponsored_content", "carousel", "banner", "pre_roll", "mid_roll", "pause_ad", "roll_ad", "ad_service", "adservice", "gdt.qq.com", "pgdt", "立即下载", "立即查看", "马上下载", "查看详情", "touchpoint", "highlight", "adInfo", "adType", "isAd", "advertiserId", "creativeId", "landingUrl", "landingPage", "slotId", "adSlot", "adClick", "sponsoredContent", "isAdvertisement", "adLabel", "carouselAd", "adData", "adList", "ad_id", "adId", "click_url", "clickUrl", "jump_url", "jumpUrl"].concat(DROP_MODULES).concat(OP_TITLES);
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
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdData"
  ];
  const JCE_TEEN_CONFIG = 89738;
  const JCE_PLAY_TIPS = 126577;
  const JCE_ROLL_ADS = [129278, 130273];
  const JCE_PAUSE_AD = 129196;
  const JCE_SPLASH = 129279;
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
      } else if (w === 3) {
        // group: scan to matching end-group tag
        let depth = 1, q = p, ok = false;
        while (q < e) {
          const kk = rv(b, q, e);
          if (kk < 8) break;
          q = VP;
          const ww = kk % 8;
          if (ww === 3) depth++;
          else if (ww === 4) { if (--depth === 0) { ok = true; break; } }
          else if (ww === 0) { if (rv(b, q, e) < 0) break; q = VP; }
          else if (ww === 1 || ww === 5) q += ww === 1 ? 8 : 4;
          else if (ww === 2) { const ll = rv(b, q, e); if (ll < 0) break; q = VP + ll; }
          else break;
          if (q > e) break;
        }
        if (!ok) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: q });
        p = q;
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
  // 57.64KB大包下发过整列仍在:标题可能以\uXXXX转义/百分号编码/HTML实体下发,
  // 原始UTF-8搜索全漏,判定与清理都触发不了。补编码形检测。
  const ENC_CACHE = {};
  function encForms(t) {
    if (ENC_CACHE[t]) return ENC_CACHE[t];
    let u = "", pc = "", en = "";
    for (const ch of t) {
      const c = ch.codePointAt(0);
      if (c > 127) { u += "\\u" + c.toString(16).padStart(4, "0"); en += "&#" + c + ";"; }
      else u += ch, en += ch;
    }
    pc = encodeURIComponent(t);
    return ENC_CACHE[t] = [u, u.toUpperCase().replace("\\U", "\\u"), pc, pc.toLowerCase(), en];
  }
  function hasEnc(b, t, s, e) {
    for (const f of encForms(t)) if (find(b, utf8(f), s, e) >= 0) return true;
    return false;
  }
  function hasTitle(b, t, s, e) { return has(t, s, e) || hasEnc(b, t, s, e); }
  function opCount(b, s, e) { return OP_TITLES.filter(t => hasTitle(b, t, s, e)).length; }
  function anyOp(b, s, e) { return OP_TITLES.some(t => hasTitle(b, t, s, e)); }
  function anyKeep(b, s, e) { return KEEP_TITLES.some(t => hasTitle(b, t, s, e) || find(b, utf8(t), s, e) >= 0); }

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
  function exactAdLabel(b, s, e, depth) {
    const ks = parse(b, s, e); if (!ks) return false;
    for (const k of ks) {
      if (k.w !== 2) continue;
      const t = text(b, k.vs, k.e);
      if (t === "广告" || t === "广告·" || /^广告[·・|]/.test(t || "")) return true;
      if (depth > 0 && k.e - k.vs > 8 && exactAdLabel(b, k.vs, k.e, depth - 1)) return true;
    }
    return false;
  }
  function isAdElement(b, x, kids) {
    for (const k of kids) {
      if (k.w !== 2 || (k.f !== 1 && k.f !== 2 && k.f !== 10)) continue;
      if (k.f === 10 && has("AdFeedInfo", k.vs, k.e) && wrapsAny(b, k)) return true;
      const t = anyName(b, k.vs, k.e);
      if (t && (AD_ANY.indexOf(t) >= 0 || /(?:^|[^a-z])Ad(?:[^a-z]|$)|Advert|FeedAd|BannerAd|CarouselAd/.test(t))) return true;
    }
    const f1 = kids.find(k => k.f === 1 && k.w === 2), f2 = kids.find(k => k.f === 2 && k.w === 2);
    if (f1 && f2 && f2.e - f2.vs > 3 && f2.e - f2.vs < 64) {
      const t = ascii(b, f2.vs, f2.e), id = ascii(b, f1.vs, f1.e);
      if (t && DROP_MODULES.indexOf(t) >= 0) return true;
      if (id && DROP_MODULES.indexOf(id) >= 0) return true;
      if (t && /^[a-z0-9_]+$/.test(t) && /(^ad_|_ad_|_ad$|feed_ad|banner_ad|carousel_ad|advert)/.test(t)) return true;
    }
    if (f1 && f2) {
      const t2 = ascii(b, f2.vs, f2.e), id2 = ascii(b, f1.vs, f1.e);
      if ((t2 && DROP_MODULES.some(m => t2.indexOf(m) >= 0)) || (id2 && DROP_MODULES.some(m => id2.indexOf(m) >= 0))) return true;
      const hasKeep2 = KEEP_TITLES.some(t => find(b, utf8(t), x.vs, x.e) >= 0);
      if (!hasKeep2 && ((t2 && POPUP_RE.test(t2)) || (id2 && POPUP_RE.test(id2)))) return true;
      if (id2 && /^(?:ad_block_\d+|mod_adfeed)$/.test(id2) && has("AdFeedInfo", x.vs, x.e)) return true;
    }
    const f6 = kids.find(k => k.f === 6 && k.w === 2);
    if (f6 && FEED_MODULE_TAGS.indexOf(ascii(b, f6.vs, f6.e)) >= 0 && has("AdFeedInfo", x.vs, x.e) && adOnlyAtPath(b, kids)) return true;
    // 首页/各频道信息流广告卡与顶部轮播广告:内嵌在feed响应里,
    // 强信号组合判定,限元素大小避免误删含正常内容的父模块(父模块靠递归清子卡)
    // feed8:含JSON子字段的广告卡此前被排除整卡漏清;强信号卡级判定不再排除JSON子字段,
    // 父模块靠大小上限+保留标题护住,递归清子卡。顶部轮播广告无点击查看更多组合,
    // 靠ad_info/advertiser/sponsored/ad_label等强信号单独判定。
    const freq = {}; let maxRep = 0;
    for (const k of kids) if (k.w === 2) { freq[k.f] = (freq[k.f] || 0) + 1; if (freq[k.f] > maxRep) maxRep = freq[k.f]; }
    const cardKids = kids.filter(k => k.f === 1 && k.w === 2 && (() => { const kk = parse(b, k.vs, k.e); return kk && kk.some(z => z.f === 2 && z.w === 2 && ascii(b, z.vs, z.e)); })());
    if (x.e - x.vs < 300000 && maxRep < 3) {
      const keepF = anyKeep(b, x.vs, x.e);
      if (!keepF && cardKids.length < 4 && exactAdLabel(b, x.vs, x.e, 3)) return true;
      if (!keepF && has("点击查看更多", x.vs, x.e) && has("了解详情", x.vs, x.e)) return true;
      if (!keepF && has("广告创意", x.vs, x.e)) return true;
      if (!keepF && has("pb.AdFeed", x.vs, x.e)) return true;
      if (!keepF && x.e - x.vs < 60000 && (has("ad_info", x.vs, x.e) || has("advertiser", x.vs, x.e) || has("sponsored", x.vs, x.e) || has("ad_label", x.vs, x.e) || has("ad_mark", x.vs, x.e) || has("is_advertisement", x.vs, x.e))) return true;
      if (!keepF && x.e - x.vs < 30000 && has("AdFeedInfo", x.vs, x.e)) return true;
      if (!keepF && has("creative_id", x.vs, x.e) && (has("landing_url", x.vs, x.e) || has("landing_page", x.vs, x.e) || has("ad_click", x.vs, x.e))) return true;
      if (!keepF && has("广告", x.vs, x.e) && (has("了解详情", x.vs, x.e) || has("点击查看更多", x.vs, x.e) || has("立即下载", x.vs, x.e) || has("立即查看", x.vs, x.e) || has("马上下载", x.vs, x.e))) return true;
      if (!keepF && x.e - x.vs < 60000 && (has("is_ad", x.vs, x.e) || has("sponsored_content", x.vs, x.e) || has("promotional", x.vs, x.e) || has("ad_ssp", x.vs, x.e) || has("gdt.qq.com", x.vs, x.e) || has("pgdt", x.vs, x.e))) return true;
      if (!keepF && has("ad_type", x.vs, x.e) && (has("slot_id", x.vs, x.e) || has("ad_slot", x.vs, x.e) || has("creative_id", x.vs, x.e) || has("advertiser", x.vs, x.e))) return true;
      // carousel10:顶部轮播广告slide常只有广告标记+驼峰字段(adInfo/isAd/creativeId等),
      // 且slide内嵌多卡/体积大,旧cardKids<2与蛇形信号双漏。驼峰强信号+广告标记判定slide级删除。
      if (!keepF && cardKids.length < 4 && has("广告", x.vs, x.e) && (has("adInfo", x.vs, x.e) || has("isAd", x.vs, x.e) || has("adType", x.vs, x.e) || has("creativeId", x.vs, x.e) || has("advertiserId", x.vs, x.e) || has("slotId", x.vs, x.e) || has("adLabel", x.vs, x.e) || has("carouselAd", x.vs, x.e) || has("landingUrl", x.vs, x.e) || has("ad_id", x.vs, x.e) || has("adId", x.vs, x.e))) return true;
      if (!keepF && cardKids.length < 4 && x.e - x.vs < 120000 && (has("adInfo", x.vs, x.e) || has("isAdvertisement", x.vs, x.e) || has("sponsoredContent", x.vs, x.e) || has("carouselAd", x.vs, x.e))) return true;
      if (!keepF && cardKids.length < 4 && has("creativeId", x.vs, x.e) && (has("landingUrl", x.vs, x.e) || has("landingPage", x.vs, x.e) || has("adClick", x.vs, x.e) || has("clickUrl", x.vs, x.e))) return true;
      if (!keepF && x.e - x.vs < 60000 && (has("popup", x.vs, x.e) || has("Popup", x.vs, x.e) || has("pendant", x.vs, x.e) || has("float_window", x.vs, x.e)) && (has("看点", x.vs, x.e) || has("dialog", x.vs, x.e) || has("广告", x.vs, x.e))) return true;
    }
    if (IN_PC) {
      const hasKeep = anyKeep(b, x.vs, x.e);
      if (!hasKeep && has("pb.AdFeed", x.vs, x.e)) return true;
      if (!hasKeep && anyOp(b, x.vs, x.e)) return true;
    }
    if ((!f1 || f1.e === f1.vs || AD_MODULE_IDS.indexOf(ascii(b, f1.vs, f1.e)) >= 0) && has("AdFeedInfo", x.vs, x.e) && adAtPath(b, kids)) return true;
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

  function jsonCleanVal(v) {
    if (Array.isArray(v)) {
      let changed = false;
      const out = [];
      for (const it of v) {
        let str = JSON.stringify(it) || "";
        try { str += decodeURIComponent(str); } catch (e) {}
        const hasAd = (str.indexOf("点击查看更多") >= 0 && str.indexOf("了解详情") >= 0) || str.indexOf("广告创意") >= 0 || (str.indexOf("广告") >= 0 && (str.indexOf("了解详情") >= 0 || str.indexOf("立即下载") >= 0 || str.indexOf("立即查看") >= 0)) || /"is_ad"\s*:\s*(1|true)/.test(str) || str.indexOf("\"ad_info\"") >= 0 || str.indexOf("pb.AdFeed") >= 0 || str.indexOf("\"advertiser\"") >= 0 || str.indexOf("\"sponsored\"") >= 0 || str.indexOf("\"ad_label\"") >= 0 || /"is_advertisement"\s*:\s*(1|true)/.test(str) || str.indexOf("\"sponsored_content\"") >= 0 || str.indexOf("\"promotional\"") >= 0 || str.indexOf("ad_ssp") >= 0 || str.indexOf("gdt.qq.com") >= 0 || str.indexOf("\"adInfo\"") >= 0 || /"isAd"\s*:\s*(1|true)/.test(str) || str.indexOf("\"carouselAd\"") >= 0 || str.indexOf("\"adLabel\"") >= 0 || (str.indexOf("广告") >= 0 && (str.indexOf("creativeId") >= 0 || str.indexOf("advertiserId") >= 0 || str.indexOf("adType") >= 0)) || (str.indexOf("\"creative_id\"") >= 0 && (str.indexOf("landing") >= 0 || str.indexOf("ad_click") >= 0));
        const hasOp = hasAd || OP_TITLES.some(t => str.indexOf(t) >= 0) || str.indexOf("user_center_more_function") >= 0 || str.indexOf("pb.AdFeed") >= 0 || /"[^"]*(popup|dialog|pendant|float_window|splash|kandian)[^"]*"\s*:/i.test(str) || (str.indexOf("看点") >= 0 && /popup|dialog|float/i.test(str));
        const hasKeep = KEEP_TITLES.some(t => str.indexOf(t) >= 0);
        if (hasOp && !hasKeep && str.length < 20000) { changed = true; continue; }
        const r = jsonCleanVal(it);
        if (r.changed) changed = true;
        out.push(r.v);
      }
      return { v: out, changed: changed };
    }
    if (v && typeof v === "object") {
      // JSON单对象本身是广告(轮播/卡片以对象下发)时自删为空对象,此前只删数组元素
      const self = JSON.stringify(v) || "";
      const directAd = v.isAd === 1 || v.isAd === true || v.isAdvertisement === 1 || v.isAdvertisement === true || "adInfo" in v || "adLabel" in v || "carouselAd" in v || "sponsoredContent" in v || ("creativeId" in v && ("landingUrl" in v || "landingPage" in v || "adClick" in v)) || ("adType" in v && ("slotId" in v || "adSlot" in v || "creativeId" in v)) || v.is_ad === 1 || v.is_ad === true || v.is_advertisement === 1 || v.is_advertisement === true || "ad_info" in v || "advertiser" in v || "ad_label" in v || "sponsored_content" in v || v.sponsored === 1 || v.sponsored === true || v.promotional === 1 || v.promotional === true || ("creative_id" in v && ("landing_url" in v || "landing_page" in v || "ad_click" in v)) || ("ad_type" in v && ("slot_id" in v || "ad_slot" in v || "creative_id" in v));
      if (directAd && self.length < 60000 && !KEEP_TITLES.some(t => self.indexOf(t) >= 0)) return { v: {}, changed: true };
      let changed = false;
      const out = {};
      for (const k of Object.keys(v)) {
        const r = jsonCleanVal(v[k]);
        if (r.changed) changed = true;
        out[k] = r.v;
      }
      return { v: out, changed: changed };
    }
    return { v: v, changed: false };
  }
  function jsonFieldClean(b, x) {
    if (x.e - x.vs < 20 || x.e - x.vs > 2000000) return null;
    let vs = x.vs;
    while (vs < x.e && (b[vs] === 0x20 || b[vs] === 0x09 || b[vs] === 0x0a || b[vs] === 0x0d)) vs++;
    const c = b[vs];
    if (c !== 0x7b && c !== 0x5b) return null;
    if (!IN_PC && !has("点击查看更多", x.vs, x.e) && !has("广告创意", x.vs, x.e) && !has("广告", x.vs, x.e) && !has("is_ad", x.vs, x.e) && !has("ad_info", x.vs, x.e) && !has("advertiser", x.vs, x.e) && !has("sponsored", x.vs, x.e) && !has("ad_label", x.vs, x.e) && !has("popup", x.vs, x.e) && !has("Popup", x.vs, x.e) && !has("dialog", x.vs, x.e) && !has("pendant", x.vs, x.e) && !has("float_window", x.vs, x.e) && !has("看点", x.vs, x.e) && !has("promotional", x.vs, x.e) && !has("ad_ssp", x.vs, x.e) && !has("creative_id", x.vs, x.e)) return null;
    if (IN_PC && !anyOp(b, x.vs, x.e) && !has("user_center_more_function", x.vs, x.e) && !has("pb.AdFeed", x.vs, x.e) && !has("popup", x.vs, x.e) && !has("is_ad", x.vs, x.e) && !has("ad_info", x.vs, x.e) && !has("advertiser", x.vs, x.e) && !has("广告", x.vs, x.e) && !has("creative_id", x.vs, x.e) && !has("sponsored", x.vs, x.e)) return null;
    const js = text(b, x.vs, x.e);
    if (!js) return null;
    let o;
    try { o = JSON.parse(js); } catch (e) { return null; }
    const r = jsonCleanVal(o);
    if (!r.changed) return null;
    return lenField(x.f, utf8(JSON.stringify(r.v)));
  }
  function clean(b, s, e, depth) {
    if (depth > 48 || (!has(null, s, e) && !anyOp(b, s, e))) return null;
    const fs = parse(b, s, e);
    if (!fs) {
      // 结构变体解析不通时,整段若是JSON(含转义标题)走JSON清理兜底
      if (IN_PC && anyOp(b, s, e)) {
        const jf = jsonFieldClean(b, { f: 1, vs: s, e: e });
        if (jf) {
          const l = rv(jf, 1, jf.length);
          if (l >= 0) return jf.subarray(VP, VP + l);
        }
      }
      return null;
    }
    const edits = new Map();
    for (const x of fs) {
      if (x.w !== 2 || x.e - x.vs < 2 || (!has(null, x.vs, x.e) && !anyOp(b, x.vs, x.e))) continue;
      const jf = jsonFieldClean(b, x);
      if (jf) { edits.set(x, jf); continue; }
      const kids = parse(b, x.vs, x.e);
      if (!kids || !kids.length) {
        if (IN_PC && x.e - x.vs < 200000 && anyOp(b, x.vs, x.e) && !anyKeep(b, x.vs, x.e)) edits.set(x, DROP);
        continue;
      }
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
    IN_PC = find(b, PC_PAGE, s, e) >= 0 || find(b, utf8("personal_center"), s, e) >= 0 || find(b, utf8("user_center"), s, e) >= 0 || find(b, utf8("user_center_more_function"), s, e) >= 0 || opCount(b, s, e) >= 3;
    if (find(b, PC_PAGE, s, e) >= 0) {
      const f5 = top.find(x => x.f === 5 && x.w === 2 && find(b, PC_PAGE, x.vs, x.e) >= 0);
      if (f5) {
        const edits = new Map();
        for (const x of top) if (x.w === 2 && x !== f5 && find(b, AD_FEED, x.vs, x.e) >= 0) edits.set(x, DROP);
        const mid = edits.size ? rebuild(b, s, e, top, edits) : null;
        if (mid) {
          indexMarkers(mid, 0, mid.length);
          return clean(mid, 0, mid.length, 0) || mid;
        }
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
  function onTrpcResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    // feed8:多帧拼接时trpcFrame要求total==全长而失败,旧逻辑只认个人中心直接放行,
    // 各频道feed广告整包漏清。逐帧切分清理;非帧响应有广告/运营标记也清理。
    const frames = [];
    let pos = 0;
    while (pos + 16 <= u8.length && u8[pos] === 0x09 && u8[pos + 1] === 0x30) {
      const total = u32(u8, pos + 4), hl = (u8[pos + 8] << 8) | u8[pos + 9];
      if (total < 16 + hl || pos + total > u8.length) break;
      frames.push({ s: pos, he: pos + 16 + hl, e: pos + total });
      pos += total;
    }
    if (frames.length && pos === u8.length) {
      let changed = false;
      const parts = [];
      for (const fr of frames) {
        indexMarkers(u8, fr.he, fr.e);
        const body = transform(u8, fr.he, fr.e);
        if (!body) { parts.push(u8.subarray(fr.s, fr.e)); continue; }
        changed = true;
        const out = concat([u8.subarray(fr.s, fr.he), body]);
        put32(out, 4, out.length);
        parts.push(out);
      }
      if (!changed) return null;
      const all = concat(parts);
      return gz ? gzip(all) : all;
    }
    indexMarkers(u8, 0, u8.length);
    if (!has(null, 0, u8.length) && !anyOp(u8, 0, u8.length)) return null;
    const body = transform(u8, 0, u8.length);
    if (!body) return null;
    return gz ? gzip(body) : body;
  }
  function onTrpcRequest(raw, blockOnly) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    // 多帧拼接请求逐帧处理(广告函数可能在后续帧)
    if (u8.length >= 16 && u8[0] === 0x09 && u8[1] === 0x30) {
      const total0 = u32(u8, 4);
      if (total0 >= 16 && total0 < u8.length) {
        const parts = [];
        let pos = 0, changed = false;
        while (pos + 16 <= u8.length && u8[pos] === 0x09 && u8[pos + 1] === 0x30) {
          const t = u32(u8, pos + 4);
          if (t < 16 || pos + t > u8.length) break;
          const r = onTrpcRequest(u8.subarray(pos, pos + t), blockOnly);
          if (r) changed = true;
          parts.push(r || u8.subarray(pos, pos + t));
          pos += t;
        }
        if (changed && pos === u8.length) { const all = concat(parts); return gz ? gzip(all) : all; }
        if (pos !== u8.length) return null;
        return null;
      }
    }
    const fr = trpcFrame(u8);
    if (!fr) return null;
    const hd = parse(u8, fr.hs, fr.he), fn = hd && hd.find(x => x.f === 7 && x.w === 2);
    const func = fn ? ascii(u8, fn.vs, fn.e) : null;
    const BLOCK_RE = /(splash|popup|dialog|pendant|touchpoint|float_?window|kandian|highlight.*(?:popup|point)|getHomeGrowPopup|PromotionHub|ad_ssp|reward_ad|vip_ad|promotional|promotion|slot_?ad|feed_?ad|banner|carousel|search_?ad|download_?ad|personal_?center_?ad|push_?ad|speed_?panel_?ad|pre_?roll|mid_?roll|pause_?ad|roll_?ad|advert|ad_?service|adservice|get_?ads?\b|ad_?data|addata|ad_?config|adconfig|sponsored|gdt)/i;
    const bustSkip = func && (BLOCK_FUNCS.indexOf(func) >= 0 || BLOCK_RE.test(func) || /(login|pay|order|play.*(?:info|url)|video.*info)/i.test(func));
    if (!bustSkip) {
      // 小包证据:服务端判无变化回348/402B,全量页没下发,响应清理无机会。
      // 旧条件(getNaviPage+page_id+bottom/personal_center)任一不符就漏击穿;
      // 整值换零填充时间戳改变标识格式,服务端可能判无效回小包。
      // 改:任意请求(i.video/api6.poll双通道)含标识键即触发,只翻值末字符,
      // 长度/字符集/格式全保留,值必然不同于缓存版。
      const out = u8.slice();
      let changed = 0;
      const isTok = c => (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95 || c === 45 || c === 46;
      for (const kn of ["data_identifier", "dataIdentifier", "cache_identifier", "cacheIdentifier"]) {
        const key = utf8(kn);
        for (let kp = fr.he; (kp = find(out, key, kp, out.length)) >= 0; kp += key.length) {
          if (kp > 0 && isTok(out[kp - 1])) continue;
          let p = kp + key.length;
          const limit = Math.min(out.length, p + 10);
          while (p < limit && !isTok(out[p])) p++;
          const st = p;
          while (p < out.length && isTok(out[p]) && p - st < 256) p++;
          if (p > st) {
            const i = p - 1, c = out[i];
            out[i] = c >= 48 && c <= 57 ? 48 + (c - 47) % 10 : c >= 65 && c <= 90 ? 65 + (c - 64) % 26 : c >= 97 && c <= 122 ? 97 + (c - 96) % 26 : c === 95 ? 45 : 95;
            changed++;
          }
        }
      }
      if (changed) return gz ? gzip(out) : out;
    }
    if (!func || (BLOCK_FUNCS.indexOf(func) < 0 && !BLOCK_RE.test(func))) return null;
    if (/(?:getNaviPage|GetTabList|login|pay|order|play.*(?:info|url)|video.*info)/i.test(func) && BLOCK_FUNCS.indexOf(func) < 0) return null;
    const nb = utf8(func.slice(func.lastIndexOf("/") + 1)), out = u8.slice();
    for (let p = fr.hs; (p = find(out, nb, p, fr.he)) >= 0; p += nb.length) out[p] = out[p] === 0x58 ? 0x59 : 0x58;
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
    const fs = jFields(b, s, e), edits = new Map();
    for (const x of fs) {
      if ((x.tag === 2 || x.tag === 3 || x.tag === 4) && x.t === 9 && jInt(b, x.vs) > 0) edits.set(x, concat([new Uint8Array(jHeadEnc(x.tag, 9)), jIntEnc(0, 0)]));
    }
    return edits.size ? jRebuild(b, s, e, fs, edits) : null;
  }
  function onJce(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    const fix = cmd === JCE_TEEN_CONFIG ? fixTeenConfig : cmd === JCE_PLAY_TIPS ? fixPlayTips : JCE_ROLL_ADS.indexOf(cmd) >= 0 ? fixRollAds : cmd === JCE_PAUSE_AD ? fixPauseAd : cmd === JCE_SPLASH ? fixSplash : null;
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
    let nb = fix(inner, bs, bs + bl);
    if (!nb && cmd === JCE_SPLASH) nb = new Uint8Array([0x0b]);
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
    if (o.enable === 1 && fc.enable === 1 && fc.tab_bar_cut_enable === 1 && fc.tab_bar_cut_whitelist === TAB_CUT_WHITELIST) return null;
    fc.enable = 1;
    fc.tab_bar_cut_enable = 1;
    fc.tab_bar_cut_whitelist = TAB_CUT_WHITELIST;
    o.enable = 1;
    o.feature_config = fc;
    return JSON.stringify(o);
  }

  function simpleModeJson() {
    return JSON.stringify({ enable: 1, launch_config: { enable: 1, delay_create_tab_enable: 1, delay_create_tab_whitelist: "" }, feature_config: { enable: 1, tab_bar_cut_enable: 1, tab_bar_cut_whitelist: TAB_CUT_WHITELIST } });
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

  function main() {
    const url = $request.url || "", host = (url.split("/")[2] || "").split(":")[0];
    const isResp = typeof $response !== "undefined" && $response !== null;
    try {
      if (!isResp) {
        const b = (host === "i.video.qq.com" || host === "api6.poll.video.qq.com") ? toU8($request.bodyBytes) : null;
        const r = b && b.length ? onTrpcRequest(b, host === "api6.poll.video.qq.com") : null;
        $done(r ? { bodyBytes: toBuf(r) } : {});
        return;
      }
      if (host === "rdelivery.qq.com") {
        const s = typeof $response.body === "string" ? $response.body : "";
        let o = /"tab_gray"\s*:\s*true/.test(s) ? s.replace(/("tab_gray"\s*:\s*)true/, "$1false") : s;
        try { const j = JSON.parse(o); const kill = v => { if (Array.isArray(v)) return v.forEach(kill); if (v && typeof v === "object") for (const k of Object.keys(v)) { if (/(^|_)(ad|ads|splash|popup|pendant|banner|carousel|promotion)(_|$)|ad_?sdk|sdk_?ad/i.test(k) && (typeof v[k] === "number" || typeof v[k] === "boolean")) v[k] = typeof v[k] === "boolean" ? false : 0; else kill(v[k]); } }; kill(j); o = JSON.stringify(j); } catch (x) {}
        if (o === s) o = null;
        $done(o ? { body: o } : {});
        return;
      }
      const b = toU8($response.bodyBytes);
      let r = null;
      if (b && b.length) {
        if (host === "i.video.qq.com" || host === "api6.poll.video.qq.com") r = onTrpcResponse(b);
        else if (host === "iacc.qq.com") r = onJce(b);
        else if (host === "config.ab.qq.com") r = onAbConfig(b);
      }
      $done(r ? { bodyBytes: toBuf(r) } : {});
    } catch (e) {
      console.log("txvideo-ad-clean: " + e);
      $done({});
    }
  }
  main();
})();

})($request, typeof $response === "undefined" ? undefined : $response, $done);
