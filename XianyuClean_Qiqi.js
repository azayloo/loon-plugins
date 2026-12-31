// 闲鱼净化 Qiqi：我的页只留账号/交易/工具核心，去借钱/领币/鱼塘/游戏/签到/财报/猜你喜欢等运营卡。
// 接口 mtop.idle.user.page.my.adapter（acs/g-acs.m.goofish.com）。保我发布的/卖出的/买到的、收藏、设置、客服。
const url = (typeof $request !== 'undefined' && $request.url) || '';
let obj;
try { obj = JSON.parse($response.body); } catch (e) { $done({}); }
if (obj && obj.data && typeof obj.data === 'object') {
  const DROP = /(借钱|贷款|闲鱼币|领币|神奇鱼塘|闲鱼游戏|现金签到|签到领|个人财报|猜你喜欢|超强擦亮|超级擦亮|闲鱼小法庭|闲鱼公约|闲鱼圈子|圈子|擦亮|鱼塘|游戏|财报|红包|福利|会员开通|开通会员)/;
  const KEEP_TOOL = /(收藏|安全中心|地址|客服|设置|我的发布|我发布的|我卖出的|我买到的|订单|足迹|关注|粉丝|评价|钱包|支付宝|实名|帮助)/;
  function titleOf(v) {
    if (!v || typeof v !== 'object') return '';
    const cands = [v.title, v.name, v.text, v.label,
      v.exContent && v.exContent.title, v.data && v.data.title,
      v.item && v.item.title, v.template && v.template.name];
    return cands.filter(x => typeof x === 'string').join(' ');
  }
  function cleanTools(tools) {
    if (!Array.isArray(tools)) return tools;
    return tools.map(row => Array.isArray(row)
      ? row.filter(t => { const s = titleOf(t); return KEEP_TOOL.test(s) && !DROP.test(s); })
      : row).filter(row => !Array.isArray(row) || row.length);
  }
  function cleanSection(sec) {
    if (!sec || typeof sec !== 'object') return sec;
    const item = sec.item || sec;
    if (item && item.tool && item.tool.exContent) {
      item.tool.exContent.tools = cleanTools(item.tool.exContent.tools);
    }
    if (item && item.level && item.level.exContent && item.level.exContent.tips) delete item.level;
    return sec;
  }
  const container = obj.data.container;
  if (container && Array.isArray(container.sections)) {
    container.sections = container.sections.filter(sec => {
      const tpl = (sec.template && sec.template.name) || '';
      const biz = sec.sectionBizCode || sec.bizCode || '';
      const s = titleOf(sec) + ' ' + tpl + ' ' + biz;
      if (/guess|recommend|feed|activity|marketing|banner|coin|game|sign|welfare/i.test(s)) return false;
      if (DROP.test(JSON.stringify(sec).slice(0, 4000)) && !/(header|user_info|trade|tools|appraise)/.test(tpl)) return false;
      if (/^my_fy[0-9]+_(header|user_info|trade|appraise|tools)$/.test(tpl)) return true;
      if (/(head|user|trade|order|profile)/i.test(biz)) return true;
      return false;
    }).map(cleanSection);
  }
  // 兜底：data 下其它数组里的运营项按标题删，核心标题保留
  for (const k of Object.keys(obj.data)) {
    if (k === 'container') continue;
    if (Array.isArray(obj.data[k])) {
      obj.data[k] = obj.data[k].filter(it => !DROP.test(titleOf(it)));
    }
  }
  if (obj.data.ability) obj.data.ability = [];
  $done({ body: JSON.stringify(obj) });
} else {
  $done({});
}
