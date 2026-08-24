import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root, 'docs');
const files = [
  'brd-phase1.md',
  'frontend-backend-contract.md',
  'field-mapping.md',
  'test-cases.md',
  'figma-traceability.md',
  'design-spec.md',
  'figma-section1-frame-audit.md',
];

for (const file of files) {
  assert.ok(existsSync(path.join(docs, file)), `${file} exists`);
}

const content = Object.fromEntries(files.map((file) => [file, readFileSync(path.join(docs, file), 'utf8')]));
const allDocs = Object.values(content).join('\n');
const fieldMap = content['field-mapping.md'];
const contract = content['frontend-backend-contract.md'];
const testCases = content['test-cases.md'];
const brd = content['brd-phase1.md'];
const traceability = content['figma-traceability.md'];
const designSpec = content['design-spec.md'];
const frameAudit = content['figma-section1-frame-audit.md'];
const implementationPlan = readFileSync(path.join(docs, 'implementation-plan.md'), 'utf8');
const sourceMap = JSON.parse(readFileSync(path.join(root, 'assets', 'figma-section1', 'source-map.json'), 'utf8'));
const hierarchyContext = vm.createContext({ window: {} });
vm.runInContext(readFileSync(path.join(root, 'shared', 'organization-hierarchy.js'), 'utf8'), hierarchyContext, { filename: 'organization-hierarchy.js' });
const organizationHierarchy = JSON.parse(JSON.stringify(hierarchyContext.window.AmplifonOrganizationHierarchy));
const hierarchyPath = organizationHierarchy.levels.join(' → ');
const verificationReport = readFileSync(path.join(root, 'artifacts', 'verification-report.md'), 'utf8');

function markdownTable(source, requiredHeaders, label) {
  const lines = source.split('\n');
  const index = lines.findIndex((line) => requiredHeaders.every((header) => line.includes(header)) && line.trimStart().startsWith('|'));
  assert.notEqual(index, -1, `${label} has required table header`);
  const headers = lines[index].split('|').slice(1, -1).map((value) => value.trim());
  const rows = [];
  for (let cursor = index + 2; cursor < lines.length && lines[cursor].trimStart().startsWith('|'); cursor += 1) {
    const values = lines[cursor].split('|').slice(1, -1).map((value) => value.trim());
    if (values.length !== headers.length) continue;
    rows.push(Object.fromEntries(headers.map((header, position) => [header, values[position]])));
  }
  assert.ok(rows.length > 0, `${label} has rows`);
  return rows;
}

function sharedSource() {
  const directory = path.join(root, 'shared');
  return readdirSync(directory)
    .filter((file) => file.endsWith('.js'))
    .map((file) => ({ file, source: readFileSync(path.join(directory, file), 'utf8') }));
}

