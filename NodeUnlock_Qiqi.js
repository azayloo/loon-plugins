// 节点解锁查询（七七自写，功能参考可莉「节点检测工具」）
// 经当前节点逐个请求服务入口，按状态码/地区标记粗判解锁；粗判不等于账号可用
(function () {
  var params = (typeof $environment !== "undefined" && $environment && $environment.params) || {};
  var nodeName = params.node || null;
  var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15";
  var services = [
    { name: "Netflix", url: "https://www.netflix.com/title/81280792",
      judge: function (s) { return s === 200 ? "疑似解锁（完整库）" : s === 404 ? "仅自制剧/未解锁完整库" : s === 403 ? "未解锁（403）" : "状态 " + s + "，无法判定"; } },
    { name: "Disney+", url: "https://www.disneyplus.com/",
      judge: function (s, b) { return /not available|unavailable/i.test(b) ? "未解锁（地区不可用）" : s >= 200 && s < 400 ? "疑似解锁" : "状态 " + s + "，无法判定"; } },
    { name: "YouTube", url: "https://www.youtube.com/premium",
      judge: function (s, b) { var m = b.match(/"countryCode":"([A-Z]{2})"/); return s === 200 ? "可访问" + (m ? "（地区 " + m[1] + "）" : "") : "状态 " + s + "，无法判定"; } },
    { name: "ChatGPT", url: "https://chatgpt.com/cdn-cgi/trace",
      judge: function (s, b) { var m = b.match(/loc=([A-Z]{2})/); return s === 200 && m ? "可访问（地区 " + m[1] + "，不支持地区会被拦）" : "状态 " + s + "，无法判定"; } },
    { name: "Spotify", url: "https://www.spotify.com/",
      judge: function (s, b) { var m = b.match(/\/([a-z]{2})-(?:[a-z]{2})\//); return s >= 200 && s < 400 ? "可访问" + (m ? "（地区 " + m[1].toUpperCase() + "）" : "") : "状态 " + s + "，无法判定"; } },
    { name: "TikTok", url: "https://www.tiktok.com/",
      judge: function (s) { return s >= 200 && s < 400 ? "可访问" : "状态 " + s + "，无法判定"; } }
  ];
  var results = [], pending = services.length;
  function finish() {
    if (--pending > 0) return;
    var body = services.map(function (s, i) { return s.name + ": " + results[i]; }).join("\n") +
      "\n\n节点: " + (nodeName || "当前路由（未指定节点）") +
      "\n注: 状态码粗判，不等于账号/片库一定可用";
    $notification.post("节点解锁查询", nodeName || "", body);
    $done({title: "节点解锁查询", content: body});
  }
  services.forEach(function (s, i) {
    var opts = { url: s.url, timeout: 10000, headers: { "User-Agent": UA } };
    if (nodeName) opts.node = nodeName;
    $httpClient.get(opts, function (error, response, data) {
      if (error || !response) { results[i] = "请求失败（节点不通或超时）"; return finish(); }
      try { results[i] = s.judge(response.status, data || ""); }
      catch (e) { results[i] = "判定异常"; }
      finish();
    });
  });
})();
