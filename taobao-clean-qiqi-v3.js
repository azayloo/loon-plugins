// Taobao clean v6 (Qiqi, self-written) marker=tb-clean-v20261217-top-recommend-shangou-bottomcompromise
// Home top tabs: keep only 推荐 + 闪购. Bottom bar: hide 视频.
// Structured approach: home = data.containers.*.{base,delta}.sections[]
// (sectionBizCode decides), mine = hierarchy modules, mine feed =
// relationrecommend API intercepted at request phase. Feed sections and
// pageParams are never touched, so pagination keeps working.
(function () {
  var url = ($request && $request.url) || "";
  var lower = url.toLowerCase();

  // request phase: never intercept (shared feed API)
  if (typeof $response === "undefined" || !$response) { $done({}); return; }

  if (/wireless\.home\.(?:newface\.stream|stream)\./.test(lower)) { $done({}); return; }
  var body = $response.body;
  if (!body || typeof body !== "string") { $done({}); return; }

  function textOf(node, limit) {
    var out = "";
    (function walk(o, d) {
      if (out.length >= limit || d > 8 || o == null) return;
      if (typeof o === "string") { out += o + " "; return; }
      if (typeof o !== "object") return;
      Object.keys(o).forEach(function (k) { walk(o[k], d + 1); });
    })(node, 0);
    return out;
  }
  function reindex(obj, keepFn) {
    var keys = Object.keys(obj).sort(function (a, b) { return Number(a) - Number(b); });
    var kept = keys.map(function (k) { return obj[k]; }).filter(keepFn);
    if (kept.length === keys.length) return null;
    var next = {};
    kept.forEach(function (v, i) { next[String(i)] = v; });
    return next;
  }

  // ---- home ----
  var JUNK_BIZ = ["icon_and_miniapp", "kingkong", "icon_slider", "gongge", "huichang",
    "coupon", "bottomfloat", "poplayer", "floatbar", "marketing_card", "brand_banner",
    "rank", "billboard", "wind_vane", "bigsales", "newbox", "icon_convert_slide",
    "slider_icons", "banner", "activity", "promotion", "subsidy", "festival", "venue"];
  function isJunkSection(sec) {
    var bc = String((sec && sec.sectionBizCode) || "").toLowerCase();
    if (!bc || bc === "categorytab" || bc.indexOf("searchbar") >= 0) return false;
    // product feed / pagination sections: always keep
    if (/guess|feed|recommend|waterfall|stream|goods|product|item_list|itemlist/.test(bc)) return false;
    var tpl = String((sec.template && sec.template.name) || "").toLowerCase();
    if (/wind_vane|rank_card|billboard|feedback_collection|kingkong|coupon/.test(tpl)) return true;
    return JUNK_BIZ.some(function (j) { return bc.indexOf(j) >= 0; }) ||
      bc.indexOf("ad_") === 0 || bc.slice(-3) === "_ad";
  }
  function isKeepTopTab(tb) {
    if (!tb || typeof tb !== "object") return false;
    var names = [tb.text, tb.name, tb.title, tb.tabName].map(function (x) { return String(x || "").trim(); });
    if (names.indexOf("推荐") >= 0 || names.indexOf("闪购") >= 0) return true;
    var ids = [tb.tabId, tb.id, tb.refId, tb.channelId, tb.bizCode].map(function (x) { return String(x || "").toLowerCase(); }).join(" ");
    if (/(^|\s)recommend(\s|$)|shangou|flash[_-]?sale|instant[_-]?retail/.test(ids)) return true;
    var t = textOf(tb, 200);
    if (t.indexOf("国补") >= 0 || t.indexOf("关注") >= 0 || t.indexOf("直播") >= 0 || t.indexOf("短剧") >= 0) return false;
    return /(^|\s)(推荐|闪购)(\s|$)/.test(t);
  }
  function cleanTabs(sec) {
    var tabs = sec && sec.content && sec.content.tabs;
    if (!tabs || typeof tabs !== "object") return false;
    if (Array.isArray(tabs)) {
      var keptA = tabs.filter(isKeepTopTab);
      if (keptA.length && keptA.length < tabs.length) { sec.content.tabs = keptA; return true; }
      return false;
    }
    var next = reindex(tabs, isKeepTopTab);
    if (!next || !Object.keys(next).length) return false;
    sec.content.tabs = next; return true;
  }
  // bottom video tab ids seen in capture 91: skin tabbarImagesURL_community,
  // redpoint bottomTabType=video, tab2 = guangguang. "we" (messages) is kept.
  function isVideoTabItem(it) {
    var t = textOf(it, 300);
    return t.indexOf("视频") >= 0 || /guangguang|community|tab2|shipin|tab[_-]?video|(^|[\s\/_-])video([\s\/_-]|$)/i.test(t);
  }
  function cleanBottomTabList(holder) {
    // passParams["tabbar#list"] may be JSON string or array
    var changed = false;
    if (!holder || typeof holder !== "object") return false;
    Object.keys(holder).forEach(function (k) {
      if (k.toLowerCase().indexOf("tabbar") < 0) return;
      var v = holder[k], arr = null, wasStr = false;
      if (typeof v === "string" && v.length > 2) { try { arr = JSON.parse(v); wasStr = true; } catch (e) {} }
      else if (Array.isArray(v)) arr = v;
      if (!Array.isArray(arr)) return;
      var kept = arr.filter(function (it) { return !isVideoTabItem(it); });
      if (kept.length !== arr.length) { holder[k] = wasStr ? JSON.stringify(kept) : kept; changed = true; }
    });
    return changed;
  }
  function cleanTabBarItems(node, depth) {
    if (!node || depth > 10 || typeof node !== "object") return false;
    var changed = false;
    if (Array.isArray(node)) { node.forEach(function (x) { if (cleanTabBarItems(x, depth + 1)) changed = true; }); return changed; }
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (k === "tabBar" && v && typeof v === "object" && v.item && typeof v.item === "object" && !Array.isArray(v.item)) {
        var next = reindex(v.item, function (it) { return !isVideoTabItem(it); });
        if (next) { v.item = next; changed = true; }
      } else if (v && typeof v === "object") {
        if (cleanTabBarItems(v, depth + 1)) changed = true;
      }
    });
    return changed;
  }
  function sweepTabs(node, depth) {
    if (!node || depth > 12 || typeof node !== "object") return false;
    var changed = false;
    if (Array.isArray(node)) {
      var isSecArr = node.some(function(x){ return x && typeof x === "object" && x.sectionBizCode; });
      var txt = isSecArr ? "" : node.map(function(x){return textOf(x,120);}).join("|");
      if (node.length > 1 && node.length <= 12 && txt.length < 1200 && txt.indexOf("推荐") >= 0 && (txt.indexOf("国补") >= 0 || txt.indexOf("闪购") >= 0 || txt.indexOf("关注") >= 0 || txt.indexOf("直播") >= 0 || txt.indexOf("短剧") >= 0)) {
        var kept = node.filter(isKeepTopTab);
        if (kept.length && kept.length < node.length) { node.length = 0; kept.forEach(function(x){node.push(x);}); return true; }
      }
      if (node.length > 2 && node.length <= 8 && txt.length < 1200 && (txt.indexOf("视频") >= 0 || /community|guangguang|tab2|shipin|(^|[\s|])video([\s|]|$)/i.test(txt)) && txt.indexOf("首页") >= 0 && txt.indexOf("购物车") >= 0) {
        var k2 = node.filter(function(x){ return !isVideoTabItem(x); });
        if (k2.length < node.length) { node.length = 0; k2.forEach(function(x){node.push(x);}); return true; }
      }
      node.forEach(function(x){ if (sweepTabs(x, depth+1)) changed = true; });
      return changed;
    }
    Object.keys(node).forEach(function(k){
      var v = node[k];
      if ((k === "tabs" || k === "tabList" || k === "channelTabs") && v && typeof v === "object" && !Array.isArray(v)) {
        if (Object.keys(v).length > 12) return;
        var next = reindex(v, isKeepTopTab);
        if (next && Object.keys(next).length) { node[k] = next; changed = true; return; }
      }
      if (v && typeof v === "object" && sweepTabs(v, depth+1)) changed = true;
    });
    return changed;
  }
  var POP_KEYS = ["popDatas", "popData", "pop", "pops", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays", "homePagePopDatas"];
  function sweepSections(node, depth) {
    if (!node || depth > 12 || typeof node !== "object") return false;
    var changed = false;
    if (Array.isArray(node)) {
      var hasSec = node.some(function (x) { return x && typeof x === "object" && x.sectionBizCode; });
      if (hasSec) {
        var kept = [];
        node.forEach(function (sec) {
          var bc = String((sec && sec.sectionBizCode) || "").toLowerCase();
          if (bc === "categorytab") { if (cleanTabs(sec)) changed = true; kept.push(sec); return; }
          if (isJunkSection(sec)) { changed = true; return; }
          kept.push(sec);
        });
        if (kept.length !== node.length) { node.length = 0; kept.forEach(function (x) { node.push(x); }); }
      }
      node.forEach(function (x) { if (sweepSections(x, depth + 1)) changed = true; });
      return changed;
    }
    Object.keys(node).forEach(function (k) {
      if (node[k] && typeof node[k] === "object" && sweepSections(node[k], depth + 1)) changed = true;
    });
    return changed;
  }
  function cleanHome(root) {
    if (!root || typeof root !== "object") return false;
    var d = (root.data && typeof root.data === "object") ? root.data : root;
    var changed = false;
    POP_KEYS.forEach(function (k) { if (d[k]) { delete d[k]; changed = true; } });
    if (cleanBottomTabList(d.passParams)) changed = true;
    if (cleanTabBarItems(d, 0)) changed = true;
    if (sweepTabs(d, 0)) changed = true;
    if (sweepSections(d, 0)) changed = true;
    var conts = d.containers;
    if (!conts || typeof conts !== "object") return changed;
    Object.keys(conts).forEach(function (ck) {
      var c = conts[ck];
      if (!c || typeof c !== "object") return;
      ["base", "delta"].forEach(function (br) {
        var b = c[br];
        if (!b || typeof b !== "object") return;
        POP_KEYS.forEach(function (k) { if (b[k]) { delete b[k]; changed = true; } });
        if (b.topViewSplashSection) { b.topViewSplashSection = {}; changed = true; }
        if (cleanBottomTabList(b.passParams)) changed = true;
        if (cleanTabBarItems(b, 0)) changed = true;
        if (!Array.isArray(b.sections)) return;
        var next = [];
        b.sections.forEach(function (sec) {
          var bc = String((sec && sec.sectionBizCode) || "").toLowerCase();
          if (bc === "categorytab") { if (cleanTabs(sec)) changed = true; next.push(sec); return; }
          if (isJunkSection(sec)) { changed = true; return; }
          next.push(sec);
        });
        b.sections = next;
      });
    });
    return changed;
  }

  // ---- mine ----
  function blockedModule(name) {
    var ln = String(name || "").toLowerCase();
    return ln.indexOf("recommend") >= 0 || ln.indexOf("community") >= 0 ||
      ln.indexOf("guessyoulike") >= 0 || ln.indexOf("couponcard") >= 0 ||
      ln.indexOf("game") >= 0 || ln.indexOf("basementtip") >= 0;
  }
  function cleanMine(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    var changed = false, d = root.data;
    if (cleanTabBarItems(d, 0)) changed = true;
    if (sweepTabs(d, 0)) changed = true;
    if (Array.isArray(d.hierarchy)) {
      var nh = [];
      d.hierarchy.forEach(function (g) {
        if (Array.isArray(g)) {
          var f = g.filter(function (mm) {
            return !blockedModule(typeof mm === "string" ? mm : (mm && (mm.moduleName || mm.name)));
          });
          if (f.length !== g.length) changed = true;
          if (f.length) nh.push(f);
        } else if (!blockedModule(typeof g === "string" ? g : (g && (g.moduleName || g.name)))) nh.push(g);
        else changed = true;
      });
      d.hierarchy = nh;
    }
    ["hierarchyData", "data"].forEach(function (field) {
      var hd = d[field];
      if (!hd || typeof hd !== "object" || Array.isArray(hd)) return;
      Object.keys(hd).forEach(function (k) {
        var lk = k.toLowerCase();
        if (lk.indexOf("order") >= 0 || lk.indexOf("header") >= 0 || lk.indexOf("user") >= 0 || lk.indexOf("tool") >= 0) return;
        var txt = textOf(hd[k], 900);
        if (txt.indexOf("待付款") >= 0 || txt.indexOf("我的订单") >= 0) return;
        if (blockedModule(k) || txt.indexOf("社区广场") >= 0 || txt.indexOf("猜你喜欢") >= 0 ||
            txt.indexOf("游戏中心") >= 0 || txt.indexOf("领券中心") >= 0 || txt.indexOf("消费券待使用") >= 0) {
          delete hd[k]; changed = true;
        }
      });
    });
    if (d.global && typeof d.global === "object") {
      ["secScreen", "secondFloor", "basement", "basementConfig", "recommend"].forEach(function (k) {
        if (d.global[k]) { delete d.global[k]; changed = true; }
      });
    }
    if (d.pagebackContext && Array.isArray(d.pagebackContext.components)) {
      var before = d.pagebackContext.components.length;
      d.pagebackContext.components = d.pagebackContext.components.filter(function (c) { return !blockedModule(c); });
      if (d.pagebackContext.components.length !== before) changed = true;
    }
    return changed;
  }

  // ---- shared recommend feed: empty ONLY non-home containers ----
  var BLOCKED_CID = /^recommend_(?:my_taobao|cart|orderlist|orderdetail|pay_success|collection|waitpay)[a-z0-9_]*$/i;
  function cleanRelation(root) {
    var conts = root && root.data && root.data.containers;
    if (!conts || typeof conts !== "object") return false;
    var changed = false;
    Object.keys(conts).forEach(function (ck) {
      if (!BLOCKED_CID.test(ck)) return; // home/other feed: untouched
      var c = conts[ck];
      if (!c || typeof c !== "object") return;
      ["base", "delta"].forEach(function (br) {
        var b = c[br];
        if (!b || typeof b !== "object") return;
        if (Array.isArray(b.sections) && b.sections.length) { b.sections = []; changed = true; }
        b.pageParams = b.pageParams || {};
        if (b.pageParams.isLastPage !== "y") { b.pageParams.isLastPage = "y"; changed = true; }
      });
      if (!c.base && !c.delta) { conts[ck] = { base: { sections: [], pageParams: { isLastPage: "y" } } }; changed = true; }
    });
    return changed;
  }
  // generic config sweep (orange/zconfig payloads are not in capture 91):
  // only exact tabbar keys / video-tab switches, nothing else touched.
  function deepTabSweep(node, depth) {
    if (!node || depth > 12 || typeof node !== "object") return false;
    var changed = false;
    if (Array.isArray(node)) {
      node.forEach(function (x) { if (deepTabSweep(x, depth + 1)) changed = true; });
      return changed;
    }
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (k === "tabbar#list" && v != null) {
        if (cleanBottomTabList(node)) changed = true;
      } else if (k === "bottomTabType" && v === "video") { node[k] = ""; changed = true; }
      else if (k === "displayVideoIcon" && v !== "false") { node[k] = "false"; changed = true; }
      else if (v && typeof v === "object" && deepTabSweep(v, depth + 1)) changed = true;
    });
    return changed;
  }
  function handler(root) {
    if (lower.indexOf("relationrecommend") >= 0) {
      var c1 = cleanRelation(root), c2 = cleanHome(root);
      return c1 || c2;
    }
    if (lower.indexOf("shot.resources.load") >= 0) {
      var dd = (root && root.data && typeof root.data === "object") ? root.data : root;
      var s1 = cleanTabBarItems(dd, 0), s2 = sweepTabs(dd, 0), s3 = false;
      if (dd.value && typeof dd.value === "object") {
        Object.keys(dd.value).forEach(function (k) {
          var t = textOf(dd.value[k], 400);
          if (isVideoTabItem(dd.value[k])) { delete dd.value[k]; s3 = true; }
        });
      }
      return s1 || s2 || s3;
    }
    if (/skin\.atmosphere/.test(lower)) {
      // capture 91: data.content.global.ignoreTabs is an empty skin field and
      // tabbarImagesURL_community is the video tab icon slot. Fill ignoreTabs
      // with the video tab ids and stretch its validity window; amdc untouched.
      var gl = root && root.data && root.data.content && root.data.content.global;
      if (!gl || typeof gl !== "object") return false;
      var now = Date.now();
      gl.ignoreTabs = [{ content: "community,video,guangguang,tab2",
        gmt_start: String(now - 86400000), gmt_end: String(now + 315360000000) }];
      return true;
    }
    if (/orange-dc|zconfig|upp\.service\.gateway|ccrc\.fetchconfig|bentley\.globalconfig/.test(lower)) {
      var dd2 = (root && root.data && typeof root.data === "object") ? root.data : root;
      var g1 = cleanBottomTabList(dd2.passParams), g2 = cleanTabBarItems(dd2, 0),
          g3 = sweepTabs(dd2, 0), g4 = deepTabSweep(root, 0);
      return g1 || g2 || g3 || g4;
    }
    if (lower.indexOf("wireless.home") >= 0 || lower.indexOf("newface") >= 0) return cleanHome(root);
    if (/mclaren|mytaobao/.test(lower)) return cleanMine(root);
    if (lower.indexOf("guangguang.redpoint") >= 0) {
      // explicit off values, not empty data: a missing field can mean
      // "keep the cached video tab icon" on some builds.
      var rd = root && root.data;
      if (!rd || typeof rd !== "object") return false;
      rd.bottomTabType = "";
      rd.displayVideoIcon = "false";
      rd.picUrl = ""; rd.iconStreams = "[]"; rd.topRight = {};
      rd.recReason = ""; rd.recReasonPic = "";
      rd.liveAnimation = "false"; rd.live = "false";
      rd.admissibleTriggers = [];
      if (rd.preloadingDTO && typeof rd.preloadingDTO === "object") {
        rd.preloadingDTO.disablePreloading = "true";
        rd.preloadingDTO.preloadingSwitch = "false";
        rd.preloadingDTO.hitGuangGuangHomeUser = "false";
        rd.preloadingDTO.changeLocalVideoSwitch = "false";
      }
      return true;
    }
    return false;
  }
  function processJson(text) {
    try { var root = JSON.parse(text); if (handler(root)) return JSON.stringify(root); } catch (e) {}
    return null;
  }
  function utf8Len(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c < 128) n++; else if (c < 2048) n += 2; else if (c >= 55296 && c < 56320) { n += 4; i++; } else n += 3; } return n; }

  if (body.indexOf("event:") >= 0 && body.indexOf("data:") >= 0) {
    var sep = body.indexOf("\r\n") >= 0 ? "\r\n" : "\n";
    var blocks = body.split(sep + sep), any = false, trailerIdx = -1;
    blocks.forEach(function (blk, bi) {
      if (/event:\s*trailer/.test(blk)) { trailerIdx = bi; return; }
      var lines = blk.split(sep);
      lines.forEach(function (line, li) {
        if (line.indexOf("data:") === 0) {
          var done = processJson(line.slice(5).trim());
          if (done) { lines[li] = "data: " + done; any = true; }
        }
      });
      blocks[bi] = lines.join(sep);
    });
    if (!any) { $done({}); return; }
    if (trailerIdx >= 0) {
      var before = blocks.slice(0, trailerIdx).join(sep + sep) + sep + sep;
      var tLines = blocks[trailerIdx].split(sep);
      tLines.forEach(function (line, li) {
        if (line.indexOf("data:") === 0) {
          try {
            var t = JSON.parse(line.slice(5).trim());
            if (t && t["x-bin-length"] !== undefined) {
              t["x-bin-length"] = String(utf8Len(before));
              tLines[li] = "data: " + JSON.stringify(t);
            }
          } catch (e) {}
        }
      });
      blocks[trailerIdx] = tLines.join(sep);
    }
    $done({ body: blocks.join(sep + sep) }); return;
  }

  var result = processJson(body);
  $done(result ? { body: result } : {});
})();