for (const field of ['wechat_nickname', 'crm_customer_name', 'display_salutation', 'binding_status', 'referral_inviter_id']) {
  assert.match(fieldMap, new RegExp('\\\\| `'+ field +'` \\|'), `field mapping retains ${field}`);
}
for (const column of ['Screen / use case', 'API direction', 'Availability', 'Current field', 'New field', 'PII / masking', 'Validation', 'Failure / fallback']) {
  assert.ok(fieldMap.includes(column), `field mapping has ${column} column`);
}
const fieldRows = markdownTable(fieldMap, ['Canonical field', 'Lifecycle', 'Data type', 'Enum / format', 'Nullable', 'Update trigger', 'Acceptance evidence'], 'field mapping');
for (const row of fieldRows) {
  for (const column of ['Canonical field', 'Lifecycle', 'Data type', 'Enum / format', 'Nullable', 'Update trigger', 'Acceptance evidence']) {
    assert.ok(row[column] && !/^(?:-|n\/a)$/i.test(row[column]), `field ${row['Canonical field'] || 'row'} has ${column}`);
  }
  assert.match(row.Lifecycle, /^(EXISTING_RETAINED|NEW_PHASE1|DERIVED_LOCAL)$/, `field ${row['Canonical field']} has lifecycle`);
  assert.match(row.Nullable, /^(YES|NO|CONDITIONAL)$/, `field ${row['Canonical field']} has nullable value`);
  if (row.Lifecycle === 'NEW_PHASE1') assert.notEqual(row['New field'], 'none', `new field ${row['Canonical field']} has an integration candidate`);
  else assert.equal(row['New field'], 'none', `non-new field ${row['Canonical field']} does not misuse New field`);
}
for (const marker of ['群脉客户直签', '预约提交/同步：OUT OF SCOPE', '家庭协同', '定期推送']) {
  assert.ok(brd.includes(marker), `BRD carries Phase 1 boundary: ${marker}`);
}
for (const marker of ['GET / POST', 'PENDING_INTEGRATION', 'Idempotency-Key', 'IT 确认 Owner']) {
  assert.ok(contract.includes(marker), `contract retains ${marker}`);
}
assert.deepEqual(organizationHierarchy.levels, ['HQ', 'REGION_GROUP', 'REGION', 'CITY', 'STORE'], 'machine-readable hierarchy uses the runtime five-level model');
for (const [label, source] of [
  ['BRD', brd], ['front/back contract', contract], ['field mapping', fieldMap],
  ['test cases', testCases], ['verification report', verificationReport],
]) {
  assert.ok(source.includes(hierarchyPath), `${label} matches machine-readable hierarchy ${hierarchyPath}`);
  assert.doesNotMatch(source, /GLOBAL\s*(?:→|->)\s*REGION\s*(?:→|->)\s*AREA/, `${label} excludes obsolete GLOBAL/AREA hierarchy`);
}
const hierarchyRow = fieldRows.find((row) => row['Canonical field'] === '`hierarchy_level`');
assert.ok(hierarchyRow, 'field mapping declares hierarchy_level');
for (const level of organizationHierarchy.levels) assert.ok(hierarchyRow['Enum / format'].includes(level), `hierarchy_level enum includes runtime level ${level}`);
const opsRuntime = readFileSync(path.join(root, 'shared', 'ops-runtime.js'), 'utf8');
assert.match(opsRuntime, /global\.AmplifonOrganizationHierarchy/, 'dashboard runtime consumes the machine-readable hierarchy source');
assert.match(fieldMap, /canonical `STORE-XUHUI-001`/, 'field mapping declares the canonical Xuhui store ID');
const operationRows = markdownTable(contract, ['Client operation / endpoint direction', 'Normalized request example', 'Normalized response example', 'Auth / idempotency', 'Error map', 'Source-system status / owner'], 'operation contract');
for (const row of operationRows) {
  for (const column of ['Client operation / endpoint direction', 'Normalized request example', 'Normalized response example', 'Auth / idempotency', 'Error map', 'Source-system status / owner']) {
    assert.ok(row[column] && !/^(?:-|n\/a)$/i.test(row[column]), `operation ${row['Client operation / endpoint direction'] || 'row'} has ${column}`);
  }
  assert.match(row['Client operation / endpoint direction'], /production endpoint: TBD/, `operation ${row['Client operation / endpoint direction']} marks production endpoint TBD`);
  assert.match(row['Source-system status / owner'], /PENDING_INTEGRATION|LOCAL_ONLY/, `operation ${row['Client operation / endpoint direction']} has source status`);
}
assert.match(testCases, /LOCAL PASS/);
assert.match(testCases, /INTEGRATION REQUIRED/);
assert.match(testCases, /OUT OF SCOPE/);
assert.match(testCases, /接口联调后验收/);
assert.match(testCases, /Gate/);
assert.match(traceability, /MP-REFERRAL-01/);
assert.match(traceability, /PC-DASHBOARD-HQ/);
assert.match(traceability, /data-referral-poster/);
assert.match(traceability, /AmplifonDemoStore/);
const traceRows = markdownTable(traceability, ['Screen ID', 'Selector / provenance', 'Figma evidence', 'Test evidence'], 'traceability');
const testIds = new Set([...testCases.matchAll(/\| (TC-\d+) \|/g)].map((match) => match[1]));
for (const row of traceRows) {
  assert.ok(row['Screen ID'] && row['Selector / provenance'] && row['Figma evidence'] && row['Test evidence'], `trace row has all required values`);
  for (const testId of row['Test evidence'].match(/TC-\d+/g) || []) assert.ok(testIds.has(testId), `trace ${row['Screen ID']} references declared ${testId}`);
  const selector = (row['Selector / provenance'].match(/(\[data-[^\]]+\])/g) || [])[0];
  if (!selector) continue;
  const attribute = selector.match(/^\[([^=\]]+)/)?.[1];
  const literal = selector.match(/="([^"]+)"/)?.[1];
  const screenFile = row['Selector / provenance'].match(/screens\/([\w-]+\.html)/)?.[1];
  const runtimeFile = row['Selector / provenance'].match(/shared\/([\w-]+\.js)/)?.[1];
  if (screenFile) {
    const html = readFileSync(path.join(root, 'screens', screenFile), 'utf8');
    assert.ok(html.includes(attribute) && (!literal || html.includes(`${attribute}="${literal}"`)), `trace ${row['Screen ID']} selector ${selector} exists in ${screenFile}`);
  } else if (runtimeFile) {
    const runtime = readFileSync(path.join(root, 'shared', runtimeFile), 'utf8');
    assert.ok(runtime.includes(attribute) && (!literal || runtime.includes(`${attribute}="${literal}"`)), `trace ${row['Screen ID']} runtime selector ${selector} exists in ${runtimeFile}`);
  } else {
    assert.fail(`trace ${row['Screen ID']} declares selector provenance`);
  }
  if (row['Screen ID'].startsWith('PC-') && !/\d+:\d+/.test(row['Figma evidence'])) {
    assert.match(row['Figma evidence'], /APPROVED_SOURCE_MAP_EXCLUSION.*reason:.*owner:.*evidence:/, `PC ${row['Screen ID']} has documented source-map exclusion`);
    assert.ok(
      (sourceMap.approvedExclusions || []).some((entry) => entry.screenId === row['Screen ID'] && entry.reason && entry.owner && entry.evidence),
      `PC ${row['Screen ID']} exclusion is recorded in source-map`,
    );
  }
}
const brdRows = markdownTable(brd, ['ID', '角色/场景', 'Status / gate', 'Evidence'], 'BRD scenarios');
for (const row of brdRows) {
  assert.match(row['Status / gate'], /^(LOCAL PASS|INTEGRATION REQUIRED|OUT OF SCOPE)(?:\s*\/\s*(?:I-0[1-6]|scope))?$/, `${row.ID} has status/gate`);
  for (const testId of row.Evidence.match(/TC-\d+/g) || []) assert.ok(testIds.has(testId), `${row.ID} references declared ${testId}`);
}
for (const testId of brd.match(/TC-\d+/g) || []) assert.ok(testIds.has(testId), `BRD references declared ${testId}`);
for (const marker of ['TO' + 'DO', 'PLACE' + 'HOLDER']) {
  assert.ok(!allDocs.includes(marker), `undefined marker ${marker}`);
}

