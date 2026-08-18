import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checklistPath = path.join(root, 'IT_Interface_Field_Checklist.md');
const failures = [];
try { await access(checklistPath); } catch { failures.push('IT_Interface_Field_Checklist.md missing'); }
let source = '';
try { source = await readFile(checklistPath, 'utf8'); } catch {}
const requiredSections = ['身份与会员','会员等级','我的产品','寻找门店','积分商城','门店/400 服务兜底','听力测试与听力档案','转介绍','到店事件','测听事件','购机与退机','积分账户与流水','组织树与权限','埋点与统计'];
const requiredColumns = ['接口 Owner','事实源','鉴权','请求字段','响应字段','错误码','刷新 SLA','样例','验收证据'];
for (const text of requiredSections) if (!source.includes(text)) failures.push(`IT checklist missing section ${text}`);
for (const text of requiredColumns) if (!source.includes(text)) failures.push(`IT checklist missing contract item ${text}`);
for (const text of ['wechat_nickname','member_name','display_name','level_code','level_display_name','reward_multiplier','arrival_event_id','source_event_id','trace_id']) {
  if (!source.includes(text)) failures.push(`IT checklist missing field ${text}`);
}
if (failures.length) {
  console.error(`FAIL IT checklist (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else console.log(`PASS ${requiredSections.length} IT domains; PASS contract evidence and key fields`);
