import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const requiredPages = ['products.html', 'stores.html', 'mall.html', 'mall-product.html', 'mall-address.html', 'mall-confirm.html'];

for (const page of requiredPages) {
  try { await access(path.join(root, 'app/pages', page)); }
  catch { failures.push(`missing existing-capability page ${page}`); }
}

const [brd, runtime, index] = await Promise.all([
  readFile(path.join(root, 'BRD_Phase1.md'), 'utf8'),
  readFile(path.join(root, 'app/shared/prototype-runtime.js'), 'utf8'),
  readFile(path.join(root, 'app/index.html'), 'utf8'),
]);

for (const label of ['我的产品', '寻找门店', '积分商城']) {
  expect(brd.includes(label), `BRD missing ${label}`);
  expect(runtime.includes(`'${label}'`), `runtime missing action ${label}`);
}
expect(!brd.includes('积分商城不进入 Phase 1'), 'BRD still excludes existing points mall');
expect(brd.includes('新的预约') && brd.includes('不在 Phase 1'), 'BRD must exclude only new appointment flow');
expect(brd.includes('家庭协同') && brd.includes('不在 Phase 1'), 'BRD must exclude family collaboration');
expect(index.includes('我的产品') && index.includes('寻找门店') && index.includes('积分商城'), 'delivery hub missing existing capabilities');

if (failures.length) {
  console.error(`FAIL corrected Phase 1 scope (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else console.log(`PASS ${requiredPages.length} existing-capability pages; PASS corrected scope boundaries`);