// Referral appointment-entry handoff: R3 binding stops at an existing-flow
// appointment page.  These assertions intentionally distinguish local arrival
// evidence from production interface evidence and from the excluded write flow.
for (const marker of [
  'R3 BOUND → 门店列表 → 预约入口',
  'appointment.html?flow=referral',
  '预约提交/同步：OUT OF SCOPE',
]) {
  assert.ok(brd.includes(marker), `BRD declares appointment-entry boundary: ${marker}`);
}
const appointmentHandoffFields = ['referral_id', 'invitee_lead_id', 'store_id', 'source', 'identity_mode', 'binding_status'];
const mandatedFieldDimensions = [
  'Screen / use case', 'API direction', 'Owner', 'Source / SoT', 'Availability',
  'Current field', 'New field', 'Lifecycle', 'Data type', 'Enum / format', 'Nullable',
  'PII / masking', 'Validation', 'Update trigger', 'Failure / fallback', 'Acceptance evidence',
];
const handoffFieldRows = appointmentHandoffFields.map((field) => {
  const row = fieldRows.find((entry) => entry['Canonical field'] === '`' + field + '`');
  assert.ok(row, `field mapping has exact appointment handoff row ${field}`);
  for (const dimension of mandatedFieldDimensions) {
    assert.ok(row[dimension] && !/^(?:-|n\/a)$/i.test(row[dimension]), `${field} has ${dimension}`);
  }
  return row;
});
assert.equal(handoffFieldRows.length, appointmentHandoffFields.length, 'all six appointment handoff field rows are parsed');
for (const field of appointmentHandoffFields) {
  assert.match(fieldMap, new RegExp('\\| `' + field + '` \\|'), `field mapping declares appointment handoff ${field}`);
}
const eventRows = markdownTable(contract, ['Event name', 'Trigger / required fields', 'Local evidence', 'Production status / owner', 'Boundary'], 'appointment event handoff');
const appointmentHandoffEvents = ['store_list_view', 'store_selected', 'appointment_page_view'];
assert.deepEqual(eventRows.map((row) => row['Event name'].replaceAll('`', '')).sort(), appointmentHandoffEvents.slice().sort(), 'event handoff has exactly the three allowed rows');
for (const eventName of appointmentHandoffEvents) {
  const row = eventRows.find((entry) => entry['Event name'] === '`' + eventName + '`');
  assert.ok(row, `event contract declares ${eventName}`);
  for (const field of appointmentHandoffFields) {
    assert.match(row['Trigger / required fields'], new RegExp(field.replace('_', '[_ ]?')), `${eventName} carries ${field}`);
  }
  assert.match(row['Local evidence'], /camelCase|DemoStore|local/i, `${eventName} documents local payload evidence`);
  assert.match(row['Production status / owner'], /PENDING_INTEGRATION/, `${eventName} keeps production integration pending`);
}
for (const excludedEvent of ['appointment_submit', 'appointment_confirmed', 'appointment_synced']) {
  assert.doesNotMatch(contract, new RegExp('\\| `' + excludedEvent + '` \\|'), `event contract excludes ${excludedEvent}`);
}
for (const screenId of ['MP-REFERRAL-02', 'MP-REFERRAL-03', 'MP-REFERRAL-04', 'MP-APPOINTMENT-ENTRY-01']) {
  const row = markdownTable(traceability, ['Screen ID', 'Selector / provenance', 'Figma evidence', 'Test evidence'], 'traceability')
    .find((entry) => entry['Screen ID'] === screenId);
  assert.ok(row, `traceability has ${screenId}`);
  assert.match(row['Figma evidence'], /USER_REFERENCE/, `${screenId} is marked user-reference, not Figma`);
}
for (const marker of ['LOCAL PASS', 'INTEGRATION REQUIRED', 'OUT OF SCOPE', 'page arrival']) {
  assert.ok(testCases.includes(marker), `test cases retain appointment classification ${marker}`);
}
assert.match(testCases, /appointment submit\/sync.*OUT OF SCOPE/i, 'test cases exclude appointment submit/sync');
assert.match(testCases, /production appointment interface\/field evidence/i, 'test cases require IT evidence for display fields');
assert.match(designSpec, /R3 BOUND → 门店列表 → 预约入口/, 'design spec follows R3 handoff');
assert.match(frameAudit, /用户提供.*参考图/, 'frame audit records user-reference provenance');
assert.match(verificationReport, /预约入口.*LOCAL PASS/, 'verification report distinguishes local appointment arrival');

