// txrestore-v20261217-carousel5
// 腾讯视频净化 七七版: ZenmoFeiShi/Qx Txvideoad.js 原脚本 + Loon 兼容层 + tv23缓存标识清理/禁止缓存/开屏预加载清理
// 原脚本为 QX 专用: 读 $request/$response.bodyBytes, $done({bodyBytes})
// Loon binary_body_mode: body 为 Uint8Array, $done({body:Uint8Array}); 不映射则 bodyBytes 为 undefined, 脚本永远空转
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
  const AD_ANY = ["AdResponseInfo", "InnerAdPromotionEventList", "InnerAdCommonPromotionEventActivityList", "LoadingConfig", "PreloadResourceInfo", "AdFeedInfo"];
  const DROP_MODULES = ["user_center_more_function"];
  const OP_TITLES = ["金币中心","游戏福利","GOODS商城","免费领绿钻","免费领会员","摸鱼免费玩","个性装扮","我的金币","我的游戏","草场地订单","我的资产","免流量领会员","领权益送会员","体育VIP","JUMP卡上新","优惠宽带","更多"];
  const KEEP_TITLES = ["帮助反馈","帮助与反馈","观看历史","下载","预约","加追","收藏","订单资产","设备","设置","专属客服"];
  const CAROUSEL_KEEP = ["帮助反馈","帮助与反馈","观看历史","专属客服"];
  const AD_MODULE_IDS = ["outerPaster"];
  const FEED_MODULE_TAGS = ["waterfall_feeds_module_mergeid"];
  const MARKERS = ["AdFeedInfo", "AdResponseInfo", "InnerAd", "LoadingConfig", "PreloadResourceInfo", "GetTabListRsp", "_ad", "teenager_popup_ctrl"].concat(DROP_MODULES).concat(OP_TITLES).concat(["立即下载","了解详情","广告","查看完整视频","广告创意","carousel","Carousel","banner","Banner","focus_pic","focusPic","focus","rotation","top_recommend","recommend_banner","轮播","ad_label","adLabel","is_ad","isAd","creative_id","creativeId","sponsored","slot_id","slotId","\\u5e7f\\u544a","更多"]);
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
  const CORE_FUNC = /(login|logout|pay|order|playinfo|getvideoinfo|videourl|drm|license|checktime|iaptype)/i;
  const AD_FUNC_RE = /(ad_ssp|ssp_|slotad|feedad|bannerad|advert|getads|adservice|ad_service|splash|popup|pendant|kandian|reward_ad|personal.*ad|ad.*personal|[_./]ad[_./]|[_./]ads[_./]|creative.*slot|slot.*creative|preload|prefetch)/i;
  function isAdFunc(f){ return !!f && !CORE_FUNC.test(f) && (BLOCK_FUNCS.indexOf(f)>=0 || AD_FUNC_RE.test(f)); }
  const JCE_TEEN_CONFIG = 89738;
  const JCE_PLAY_TIPS = 126577;
  // 播放器贴片广告(前贴/中插)，body tag2 为广告单列表
  const JCE_ROLL_ADS = [129278, 130273];
  // 暂停广告，body tag1.tag1 为包着广告单列表的 simple list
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
        let depth = 1, q = p;
        while (q < e && depth > 0) {
          const k2 = rv(b, q, e);
          if (k2 < 8) return null;
          q = VP;
          const w2 = k2 % 8;
          if (w2 === 3) depth++;
          else if (w2 === 4) depth--;
          else if (w2 === 0) { if (rv(b, q, e) < 0) return null; q = VP; }
          else if (w2 === 1) q += 8;
          else if (w2 === 5) q += 4;
          else if (w2 === 2) { const l2 = rv(b, q, e); if (l2 < 0) return null; q = VP + l2; }
          else return null;
          if (q > e) return null;
        }
        if (depth !== 0) return null;
        out.push({ f: f, w: 2, s: ts, vs: p, e: q });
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
        return true;
      }
    }
    return false;
  }
  const AD_LABEL = utf8("广告");
  function hasAdLabel(b, s, e) {
    for (let p = s; (p = find(b, AD_LABEL, p, e)) >= 0; p += AD_LABEL.length) {
      const prev = p > s ? b[p - 1] : 0, next = p + 6 < e ? b[p + 6] : 0;
      if (prev >= 6 && prev <= 40) return true;
      if (prev === 0x22 && (next === 0x22 || next === 0x2e || next === 0xc2)) return true;
      if ((prev === 0x3a || prev === 0x20) && next === 0x22) return true;
    }
    return find(b, utf8("\\u5e7f\\u544a"), s, e) >= 0;
  }
  function slideGroup(b, kids, depth) {
    const byField = {};
    for (const k of kids) if (k.w === 2) (byField[k.f] = byField[k.f] || []).push(k);
    let best = null;
    for (const f in byField) {
      const g = byField[f];
      if (g.length >= 2 && g.filter(k => k.e - k.vs > 200).length >= 2 && (!best || g.length > best.length)) best = g;
    }
    if (best || depth >= 3) return best;
    for (const k of kids) {
      if (k.w !== 2 || k.e - k.vs < 400) continue;
      const sub = parse(b, k.vs, k.e);
      if (!sub) continue;
      const r = slideGroup(b, sub, depth + 1);
      if (r) return r;
    }
    return null;
  }
  function isCarouselModule(b, x, kids) {
    // 任意位置的轮播模块:带轮播标识且含广告 slide,或广告 slide 过半,整模块删
    const size = x.e - x.vs;
    if (size < 600 || size > 4194304) return false;
    if (find(b, utf8("重磅热播"), x.vs, x.e) >= 0) return false;
    if (CAROUSEL_KEEP.some(t => find(b, utf8(t), x.vs, x.e) >= 0)) return false;
    const idHit = ["carousel","Carousel","banner","Banner","focus_pic","focusPic","rotation","top_recommend","recommend_banner","轮播"].some(m => has(m, x.vs, x.e));
    const slides = slideGroup(b, kids, 0);
    if (!slides) return idHit && hasAdLabel(b, x.vs, x.e);
    const gridCards = slides.filter(k => find(b, utf8("更新至"), k.vs, k.e) >= 0).length;
    if (gridCards >= Math.ceil(slides.length / 2)) return false;
    const adSlides = slides.filter(k => hasAdLabel(b, k.vs, k.e)).length;
    const vidSlides = slides.filter(k => has("查看完整视频", k.vs, k.e)).length;
    if (idHit && (adSlides > 0 || vidSlides > 0)) return true;
    if (adSlides >= Math.ceil(slides.length / 2)) return true;
    if (vidSlides >= Math.ceil(slides.length / 2)) return true;
    // 所有板块顶部/推荐轮播不限五分类:轮播形模块(<=8 张大 slide)只要混 1 张广告
    // slide 整模块删;瀑布流大模块(slide 多)不整删,靠 slideClean 只删广告卡防过拦
    if ((adSlides > 0 || vidSlides > 0) && slides.length <= 8 && slides.filter(k => k.e - k.vs > 800).length >= 3) return true;
    return false;
  }
  function isContainer(kids) {
    const cnt = {};
    for (const k of kids) { cnt[k.f] = (cnt[k.f] || 0) + 1; if (cnt[k.f] >= 3 && k.w === 2 && k.e - k.vs > 200) return true; }
    return false;
  }
  function isAdElement(b, x, kids) {
    if (x.e - x.vs < 524288 && !isContainer(kids) && has("立即下载", x.vs, x.e) && has("查看完整视频", x.vs, x.e) && find(b, AD_LABEL, x.vs, x.e) >= 0 && !CAROUSEL_KEEP.some(t => find(b, utf8(t), x.vs, x.e) >= 0) && find(b, utf8("重磅热播"), x.vs, x.e) < 0) return true;
    if (isCarouselModule(b, x, kids)) return true;
    if (x.e - x.vs < 1048576 && hasAdLabel(b, x.vs, x.e) && !hasKeep(b, x.vs, x.e) && find(b, utf8("重磅热播"), x.vs, x.e) < 0 && !isContainer(kids)) return true;
    if (x.e - x.vs < 65536 && has("了解详情", x.vs, x.e) && find(b, AD_LABEL, x.vs, x.e) >= 0 && !["帮助反馈","帮助与反馈","观看历史"].some(t => find(b, utf8(t), x.vs, x.e) >= 0) && !isContainer(kids)) return true;
    if (x.e - x.vs < 524288 && !isContainer(kids) && has("立即下载", x.vs, x.e) && (has("了解详情", x.vs, x.e) || find(b, AD_LABEL, x.vs, x.e) >= 0) && !["帮助反馈","帮助与反馈","观看历史"].some(t => find(b, utf8(t), x.vs, x.e) >= 0)) return true;
    if (x.e - x.vs < 65536 && OP_TITLES.some(t => has(t, x.vs, x.e)) && !hasKeep(b, x.vs, x.e)) return true;
    for (const k of kids) {
      if (k.w !== 2 || (k.f !== 1 && k.f !== 2 && k.f !== 10)) continue;
      if (k.f === 10 && has("AdFeedInfo", k.vs, k.e) && wrapsAny(b, k)) return true;
      const t = anyName(b, k.vs, k.e);
      if (t && AD_ANY.indexOf(t) >= 0) return true;
    }
    const f1 = kids.find(k => k.f === 1 && k.w === 2), f2 = kids.find(k => k.f === 2 && k.w === 2);
    if (f1 && f2 && f2.e - f2.vs > 3 && f2.e - f2.vs < 64) {
      const t = ascii(b, f2.vs, f2.e), id = ascii(b, f1.vs, f1.e);
      if (t && id && DROP_MODULES.indexOf(t) >= 0 && /\.\d+\.\d+$/.test(id)) return true;
      if (t && id !== null && /^[a-z0-9_]+$/.test(t) && /(^ad_|_ad_|_ad$)/.test(t) && (id === "" || /\.\d+\.\d+$/.test(id))) return true;
    }
    if ((!f1 || f1.e === f1.vs || AD_MODULE_IDS.indexOf(ascii(b, f1.vs, f1.e)) >= 0) && has("AdFeedInfo", x.vs, x.e) && adAtPath(b, kids)) return true;
    const f6 = kids.find(k => k.f === 6 && k.w === 2);
    if (f6 && FEED_MODULE_TAGS.indexOf(ascii(b, f6.vs, f6.e)) >= 0 && has("AdFeedInfo", x.vs, x.e) && adOnlyAtPath(b, kids)) return true;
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
  function jsonAdObj(o) {
    if (!o || typeof o !== "object" || Array.isArray(o)) return false;
    const ks = Object.keys(o);
    const str = JSON.stringify(o);
    if (ks.some(k => /^(is_?ad|ad_?info|adInfo|advertiser|creative_?id|creativeId|sponsored)$/i.test(k)) && o[ks.find(k => /^(is_?ad|isAd)$/i.test(k))] !== false && o[ks.find(k => /^(is_?ad|isAd)$/i.test(k))] !== 0) return true;
    const title = o.title || o.name || o.text || "";
    if (OP_TITLES.indexOf(title) >= 0) return true;
    if (/(^|["：:])广告(["，,]|$)/.test(str) && /(了解详情|立即下载|点击查看更多|广告创意)/.test(str)) return true;
    if (o.ad_label === "广告" || o.adLabel === "广告" || o.label === "广告") return true;
    for (const k in o) if (typeof o[k] === "string" && (o[k] === "广告" || o[k].indexOf("广告·") === 0 || o[k].indexOf("广告.") === 0)) return true;
    return false;
  }
  function jsonCleanVal(o, depth) {
    if (depth > 24 || !o || typeof o !== "object") return [o, false];
    let changed = false;
    if (Array.isArray(o)) {
      const out = [];
      for (const v of o) {
        if (jsonAdObj(v)) { changed = true; continue; }
        const r = jsonCleanVal(v, depth + 1);
        if (r[1]) changed = true;
        out.push(r[0]);
      }
      return [out, changed];
    }
    const out = {};
    for (const k in o) {
      const v = o[k];
      if (/^(ad_?info|adInfo|advertiser|ad_?label|adLabel)$/i.test(k) && (v === "广告" || (v && typeof v === "object"))) { changed = true; continue; }
      const r = jsonCleanVal(v, depth + 1);
      if (r[1]) changed = true;
      out[k] = r[0];
    }
    return [out, changed];
  }
  function jsonLeafClean(b, x) {
    const t = text(b, x.vs, x.e);
    if (!t) return null;
    const tt = t.trim();
    if (tt[0] !== "{" && tt[0] !== "[") return null;
    let o;
    try { o = JSON.parse(tt); } catch (err) { return null; }
    if (jsonAdObj(o)) return DROP;
    const r = jsonCleanVal(o, 0);
    if (!r[1]) return null;
    return lenField(x.f, utf8(JSON.stringify(r[0])));
  }
  function slideClean(b, x, kids) {
    const byField = {};
    for (const k of kids) if (k.w === 2) (byField[k.f] = byField[k.f] || []).push(k);
    for (const f in byField) {
      const slides = byField[f];
      if (slides.length < 2) continue;
      const adSlides = slides.filter(k => hasAdLabel(b, k.vs, k.e) && find(b, utf8("更新至"), k.vs, k.e) < 0 && !["帮助反馈","帮助与反馈","观看历史","专属客服"].some(t => find(b, utf8(t), k.vs, k.e) >= 0));
      if (!adSlides.length) continue;
      const edits = new Map();
      for (const k of adSlides) edits.set(k, DROP);
      const nb = rebuild(b, x.vs, x.e, kids, edits);
      if (nb) return lenField(x.f, nb);
    }
    return null;
  }
  let FEED_MODE = true, FUNC_FEED = true;
  function firstCarouselDrop(b, fs, depth) {
    // 学爱奇艺删 focus 大屏卡：五分类第一个内容模块若是轮播形（>=3 大 slide）整删，
    // 不依赖广告标记文字（登录态广告标记可能是标志位/图片，文字判定会漏）
    if (!FEED_MODE || !FUNC_FEED || depth > 6) return null;
    const byField = {};
    for (const x of fs) if (x.w === 2 && x.e - x.vs > 600) (byField[x.f] = byField[x.f] || []).push(x);
    for (const f in byField) {
      const mods = byField[f];
      if (mods.length < 2) continue;
      const first = mods[0];
      if (first.e - first.vs > 4194304) continue;
      if (find(b, utf8("重磅热播"), first.vs, first.e) >= 0) continue;
      if (["帮助反馈","帮助与反馈","观看历史","专属客服"].some(t => find(b, utf8(t), first.vs, first.e) >= 0)) continue;
      if (OP_TITLES.some(t => has(t, first.vs, first.e))) continue;
      const kids = parse(b, first.vs, first.e);
      if (!kids) continue;
      const slides = slideGroup(b, kids, 0);
      if (!slides || slides.length < 3) continue;
      // 五分类顶部轮播全屏蔽(学爱奇艺):首模块只要是轮播形(>=3 张大 slide、
      // 非更新至网格、非重磅热播/保留项)整删,不再要求广告 slide 过半——
      // 实机轮播是内容 slide 混 1 张广告 slide,过半判定必然漏
      const big = slides.filter(k => k.e - k.vs > 800).length;
      if (big < 3) continue;
      const grid = slides.filter(k => find(b, utf8("更新至"), k.vs, k.e) >= 0).length;
      if (grid >= Math.ceil(slides.length / 2)) continue;
      return first;
    }
    return null;
  }
  function clean(b, s, e, depth) {
    if (depth > 48 || (depth > 3 && !has(null, s, e))) return null; // 浅层不设标记门:纯内容顶部轮播无广告标记也要删
    const fs = parse(b, s, e);
    if (!fs) return null;
    const edits = new Map();
    const fc = firstCarouselDrop(b, fs, depth);
    if (fc) edits.set(fc, DROP);
    for (const x of fs) {
      if (edits.has(x)) continue;
      if (x.w !== 2 || x.e - x.vs < 2 || (depth > 3 && !has(null, x.vs, x.e))) continue;
      const jl = jsonLeafClean(b, x);
      if (jl) { edits.set(x, jl); continue; }
      const kids = parse(b, x.vs, x.e);
      if (!kids || !kids.length) continue;
      if (isAdElement(b, x, kids)) { edits.set(x, DROP); continue; }
      const sc = slideClean(b, x, kids);
      if (sc) {
        // slideClean 只删了广告 slide,不能短路:同一容器里的运营列/广告卡还要继续清
        // (我的页登录态正是这样漏的:广告卡删了,金币列整列留下)
        const inner = parse(sc, 0, sc.length);
        const iv = inner && inner[0];
        if (iv) {
          const saveM = MARK, saveA = ALL;
          indexMarkers(sc, iv.vs, iv.e);
          const r2 = clean(sc, iv.vs, iv.e, depth + 1);
          MARK = saveM; ALL = saveA;
          edits.set(x, r2 ? lenField(x.f, r2) : sc);
        } else edits.set(x, sc);
        continue;
      }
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
    FEED_MODE = find(b, PC_PAGE, s, e) < 0;
    if (!FEED_MODE) {
      const f5 = top.find(x => x.f === 5 && x.w === 2 && find(b, PC_PAGE, x.vs, x.e) >= 0);
      if (f5) {
        const edits = new Map();
        for (const x of top) if (x.w === 2 && x !== f5 && find(b, AD_FEED, x.vs, x.e) >= 0) edits.set(x, DROP);
        if (edits.size) {
          const nb = rebuild(b, s, e, top, edits);
          indexMarkers(nb, 0, nb.length);
          return clean(nb, 0, nb.length, 0) || nb;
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
  function scrambleIdStrings(out, s, e) {
    // 二次冷启动:标识不只在 map/JSON 里,也有 plain protobuf 字符串字段形态。
    // 找到标识键名后,把其后 64 字节内第一段 >=8 的可打印值整段扰动,
    // 让服务端认不出旧标识、只能全量下发;键名本身与函数名不动。
    let n = 0;
    for (const key of ID_KEYS) {
      const nb = utf8(key);
      for (let p = s; (p = find(out, nb, p, e)) >= 0; p += nb.length) {
        if (p > s) { const pv = out[p - 1]; if ((pv >= 0x30 && pv <= 0x39) || (pv >= 0x41 && pv <= 0x5a) || (pv >= 0x61 && pv <= 0x7a) || pv === 0x5f) continue; }
        if (p + nb.length < e) { const nv = out[p + nb.length]; if ((nv >= 0x30 && nv <= 0x39) || (nv >= 0x41 && nv <= 0x5a) || (nv >= 0x61 && nv <= 0x7a) || nv === 0x5f) continue; }
        let q = p + nb.length;
        const lim = Math.min(e, q + 64);
        while (q < lim) {
          const c = out[q];
          if ((c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c === 0x2d || c === 0x5f) {
            let r = q;
            while (r < e) { const d = out[r]; if (!((d >= 0x30 && d <= 0x39) || (d >= 0x41 && d <= 0x5a) || (d >= 0x61 && d <= 0x7a) || d === 0x2d || d === 0x5f || d === 0x2e)) break; r++; }
            if (r - q >= 8) { scramble(out, q, r); n++; }
            break;
          }
          q++;
        }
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
    // 详情/搜索/评论页首模块可能是相关推荐,不整删;只删广告轮播(isCarouselModule)
    FUNC_FEED = !(rfunc && /(detail|search|comment|danmu|episode)/i.test(rfunc) && !/(feed|home|channel|category|recommend|navi)/i.test(rfunc));
    if (isAdFunc(rfunc)) { const out = u8.slice(s, s + 16 + hl); put32(out, 4, out.length); return out; }
    indexMarkers(u8, s + 16 + hl, e);
    let body = transform(u8, s + 16 + hl, e);
    if (!body) body = dropWalk(u8, s + 16 + hl, e, 0);
    else { const nb = dropWalk(body, 0, body.length, 0); if (nb) body = nb; }
    if (!body) {
      // 小包/增量包:内容清不动也要扰动标识,逼下一次全量,断本地缓存回填
      const cp = u8.slice(s, e);
      if (!scrambleIdStrings(cp, 16 + hl, cp.length) && !bustJson(cp, cp, 16 + hl, cp.length)) return null;
      put32(cp, 4, cp.length);
      return cp;
    }
    body = body.slice();
    scrambleIdStrings(body, 0, body.length);
    bustJson(body, body, 0, body.length);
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
    const jce = onJce(u8);
    if (jce) return gz ? gzip(jce) : jce;
    indexMarkers(u8, 0, u8.length);
    let body = has(null, 0, u8.length) ? transform(u8, 0, u8.length) : null;
    if (!body) body = dropWalk(u8, 0, u8.length, 0);
    else { const nb = dropWalk(body, 0, body.length, 0); if (nb) body = nb; }
    if (!body) {
      const cp = u8.slice();
      if (!scrambleIdStrings(cp, 0, cp.length) && !bustJson(cp, cp, 0, cp.length)) return null;
      return gz ? gzip(cp) : cp;
    }
    body = body.slice();
    scrambleIdStrings(body, 0, body.length);
    bustJson(body, body, 0, body.length);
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
    const dropped = dropWalk(u8, fr.he, u8.length, 0);
    const base = dropped ? concat([u8.subarray(0, fr.he), dropped]) : u8.slice();
    if (dropped) put32(base, 4, base.length);
    const n = bustJson(base, base, fr.he, base.length) + scrambleIdStrings(base, fr.he, base.length);
    if (!dropped && !n) return null;
    return gz ? gzip(base) : base;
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
    try {
      const fs = jFields(b, s, e), edits = new Map();
      for (const x of fs) if (x.t === 9) edits.set(x, concat([new Uint8Array(jHeadEnc(x.tag, 9)), jIntEnc(0, 0)]));
      const r = jRebuild(b, s, e, fs, edits);
      if (r) return r;
    } catch (err) {}
    return new Uint8Array([0x0b]);
  }
  function onJce(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    let fix = cmd === JCE_TEEN_CONFIG ? fixTeenConfig : cmd === JCE_PLAY_TIPS ? fixPlayTips : JCE_ROLL_ADS.indexOf(cmd) >= 0 ? fixRollAds : cmd === JCE_PAUSE_AD ? fixPauseAd : cmd === JCE_SPLASH ? fixSplash : null;
    if (!fix && (find(b, utf8("splash"), 0, n) >= 0 || find(b, utf8("preload"), 0, n) >= 0 || find(b, utf8("预加载"), 0, n) >= 0)) fix = fixSplash;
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

  function reqHeaders() {
    const h = Object.assign({}, $request.headers || {});
    let ch = false;
    for (const k of Object.keys(h)) if (/^(if-none-match|if-modified-since|if-match|if-unmodified-since)$/i.test(k)) { delete h[k]; ch = true; }
    if (h["Cache-Control"] !== "no-cache") { h["Cache-Control"] = "no-cache"; ch = true; }
    if (h["Pragma"] !== "no-cache") { h["Pragma"] = "no-cache"; ch = true; }
    return ch ? h : null;
  }
  function respHeaders() {
    const h = Object.assign({}, ($response && $response.headers) || {});
    for (const k of Object.keys(h)) if (/^(etag|last-modified|age)$/i.test(k)) delete h[k];
    h["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0";
    h["Pragma"] = "no-cache";
    h["Expires"] = "0";
    return h;
  }
  function main() {
    const url = $request.url || "", host = (url.split("/")[2] || "").split(":")[0];
    const isResp = typeof $response !== "undefined" && $response !== null;
    try {
      if (!isResp) {
        const b = toU8($request.bodyBytes);
        let r = b && b.length ? onTrpcRequest(b) : null;
        if (!r && b && b.length && host !== "rdelivery.qq.com" && !trpcFrame(b)) {
          const cp = b.slice();
          if (scrambleIdStrings(cp, 0, cp.length) + bustJson(cp, cp, 0, cp.length)) r = cp;
        }
        const rh = reqHeaders();
        const o = {};
        if (r) o.bodyBytes = toBuf(r);
        if (rh) o.headers = rh;
        $done(o);
        return;
      }
      if (host === "rdelivery.qq.com") {
        const s = typeof $response.body === "string" ? $response.body : "";
        let o = null;
        try {
          const j = JSON.parse(s);
          let ch = false;
          const walk = v => {
            if (!v || typeof v !== "object") return;
            for (const k in v) {
              if (k === "tab_gray" && v[k] === true) { v[k] = false; ch = true; }
              else if (/(^|_)(ad|ads|splash|popup|banner|carousel|promotion|promo|pendant|kandian|reward|creative|slot)(_|$)/i.test(k) && (v[k] === true || v[k] === 1 || v[k] === "1")) { v[k] = typeof v[k] === "boolean" ? false : 0; ch = true; }
              else if (/(cache|preload|prefetch)/i.test(k) && !/(download|offline)/i.test(k) && (v[k] === true || v[k] === 1 || v[k] === "1")) { v[k] = typeof v[k] === "boolean" ? false : 0; ch = true; }
              else walk(v[k]);
            }
          };
          walk(j);
          if (ch) o = JSON.stringify(j);
        } catch (err) {
          o = /"tab_gray"\s*:\s*true/.test(s) ? s.replace(/("tab_gray"\s*:\s*)true/, "$1false") : null;
        }
        $done(o ? { body: o, headers: respHeaders() } : { headers: respHeaders() });
        return;
      }
      const b = toU8($response.bodyBytes);
      let r = null;
      if (b && b.length) {
        if (host === "i.video.qq.com" || host === "api6.poll.video.qq.com") r = onTrpcResponse(b);
        else if (host === "iacc.qq.com") r = onJce(b);
        else if (host === "config.ab.qq.com") r = onAbConfig(b) || onTrpcResponse(b);
      }
      $done(r ? { bodyBytes: toBuf(r), headers: respHeaders() } : { headers: respHeaders() });
    } catch (e) {
      console.log("txvideo-ad-clean: " + e);
      $done({});
    }
  }
  main();
})();

})($request, typeof $response === "undefined" ? undefined : $response, $done);
