let body = $response.body;
try {
  let obj = JSON.parse(body);
  if (obj.data && obj.data.resource && Array.isArray(obj.data.resource.tabArea)) {
    obj.data.resource.tabArea = obj.data.resource.tabArea.filter(t => t.tabName !== 'xiaotuan' && t.tabNameCN !== '小团');
    body = JSON.stringify(obj);
  }
} catch (e) {}
$done({ body });
