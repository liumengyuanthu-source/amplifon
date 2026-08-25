import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DESKTOP_1440, launchBrowser } from './browser-harness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const hqKeys = ['dashboard', 'analytics', 'bindings', 'rewards', 'members', 'reports', 'rules', 'exceptions'];
const storeKeys = ['dashboard', 'bindings', 'rewards', 'members', 'reports'];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function readNavigation(cdp) {
  return cdp.evaluate(`Array.from(document.querySelectorAll('[data-pc-nav]')).map((link) => ({
    key: link.dataset.navKey,
    href: link.getAttribute('href'),
    current: link.getAttribute('aria-current'),
    visible: Boolean(link.offsetWidth && link.offsetHeight)
  }))`);
}

const cdp = await launchBrowser(root);
try {
  await cdp.navigate('dashboard.html', DESKTOP_1440);
  const hq = await readNavigation(cdp);
  check(JSON.stringify(hq.map((item) => item.key)) === JSON.stringify(hqKeys), 'HQ navigation exposes the four-layer semantic module links');
  check(hq.every((item) => item.visible && item.href && !item.href.startsWith('#')), 'HQ navigation links are visible and use real local routes');
  check(hq.find((item) => item.key === 'dashboard')?.current === 'page', 'HQ dashboard exposes aria-current=page');
  check(hq.find((item) => item.key === 'rewards')?.href === 'rewards.html', 'HQ rewards route is canonical');

  if (hq.find((item) => item.key === 'rewards')) {
    await cdp.clickAndWaitForFile('[data-pc-nav][data-nav-key="rewards"]', 'rewards.html');
    const moduleNav = await readNavigation(cdp);
    check(moduleNav.find((item) => item.key === 'rewards')?.current === 'page', 'HQ module preserves current navigation state');
    await cdp.clickAndWaitForFile('[data-pc-nav][data-nav-key="dashboard"]', 'dashboard.html');
  }

  await cdp.navigate('dashboard_store.html', DESKTOP_1440);
  const store = await readNavigation(cdp);
  check(JSON.stringify(store.map((item) => item.key)) === JSON.stringify(storeKeys), 'store navigation exposes only store-authorized operation modules');
  check(store.find((item) => item.key === 'dashboard')?.href === 'dashboard_store.html', 'store dashboard route stays inside the authorized store view');
  check(!store.some((item) => item.href === 'dashboard.html'), 'store navigation never exposes an HQ dashboard route');
  check(store.filter((item) => item.key !== 'dashboard').every((item) => new URL(item.href, 'https://local.invalid/').searchParams.get('scope') === 'store'), 'store module routes preserve scope=store');

  if (store.find((item) => item.key === 'rewards')) {
    await cdp.click('[data-pc-nav][data-nav-key="rewards"]');
    await cdp.waitFor(`location.pathname.endsWith('/rewards.html') && new URLSearchParams(location.search).get('scope') === 'store'`, 'store rewards route with scope');
    const storeModuleNav = await readNavigation(cdp);
    check(storeModuleNav.find((item) => item.key === 'dashboard')?.href === 'dashboard_store.html', 'store module dashboard link remains store-safe');
    check(!storeModuleNav.some((item) => item.href === 'dashboard.html'), 'store module navigation cannot promote to HQ');
    await cdp.clickAndWaitForFile('[data-pc-nav][data-nav-key="dashboard"]', 'dashboard_store.html');
  }

  await cdp.navigate('store-workbench.html', DESKTOP_1440);
  const bindingRuntime = await cdp.evaluate(`({
    hasStore: Boolean(window.AmplifonDemoStore),
    hierarchy: window.AmplifonOrganizationHierarchy?.contractId || null,
    hasRenderer: Boolean(window.AmplifonReferralOps)
  })`);
  check(bindingRuntime.hasStore, 'binding workbench loads the shared DemoStore');
  check(bindingRuntime.hierarchy === 'AMPLIFON-CN-ORG-V2', 'binding workbench loads the canonical four-level organization hierarchy');
  check(bindingRuntime.hasRenderer, 'binding workbench loads the shared referral renderer');
  if (bindingRuntime.hasStore) {
    await cdp.evaluate(`(() => {
      AmplifonDemoStore.reset();
      AmplifonDemoStore.setIdentity('MEMBER');
      ['SHARED','VIEWED','AUTHORIZED','BOUND'].forEach((stage) => AmplifonDemoStore.advanceReferral(stage));
    })()`);
    await cdp.waitFor(`document.querySelector('[data-binding-stage]')?.textContent.trim() === 'BOUND'`, 'binding workbench BOUND state');
  }
  const binding = await cdp.evaluate(`({
    rows: document.querySelectorAll('[data-binding-row]').length,
    text: document.body.innerText,
    referralId: document.querySelector('[data-binding-row]')?.dataset.referralId || null,
    store: document.querySelector('[data-binding-store]')?.textContent.trim() || null,
    reward: document.querySelector('[data-binding-reward]')?.textContent.trim() || null
  })`);
  check(binding.rows === 1 && binding.referralId === 'REF-DEMO-001', 'binding workbench renders one canonical referral record');
  check(binding.store === '徐汇门店', 'binding workbench resolves the canonical store label');
  check(binding.reward === 'NOT_ELIGIBLE', 'binding workbench keeps the BOUND reward ineligible');
  check(!/93 家门店|1,286|64\.2%|41,203|生产环境/.test(binding.text), 'binding workbench removes legacy production-looking fixtures');

  await cdp.navigate('exceptions.html', DESKTOP_1440);
  const hasExceptionContract = await cdp.evaluate(`Boolean(document.querySelector('[data-exception-stage]'))`);
  check(hasExceptionContract, 'exception page exposes the canonical stage contract');
  if (hasExceptionContract) await cdp.waitFor(`document.querySelector('[data-exception-stage]')?.textContent.trim() === 'BOUND'`, 'exception page BOUND state');
  const exceptions = await cdp.evaluate(`({
    rows: document.querySelectorAll('[data-exception-row]').length,
    text: document.body.innerText,
    referralId: document.querySelector('[data-exception-row]')?.dataset.referralId || null,
    outcome: document.querySelector('[data-exception-outcome]')?.textContent.trim() || null,
    store: document.querySelector('[data-exception-store]')?.textContent.trim() || null
  })`);
  check(exceptions.rows === 1 && exceptions.referralId === 'REF-DEMO-001', 'exception page audits the same canonical referral record');
  check(exceptions.outcome === '无需人工处理', 'BOUND/NOT_ELIGIBLE is not presented as a fake exception');
  check(exceptions.store === '徐汇门店', 'exception page uses the same canonical store label');
  check(!/93 家门店|1,286|64\.2%|41,203|生产环境/.test(exceptions.text), 'exception page removes legacy production-looking fixtures');
} finally {
  await cdp.close();
}

if (failures.length) {
  console.error(`FAIL PC clickable runtime (${failures.length})`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS PC HQ and store navigation are fully clickable and scope-safe');
}
