// 抖音顶栏净化·七七自写
// 目标：顶栏频道只留「推荐」（argument keep_follow=1 时保留「关注」）
// 说明：大陆版抖音主 API 有证书锁定，MITM 可能吃不到；本脚本只处理能解密到的 JSON 响应。
(function () {
  var keepFollow = false;
  try {
    var arg = typeof $argument !== "undefined" ? String($argument) : "";
    keepFollow = /(?:^|&)keep_follow=1(?:&|$)/.test(arg);
  } catch (e) {}
  var KEEP = keepFollow ? ["推荐", "关注"] : ["推荐"];
  var KNOWN = ["推荐","关注","直播","精选","团购","商城","热点","经验","同城","朋友","购物","短剧","游戏","音乐","美食","旅行","体育","影视","知识","小说","汽车","财经","科技","时尚","亲子","房产","动漫","小游戏","小程序","下载","课堂","公益","听抖音","看一看"];
  function nameOf(it) {
    if (!it || typeof it !== "object") return null;
    var keys = ["tab_name","channel_name","name","title","text","label","tabName","channelName"];
    for (var i = 0; i < keys.length; i++) {
      var v = it[keys[i]];
      if (typeof v === "string" && v.length >= 1 && v.length <= 8) return v;
    }
    return null;
  }
  function isVideoItem(it) {
    return it && typeof it === "object" && ("aweme_id" in it || "awemeId" in it || "video" in it && "desc" in it);
  }
  function isChannelArray(arr) {
    if (!Array.isArray(arr) || arr.length < 2) return false;
    var hits = 0, hasKeep = false;
    for (var i = 0; i < arr.length; i++) {
      if (isVideoItem(arr[i])) return false;
      var n = nameOf(arr[i]);
      if (n && KNOWN.indexOf(n) >= 0) hits++;
      if (n && KEEP.indexOf(n) >= 0) hasKeep = true;
    }
    return hasKeep && hits >= 2;
  }
  function walk(node) {
    if (Array.isArray(node)) {
      if (isChannelArray(node)) {
        return node.filter(function (it) {
          var n = nameOf(it);
          return n && KEEP.indexOf(n) >= 0;
        }).map(walk);
      }
      return node.map(walk);
    }
    if (node && typeof node === "object") {
      var out = {};
      for (var k in node) out[k] = walk(node[k]);
      return out;
    }
    return node;
  }
  try {
    var body = $response.body;
    if (!body) { $done({}); return; }
    var obj = JSON.parse(body);
    var cleaned = walk(obj);
    $done({ body: JSON.stringify(cleaned) });
  } catch (e) {
    $done({});
  }
})();
