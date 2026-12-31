// 重新生成 frontend/src/rulesFlows.js（v2.6.44）：保留既有 mermaid
// 预渲染 SVG 原图（首次订阅流程图框架冻结不改），同步渠道定稿、
// 5 红线、mpttd_v2 四表、双排序、90 天分页、包均体积、无做种
// 停滞、防误补、小文件继承与验真 20/60 口径到速查表/区域表。
// 幂等：带 [2.6.44] 标记的行先清后加，可反复跑。
import fs from 'node:fs';
const path = new URL('../frontend/src/rulesFlows.js', import.meta.url);
let s = fs.readFileSync(path, 'utf8');
const g = {};
eval(s.replace(/export const /g, 'g.'));
const MARK = '[2.6.44]';
const strip = (rows) => rows.filter((r) => !JSON.stringify(r).includes(MARK));
g.architectureTable.rows = strip(g.architectureTable.rows);
g.labelingAreas.rows = strip(g.labelingAreas.rows);
g.architectureTable.rows.push(
  [`**9. 渠道定稿 ${MARK}**`, '任意记录生成/筛选/TG', 'MpTtdLink',
   '最初获取证据；判定序 claim锁定>手动>频道>TTD搜索>MP下载>115存量',
   '按钮 全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘；来源简化「渠道 · 详情」（MP-RSS · 观众/TTD搜索 · Re0/频道监控 · Re0，渠道看触发不看归属）；MP 无证据只显 MP-PT/站点、悬浮触发方式未知',
   '整理方式 115/网盘整理·分享整理不覆盖渠道；MP/qB 严禁 TTD/旧称冒充；有 MP 历史防误补 downloader=TTD'],
  [`**10. 账本与红线 ${MARK}**`, '提交/整理/验真/洗版', 'ClaimLedger',
   'mpttd_v2 四表 claims/claim_events/points_ledger/wash_candidates；渠道字段复用 version_snapshot_json 不新建表',
   '5 红线：职责边界/事实层锁定/时间轴终态/前端5视图/发版门禁；框架冻结、scoring/ 保留',
   '无 claim 只读兜底不反向覆盖；<20MB 附属小文件继承主片来源默认隐藏'],
  [`**11. 验真与排序 ${MARK}**`, '整理完成/记录展示', 'MpTtdLink + 前端',
   '20 分钟=待 Emby 验真展示窗；60 分钟=VERIFY_WARN 告警窗（15 分钟死口径已清）',
   '双排序：按首次获取 first_at 倒序原地演进 / 按最终入库 final_at 倒序展开阶段；90 天分页留存',
   '包均体积母 max(覆盖集数,包内集数)；无做种停滞进度<5%且0做种≥2h告警不自动切源'],
);
g.labelingAreas.rows.push(
  [`渠道筛选 ${MARK}`, '全部|MP搜索|MP-RSS|TTD搜索|频道监控|手动链接|115网盘',
   '手动链接在频道监控后115前；状态筛选无扣分，TTD搜索来源扣积分恒末位；频道名 message_url 映射、无名频道未知；多站/多来源悬浮按集构成'],
);
// 旧称清扫（首次订阅流程除外）：SVG/表文案内主动订阅→TTD搜索、
// 115频道监控→频道监控、TTD 多站→多来源。
const clean = (v) => typeof v === 'string'
  ? v.replace(/主动订阅 \/ 多站/g, 'TTD搜索 / 多来源')
     .replace(/主动订阅入库/g, 'TTD搜索入库')
     .replace(/主动订阅/g, 'TTD搜索')
     .replace(/115频道监控/g, '频道监控')
     .replace(/115 频道监控/g, '频道监控')
  : Array.isArray(v) ? v.map(clean)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]))
    : v;
for (const k of Object.keys(g)) g[k] = clean(g[k]);
const head = `// 2.6.44 联动规则页流程图：由 docs/architecture.md 与
// docs/records-rules.md 口径重新生成（scripts/gen_rules_flows.mjs），
// 既有 mermaid 预渲染 SVG 原图保留（框架冻结），速查表同步渠道
// 定稿/5 红线/mpttd_v2 四表/双排序/90 天分页/包均体积/无做种
// 停滞/防误补/小文件继承/验真 20 分钟展示·60 分钟 VERIFY_WARN。
// 改口径先改 docs/ 再跑生成脚本，勿手改 SVG。
`;
const out = head
  + `export const labelingFlows = ${JSON.stringify(g.labelingFlows)};\n`
  + `export const labelingContract = ${JSON.stringify(g.labelingContract)};\n`
  + `export const labelingAreas = ${JSON.stringify(g.labelingAreas)};\n`
  + `export const architectureFlows = ${JSON.stringify(g.architectureFlows)};\n`
  + `export const architectureTable = ${JSON.stringify(g.architectureTable)};\n`;
fs.writeFileSync(path, out);
console.log('rulesFlows regenerated', out.length);
