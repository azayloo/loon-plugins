// IP 纯净度测试（七七自建）
// 数据源 ip-api.com 免费接口：出口 IP、归属地、ISP/ASN、proxy/hosting 标记
const url = "http://ip-api.com/json/?fields=status,message,country,regionName,city,isp,org,as,proxy,hosting,mobile,query";
$httpClient.get(url, function (error, response, data) {
  if (error || !data) {
    $notification.post("IP 纯净度", "查询失败", String(error || "无数据，换个节点再试"));
    $done();
    return;
  }
  let j;
  try { j = JSON.parse(data); } catch (e) {
    $notification.post("IP 纯净度", "解析失败", data.slice(0, 100));
    $done();
    return;
  }
  if (j.status !== "success") {
    $notification.post("IP 纯净度", "查询失败", j.message || "接口限流，稍后再试");
    $done();
    return;
  }
  let score = 100;
  const notes = [];
  if (j.hosting) { score -= 50; notes.push("机房 IP"); }
  if (j.proxy) { score -= 30; notes.push("被标记代理/VPN"); }
  if (j.mobile) { notes.push("移动网络"); }
  if (!j.hosting && !j.proxy) notes.push("住宅/原生倾向");
  let level = score >= 90 ? "干净" : score >= 60 ? "一般" : "脏";
  const title = "IP 纯净度 " + score + " 分（" + level + "）";
  const sub = j.query + " · " + j.country + " " + j.regionName + " " + j.city;
  const body = "ISP: " + j.isp + "\nASN: " + j.as + "\n判定: " + notes.join("、") +
    "\n机房:" + (j.hosting ? "是" : "否") + " 代理标记:" + (j.proxy ? "是" : "否");
  $notification.post(title, sub, body);
  $done();
});
