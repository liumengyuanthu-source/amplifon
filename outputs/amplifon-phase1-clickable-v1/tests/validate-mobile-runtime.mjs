import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mobilePages = ['home', 'service', 'hearing-test', 'benefits', 'code', 'r1', 'r2', 'r3', 'r4', 'points', 'me', 'products', 'product-detail', 'stores', 'store-detail', 'mall', 'mall-product', 'mall-address', 'mall-confirm'];
const requiredRoutes = ['首页', '服务', '会员码', '权益', '我的'];
const requiredActions = ['查看详情', '生成邀请海报', '生成我的邀请海报', '去推荐', '立即预约', '改期', '我的产品', '寻找门店', '积分商城', '接受邀请', '我的邀请进度', '积分明细', '听力档案', '听力测试', '联系验配师', '一键拨打门店电话', '复制邀请码', '活动规则', '先逛逛', '提醒好友'];
const requiredStates = ['default', 'loading', 'empty', 'error', 'permission-denied', 'expired', 'duplicate-binding', 'success'];
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };

for (const page of mobilePages) {
  const source = await readFile(path.join(root, `app/pages/${page}.html`), 'utf8');
  expect(source.includes('../shared/delivery.css'), `${page}.html missing delivery.css`);
  expect(source.includes('../shared/contracts.js'), `${page}.html missing contracts.js`);
  expect(source.includes('../shared/mock-api.js'), `${page}.html missing mock-api.js`);
  expect(source.includes('../shared/prototype-runtime.js'), `${page}.html missing prototype-runtime.js`);
}

const runtimePath = path.join(root, 'app/shared/prototype-runtime.js');
let runtimeSource = '';
try { runtimeSource = await readFile(runtimePath, 'utf8'); } catch (error) { failures.push(`prototype runtime missing: ${error.message}`); }
if (runtimeSource) {
  const sandbox = { window: {}, document: { addEventListener() {} }, URLSearchParams };
  vm.createContext(sandbox);
  vm.runInContext(runtimeSource, sandbox, { filename: 'prototype-runtime.js' });
  const config = sandbox.window.AmplifonPrototypeConfig;
  expect(Boolean(config), 'runtime must expose AmplifonPrototypeConfig');
  for (const label of requiredRoutes) expect(Boolean(config?.nav?.[label]), `navigation missing ${label}`);
  for (const label of requiredActions) expect(Boolean(config?.actions?.[label]), `action missing ${label}`);
  for (const state of requiredStates) expect(config?.states?.includes(state), `state catalog missing ${state}`);
  expect(config?.actions?.['立即预约']?.kind === 'store-support', 'appointment request must use the store/400 fallback without building a new flow');
  expect(config?.actions?.['积分商城']?.kind === 'route', 'existing points mall must be reachable');
  expect(!config?.actions?.['家人授权'], 'family collaboration must not appear in Phase 1 actions');
  expect(config?.phase2Fallback === '联系门店', 'Phase 2 boundary must offer 联系门店 fallback');
}

if (failures.length) {
  console.error(`FAIL mobile runtime (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`PASS ${mobilePages.length} mobile pages wired; PASS navigation/actions; PASS ${requiredStates.length} states; PASS Phase 2 boundaries`);
}
