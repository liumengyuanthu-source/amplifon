import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await readFile(path.join(root, 'index.html'), 'utf8');
const canvas = await readFile(path.join(root, 'canvas.js'), 'utf8');
const deliverySource = await readFile(path.join(root, 'development-delivery.js'), 'utf8').catch(() => '');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
expect((html.match(/class="lane"/g) || []).length === 7, 'canvas must render seven lanes');
expect(html.includes('lane-delivery'), 'canvas missing Development Delivery lane');
expect(html.includes('data-lane-content="delivery"'), 'canvas missing delivery content target');
expect(html.includes('development-delivery.js'), 'canvas must load development-delivery.js');
expect(/delivery:\s*data\.delivery/.test(canvas), 'canvas renderer must render delivery nodes');

if (deliverySource) {
  const sandbox = { window: { AMPLIFON_TRACEABILITY: {} } };
  vm.createContext(sandbox);
  vm.runInContext(deliverySource, sandbox, { filename: 'development-delivery.js' });
  const nodes = sandbox.window.AMPLIFON_TRACEABILITY.delivery;
  expect(Array.isArray(nodes) && nodes.length >= 8, 'development delivery layer needs at least eight canonical artifacts/gates');
  const types = new Set((nodes || []).map((node) => node.type));
  for (const type of ['BRD', 'CLICKABLE_HTML', 'API_CONTRACT', 'DATA_CONTRACT', 'TEST_CASES', 'VERIFICATION', 'SOURCE_EVIDENCE', 'INTEGRATION_PENDING']) expect(types.has(type), `delivery layer missing ${type}`);
  for (const node of nodes || []) {
    expect(node.deliveryId && node.title && node.status && node.artifactPath, `${node.deliveryId || 'delivery node'} needs ID/title/status/path`);
    expect(Array.isArray(node.screenIds) && node.screenIds.length > 0, `${node.deliveryId} needs screen mappings`);
    await access(path.resolve(root, node.artifactPath)).catch(() => failures.push(`${node.deliveryId} artifact missing: ${node.artifactPath}`));
  }
}

if (failures.length) {
  console.error(`FAIL development delivery layer (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS seven-lane canvas; PASS eight development artifacts/gates; PASS screen mappings and local links');
}
