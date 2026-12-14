// 节点 IP 测试（七七自建 v3 详细版）
// 本机 / 入口 / 落地 / 节点名 + 落地详细：ASN、ISP、机房/住宅、代理标记、
// 纯净度分及扣分原因、入口落地一致性（中转判断）、接口往返延迟、时区/经纬度
// 本机：node=DIRECT 直连查；落地：node=当前节点查；入口：nodeInfo 解析服务器查归属
// 拿不到的明说，不造假。数据源 ip-api.com 免费接口（单家粗判，非多库风险分）
(function () {
var FIELDS = "status,message,country,countryCode,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,reverse,mobile,proxy,hosting,query";
function apiUrl(target) {
return "http://ip-api.com/json/" + (target? encodeURIComponent(target): "") + "?fields=" + FIELDS;
}
function query(target, node, cb) {
var opts = { url: apiUrl(target), timeout: 8000};
if (node) opts.node = node;
var t0 = Date.now();
$httpClient.get(opts, function (error, response, data) {
var ms = Date.now() - t0;
if (error ||!data) return cb(null, ms);
try {
var j = JSON.parse(data);
cb(j.status === "success"? j: null, ms);
} catch (e) { cb(null, ms);}
});
}
function flag(cc) {
if (!cc || cc.length!== 2) return "";
return String.fromCodePoint(0x1F1E6 + cc.charCodeAt(0) - 65, 0x1F1E6 + cc.charCodeAt(1) - 65) + " ";
}
function loc(j) {
return flag(j.countryCode) + [j.country, j.regionName, j.city].filter(Boolean).join(" ");
}
function section(title, j) {
if (!j) return title + ": 查询失败";
return title + ": " + j.query + "\n位置: " + loc(j) + "\n运营商: " + (j.isp || j.org || "未知");
}
function purity(j) {
if (!j) return { score: null, text: "纯净度: 落地查询失败，无法判定"};
var score = 100, reasons = [];
if (j.hosting) { score -= 50; reasons.push("机房 IP -50");}
if (j.proxy) { score -= 30; reasons.push("被标记代理/VPN -30");}
if (j.mobile) reasons.push("移动网络（不扣分）");
if (!j.hosting &&!j.proxy) reasons.push("无机房/代理标记，住宅/原生倾向（不扣分）");
var level = score >= 90? "干净": score >= 60? "一般": "脏";
return { score: score, text: "纯净度: " + score + " 分（" + level + "）\n扣分原因: " + reasons.join("；")};
}
function detail(j, entryJ, entryRaw, ms) {
if (!j) return "[落地详细] 查询失败，拿不到详细情况";
var lines = ["[落地详细]"];
lines.push("ASN: " + (j.as || "接口未给") + (j.asname? "（" + j.asname + "）": ""));
lines.push("ISP: " + (j.isp || "接口未给") + (j.org && j.org!== j.isp? " / 组织: " + j.org: ""));
lines.push("类型: " + (j.hosting? "机房 IP": "非机房（住宅/原生倾向）") + (j.mobile? " · 移动网络": ""));
lines.push("代理标记: " + (j.proxy? "有（被标记代理/VPN）": "无"));
lines.push(purity(j).text);
if (entryJ && entryJ.query && j.query) {
lines.push("入口/落地: " + (entryJ.query === j.query
? "一致（" + j.query + "），直连落地，无中转"
: "不一致，入口 " + entryJ.query + " → 落地 " + j.query + "，疑似中转/隧道转发"));
} else {
lines.push("入口/落地: 入口未拿到，无法判断是否中转");
}
lines.push("延迟: 接口经节点往返约 " + ms + "ms（HTTP 往返，非节点 ping）");
lines.push("时区: " + (j.timezone || "接口未给") +
" · 经纬度: " + (j.lat!= null && j.lon!= null? j.lat + ", " + j.lon: "接口未给") +
(j.zip? " · 邮编: " + j.zip: ""));
if (j.reverse) lines.push("反向域名: " + j.reverse);
return lines.join("\n");
}
function parseEntry(nodeInfo) {
if (!nodeInfo) return null;
var s = typeof nodeInfo === "string"? nodeInfo: JSON.stringify(nodeInfo);
var ip = s.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
if (ip) return ip[0];
var hosts = s.match(/\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b/g) || [];
for (var i = 0; i < hosts.length; i++) {
if (!/\.(com|net|org)$/.test(hosts[i]) || hosts[i].split(".").length > 2) return hosts[i];
}
return hosts[0] || null;
}

var params = (typeof $environment!== "undefined" && $environment && $environment.params) || {};
var nodeName = params.node || null;
var entry = parseEntry(params.nodeInfo);
var result = {}, exitMs = 0, pending = 3;
function finish() {
if (--pending > 0) return;
var body = section("IP", result.local) + "\n\n" +
(entry? section("入口", result.entry): "入口: 未拿到节点服务器信息（从节点页长按运行本脚本可带入）") + "\n\n" +
section("落地 IP", result.exit) + "\n\n" +
detail(result.exit, result.entry, entry, exitMs) + "\n\n" +
"节点: " + (nodeName || params.policyGroup || "当前路由（未指定节点）");
$notification.post("入口落地查询", nodeName || "", body);
$done({title: "入口落地查询", content: body});
}
query(null, "DIRECT", function (j) { result.local = j; finish();});
if (entry) query(entry, "DIRECT", function (j) { result.entry = j; finish();});
else { result.entry = null; finish();}
query(null, nodeName || undefined, function (j, ms) { result.exit = j; exitMs = ms; finish();});
})();
