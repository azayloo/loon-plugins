// 抖音顶栏净化·七七自写
// 目标：顶栏频道只留「推荐、关注、中山」，其他全部屏蔽
// 铁律：只删频道 tab 结构，绝不碰 aweme/music/video 字段；信息流原样放行。
// 说明：大陆版抖音主 API 有证书锁定，MITM 可能吃不到；本脚本只处理能解密到的 JSON 响应。
(function () {
  var KEEP = ["推荐", "关注", "中山"];
  var KNOWN = ["推荐","关注","直播","精选","团购","商城","热点","经验","同城","朋友","购物","短剧","游戏","美食","旅行","体育","影视","知识","小说","汽车","财经","科技","时尚","亲子","房产","动漫","小游戏","小程序","下载","课堂","公益","听抖音","看一看"];
  // 不递归进入的内容字段：音乐/视频/图片/作者等一律原样保留
  var SKIP_KEYS = { music:1, video:1, images:1, image_post_info:1, author:1, statistics:1, aweme_list:1, play_addr:1, cover:1, text_extra:1, challenge:1 };
  var changed = false;

  function nameOf(it) {
    if (!it || typeof it !== "object") return null;
    var keys = ["tab_name","channel_name","name","title","text","label","tabName","channelName"];
    for (var i = 0; i < keys.length; i++) {
      var v = it[keys[i]];
      if (typeof v === "string" && v.length >= 1 && v.length <= 8) return v;
    }
    return null;
  }
  function isContentItem(it) {
    return it && typeof it === "object" &&
      ("aweme_id" in it || "awemeId" in it || "music" in it || "video" in it || "image_post_info" in it);
  }
  function isChannelArray(arr) {
    if (!Array.isArray(arr) || arr.length < 3) return false;
    var hits = 0, hasKeep = false;
    for (var i = 0; i < arr.length; i++) {
      if (isContentItem(arr[i])) return false;
      var n = nameOf(arr[i]);
      if (n && KNOWN.indexOf(n) >= 0) hits++;
      if (n && KEEP.indexOf(n) >= 0) hasKeep = true;
    }
    // 频道数组：多数元素是已知频道名，且含保留项
    return hasKeep && hits >= 3 && hits >= Math.ceil(arr.length * 0.6);
  }
  function walk(node) {
    if (Array.isArray(node)) {
      if (isChannelArray(node)) {
        var kept = node.filter(function (it) {
          var n = nameOf(it);
          return n && KEEP.indexOf(n) >= 0;
        });
        if (kept.length !== node.length) changed = true;
        return kept.map(walk);
      }
      return node.map(walk);
    }
    if (node && typeof node === "object") {
      var out = {};
      for (var k in node) out[k] = SKIP_KEYS[k] ? node[k] : walk(node[k]);
      return out;
    }
    return node;
  }
  try {
    // 1) URL 守卫：信息流/音乐/播放/评论等接口直接原样放行，不解析不重写
    var url = ($request && $request.url) || "";
    if (/\/(feed|music|play|comment|search|aweme\/detail|aweme\/post|live|room|im|message|follow|like|collect|share)\b/.test(url)) {
      $done({}); return;
    }
    var body = $response.body;
    if (!body) { $done({}); return; }
    // 2) 内容守卫：带作品列表/作品 ID 的响应（信息流）整包原样放行，
    //    避免 JSON 重序列化弄丢 19 位长 ID 精度、断图片帖音乐
    if (body.indexOf('"aweme_list"') >= 0 || body.indexOf('"aweme_id"') >= 0) {
      $done({}); return;
    }
    var obj = JSON.parse(body);
    var cleaned = walk(obj);
    // 3) 没删到频道就不回写，原响应一字不动
    if (!changed) { $done({}); return; }
    $done({ body: JSON.stringify(cleaned) });
  } catch (e) {
    $done({});
  }
})();
