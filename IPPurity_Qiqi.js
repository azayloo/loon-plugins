// 节点 IP 测试（七七自建 v2）
// 效果照「入口落地查询」：本机 IP / 入口 / 落地 IP / 节点名，附纯净度判定
// 本机：$httpClient 指定 node=DIRECT 直连查；落地：指定 node=当前节点查
// 入口：从 $environment.params.nodeInfo 解析节点服务器地址再查归属（拿不到就明说）
// 数据源 ip-api.com 免费接口
(function () {
  var FIELDS = "status,message,country,countryCode,regionName,city,isp,org,as,proxy,hosting,mobile,query";
  function apiUrl(target) {
    return "http://ip-api.com/json/" + (target ? encodeURIComponent(target) : "") + "?fields=" + FIELDS;
  }
  function query(target, node, cb) {
    var opts = { url: apiUrl(target), timeout: 8000 };
    if (node) opts.node = node;
    $httpClient.get(opts, function (error, response, data) {
      if (error || !data) return cb(null);
      try {
        var j = JSON.parse(data);
        cb(j.status === "success" ? j : null);
      } catch (e) { cb(null); }
    });
  }
  function flag(cc) {
    if (!cc || cc.length !== 2) return "";
    return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65) + " ";
  }
  function section(title, j) {
    if (!j) return title + ": 查询失败";
    return title + ": " + j.query + "\n位置: " + flag(j.countryCode) + j.country + " " + j.regionName + " " + j.city + "\n运营商: " + (j.isp || j.org || "未知");
  }
  function purity(j) {
    if (!j) return "";
    var score = 100, notes = [];
    if (j.hosting) { score -= 50; notes.push("机房 IP"); }
    if (j.proxy) { score -= 30; notes.push("被标记代理/VPN"); }
    if (j.mobile) notes.push("移动网络");
    if (!j.hosting && !j.proxy) notes.push("住宅/原生倾向");
    var level = score >= 90 ? "干净" : score >= 60 ? "一般" : "脏";
    return "\n纯净度: " + score + " 分（" + level + "）· " + notes.join("、");
  }
  // 从 nodeInfo 解析入口服务器（IP 或域名）；解析不到返回 null，不造假
  function parseEntry(nodeInfo) {
    if (!nodeInfo) return null;
    var s = typeof nodeInfo === "string" ? nodeInfo : JSON.stringify(nodeInfo);
    var ip = s.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    if (ip) return ip[0];
    var hosts = s.match(/\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b/g) || [];
    for (var i = 0; i < hosts.length; i++) {
      if (!/\.(com|net|org)$/.test(hosts[i]) || hosts[i].split(".").length > 2) return hosts[i];
    }
    return hosts[0] || null;
  }

  var params = (typeof $environment !== "undefined" && $environment && $environment.params) || {};
  var nodeName = params.node || null;
  var entry = parseEntry(params.nodeInfo);
  var result = {};
  var pending = 3;
  function finish() {
    if (--pending > 0) return;
    var body = section("IP", result.local) + "\n\n" +
      (entry ? section("入口", result.entry) : "入口: 未拿到节点服务器信息（从节点页长按运行本脚本可带入）") + "\n\n" +
      section("落地 IP", result.exit) + purity(result.exit) + "\n\n" +
      "节点: " + (nodeName || params.policyGroup || "当前路由（未指定节点）");
    $notification.post("入口落地查询", nodeName || "", body);
    $done();
  }
  query(null, "DIRECT", function (j) { result.local = j; finish(); });
  if (entry) query(entry, "DIRECT", function (j) { result.entry = j; finish(); });
  else { result.entry = null; finish(); }
  query(null, nodeName || undefined, function (j) { result.exit = j; finish(); });
})();
