// 地理位置查询（七七自写，功能参考可莉「节点检测工具」）
// 经当前节点查落地 IP 地理位置详细，数据源 ip-api.com
(function () {
  var params = (typeof $environment !== "undefined" && $environment && $environment.params) || {};
  var nodeName = params.node || null;
  var FIELDS = "status,country,countryCode,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,query";
  var opts = { url: "http://ip-api.com/json/?fields=" + FIELDS, timeout: 8000 };
  if (nodeName) opts.node = nodeName;
  $httpClient.get(opts, function (error, response, data) {
    var body;
    try {
      var j = JSON.parse(data);
      if (error || j.status !== "success") throw new Error("fail");
      var flag = j.countryCode && j.countryCode.length === 2
        ? String.fromCodePoint(0x1F1E6 + j.countryCode.charCodeAt(0) - 65, 0x1F1E6 + j.countryCode.charCodeAt(1) - 65) + " " : "";
      body = "落地 IP: " + j.query +
        "\n位置: " + flag + [j.country, j.regionName, j.city].filter(Boolean).join(" ") +
        "\n时区: " + (j.timezone || "接口未给") +
        "\n经纬度: " + (j.lat != null && j.lon != null ? j.lat + ", " + j.lon : "接口未给") +
        (j.zip ? "\n邮编: " + j.zip : "") +
        "\n运营商: " + (j.isp || j.org || "未知") +
        "\nASN: " + (j.as || "接口未给") + (j.asname ? "（" + j.asname + "）" : "") +
        "\n节点: " + (nodeName || "当前路由（未指定节点）");
    } catch (e) {
      body = "地理位置查询失败（接口无响应或节点不通）\n节点: " + (nodeName || "当前路由（未指定节点）");
    }
    $notification.post("地理位置查询", nodeName || "", body);
    $done({title: "地理位置查询", content: body});
  });
})();