// The appointment entry is a current page, not a historical addendum. Current
// authoritative documents must therefore state a 20-page mobile inventory.
for (const [label, source] of [
  ['design spec', designSpec],
  ['frame audit', frameAudit],
  ['implementation plan', implementationPlan],
]) {
  assert.match(source, /(?:20\s*个\s*(?:移动页面|移动页|小程序页面)|(?:移动页面|移动页|小程序页面)\s*20\s*个)/, `${label} declares the current 20-page mobile inventory`);
  for (const line of source.split('\n')) {
    if (!/19\s*个\s*(?:移动页面|移动页|小程序页面)/.test(line)) continue;
    assert.match(line, /历史|historical|superseded/i, `${label} labels any 19-page count as historical/superseded`);
  }
}

// The recording package is deliberately split into a portrait mobile journey
// and a short desktop operations journey.  These checks keep the narration,
// subtitles and capture plan aligned with the appointment-entry boundary.
const demoRoot = path.resolve(root, '..', '..', '..', 'demo');
const voiceoverPath = path.join(docs, 'demo-voiceover-script.md');
assert.ok(existsSync(voiceoverPath), 'tracked dual-video voiceover script exists');
const voiceover = readFileSync(voiceoverPath, 'utf8');
const mobileSection = voiceover.match(/## 视频一：移动端[\s\S]*?(?=## 视频二：PC 运营后台全模块)/)?.[0] || '';
const pcSection = voiceover.match(/## 视频二：PC 运营后台全模块[\s\S]*/)?.[0] || '';
assert.match(voiceover, /王阿姨/, 'voiceover names Wang');
assert.match(voiceover, /李伯伯/, 'voiceover names Li');
assert.match(voiceover, /上善若水/, 'voiceover retains Li’s WeChat nickname');
assert.match(voiceover, /进入现有门店预约流程/, 'voiceover names the appointment-entry boundary');
assert.match(voiceover, /本次演示只?到预约页面/, 'voiceover stops the invitee at appointment entry');
assert.doesNotMatch(mobileSection, /继续.*听力测试|已到店|已购机|推荐奖励.*到账/, 'mobile narration excludes hearing progression and referral reward issuance');
assert.doesNotMatch(pcSection, /积分奖励已发放|PURCHASED|ISSUED/, 'PC narration excludes issued reward and purchased claims');
assert.match(mobileSection, /128\s*秒/, 'mobile target duration is 128 seconds');
assert.match(pcSection, /140\s*秒/, 'PC target duration is 140 seconds');

function parseSrt(source, label) {
  const entries = source.trim().split(/\n\s*\n/).map((block) => {
      const match = block.match(/^(\d+)\n(\d\d):(\d\d):(\d\d),(\d\d\d) --> (\d\d):(\d\d):(\d\d),(\d\d\d)\n([\s\S]+)$/);
      assert.ok(match, `${label} cue is valid SRT`);
      const toSeconds = (offset) => Number(match[offset]) * 3600 + Number(match[offset + 1]) * 60 + Number(match[offset + 2]) + Number(match[offset + 3]) / 1000;
      return { index: Number(match[1]), start: toSeconds(2), end: toSeconds(6), text: match[10] };
    });
  assert.ok(entries.length > 0, `${label} has cues`);
  entries.forEach((entry, index) => {
    assert.equal(entry.index, index + 1, `${label} cue numbering is sequential`);
    assert.ok(entry.end > entry.start, `${label} cue ${entry.index} has positive duration`);
    if (index) assert.ok(entry.start >= entries[index - 1].end, `${label} cue ${entry.index} does not overlap`);
  });
  return entries;
}
const v8Final = path.join(demoRoot, 'recordings', 'v8-final', 'final');
const mobileSrt = parseSrt(readFileSync(path.join(v8Final, 'amplifon_mobile_v8_zh.srt'), 'utf8'), 'mobile SRT');
const pcSrt = parseSrt(readFileSync(path.join(v8Final, 'amplifon_pc_v8_zh.srt'), 'utf8'), 'PC SRT');
assert.ok(mobileSrt.at(-1).end >= 127 && mobileSrt.at(-1).end <= 128, 'mobile SRT ends within the 128-second master');
assert.ok(pcSrt.at(-1).end >= 139 && pcSrt.at(-1).end <= 140, 'PC SRT ends within the 140-second master');
assert.match(mobileSrt.map((entry) => entry.text).join('\n'), /预约页面/, 'mobile subtitles reach appointment entry');
assert.doesNotMatch(mobileSrt.map((entry) => entry.text).join('\n'), /听力测试|已到店|已购机|奖励到账/, 'mobile subtitles respect the appointment-entry boundary');
assert.match(pcSrt.map((entry) => entry.text).join('\n'), /推荐关系与待补字段/, 'PC subtitles identify the referral relationship module');
assert.match(pcSection, /BOUND/, 'PC narration keeps the shared record at BOUND');
assert.doesNotMatch(pcSrt.map((entry) => entry.text).join('\n'), /PURCHASED|ISSUED|奖励已发放/, 'PC subtitles exclude reward issuance');

// The external delivery mirror must remain an exact byte-for-byte copy, and
// both subtitle files must tell the explicitly ordered, separate stories.
const mirrorVoiceoverPath = path.join(demoRoot, 'docs', 'demo_voiceover_script.md');
assert.ok(readFileSync(voiceoverPath).equals(readFileSync(mirrorVoiceoverPath)), 'external voiceover mirror is byte-identical to tracked source');
function assertOrderedMarkers(source, markers, label) {
  let cursor = -1;
  for (const marker of markers) {
    const next = source.indexOf(marker, cursor + 1);
    assert.notEqual(next, -1, `${label} contains ${marker}`);
    assert.ok(next > cursor, `${label} orders ${marker}`);
    cursor = next;
  }
}
assertOrderedMarkers(mobileSrt.map((entry) => entry.text).join('\n'), [
  '从会员首页进入推荐有礼', '生成专属邀请海报', '分享后直接打开受邀页', '上善若水',
  '确认邀请来源与服务说明', '接受邀请，建立推荐关系', '优先选择王阿姨服务门店', '进入预约页面，不提交',
  '返回王阿姨会员端', '当前记录 + 历史演示，口径清晰', '服务体验同步提升', '一页查看金卡会员权益', '查看 2,680 积分明细',
  '进入积分商城选品', '核对商品与积分', '确认兑换，余额更新', '完成后前往“我的”',
  '所有个人信息集中查询', '推荐可追踪｜服务更清晰｜兑换成闭环',
], 'mobile SRT');
assertOrderedMarkers(pcSrt.map((entry) => entry.text).join('\n'), [
  '统一入口与权限范围', '总部 Summary 与关键指标', '总部到门店五级下钻',
  '从汇总回到单条证据', '分享渠道采用情况', '推荐关系与待补字段',
  '奖励资格与流水对账', '身份映射与会员分层', '历史关系迁移风险',
  '按需生成经营报告', '可解释规则与审批', '避免误报正常状态',
  '门店权限锁定', '总部发现｜门店执行｜记录验证',
], 'PC SRT');

const capturePath = path.join(demoRoot, 'tools', 'capture_v8_keyframes.mjs');
const captureSource = readFileSync(capturePath, 'utf8');
for (const selector of [
  '[data-referral-verify]', '[data-referral-store-entry]', '[data-store-action="select"]',
  '[data-appointment-entry]', '[data-confirm]', '[data-evidence-body]',
]) assert.ok(captureSource.includes(selector), `capture uses live selector ${selector}`);
for (const deadSelector of [
  'AmplifonReferralDemo.advanceReferral', 'hearing-test.html', 'hearing_', '[data-referral-id="REF-DEMO-001"]',
  '[data-invitee-completion]',
]) assert.ok(!captureSource.includes(deadSelector), `capture excludes retired selector/path ${deadSelector}`);
assert.match(readFileSync(path.join(root, 'shared', 'ops-runtime.js'), 'utf8'), /dataset\.evidenceReferralId/, 'ops runtime exposes a visible evidence referral selector');

console.log(`PASS ${files.length} Phase 1 handoff documents; PASS field/API/test/traceability gates`);
