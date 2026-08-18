import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const traceabilityPath = path.join(canvasDirectory, 'traceability-data.js');
const shellPath = path.join(canvasDirectory, 'page-shell.js');
const designSystemPath = path.join(canvasDirectory, 'design-system.css');
const targetIds = [
  'MP-HOME-01',
  'MP-SERVICE-01',
  'MP-BENEFITS-01',
  'MP-MEMBER-CODE-01',
  'MP-MY-01',
];
const activeTabs = {
  'MP-HOME-01': 'home',
  'MP-SERVICE-01': 'service',
  'MP-BENEFITS-01': 'benefits',
  'MP-MEMBER-CODE-01': '',
  'MP-MY-01': 'my',
};
const canonicalAttributes = {
  'data-screen-id': (screen) => screen.screenId,
  'data-personas': (screen) => screen.personas.join(' '),
  'data-journeys': (screen) => screen.journeys.join(' '),
  'data-scenarios': (screen) => screen.scenarios.join(' '),
  'data-usecases': (screen) => screen.useCases.join(' '),
  'data-criteria': (screen) => screen.criteria.join(' '),
  'data-phase': (screen) => screen.phase,
  'data-required-states': (screen) => screen.requiredStates.join(' '),
};
const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attributeValue = (tag, name) => tag.match(new RegExp(`\\b${escapeRegExp(name)}=(['"])(.*?)\\1`, 'i'))?.[2];
const cssRuleBody = (source, selector) => {
  for (const match of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (match[1].split(',').some((part) => part.trim().includes(selector))) return match[2];
  }
  return '';
};

const traceabilitySource = await readFile(traceabilityPath, 'utf8');
const traceabilitySandbox = { window: {} };
vm.createContext(traceabilitySandbox);
vm.runInContext(traceabilitySource, traceabilitySandbox, { filename: traceabilityPath });
const data = traceabilitySandbox.window.AMPLIFON_TRACEABILITY;
const designSystemSource = await readFile(designSystemPath, 'utf8');

expect(Boolean(data), 'traceability-data.js must expose window.AMPLIFON_TRACEABILITY');
const canonicalScreens = targetIds.map((screenId) => data?.screens?.filter((screen) => screen.screenId === screenId) ?? []);
for (let index = 0; index < targetIds.length; index += 1) {
  expect(canonicalScreens[index].length === 1, `${targetIds[index]} must occur exactly once in canonical data`);
}

let shellSource = '';
try {
  await access(shellPath, constants.R_OK);
  shellSource = await readFile(shellPath, 'utf8');
} catch (error) {
  failures.push(`missing shared page shell: ${error.message}`);
}

if (shellSource) {
  const shellSandbox = { window: {}, console };
  vm.createContext(shellSandbox);
  try {
    vm.runInContext(shellSource, shellSandbox, { filename: shellPath });
  } catch (error) {
    failures.push(`page-shell.js must evaluate without a browser DOM: ${error.message}`);
  }
  const navigation = shellSandbox.window.AMPLIFON_PAGE_SHELL?.navigation;
  const shellContract = shellSandbox.window.AMPLIFON_PAGE_SHELL;
  const tabIds = navigation?.tabs?.map((tab) => tab.id);
  const tabHrefs = navigation?.tabs?.map((tab) => tab.href);
  expect(JSON.stringify(tabIds) === JSON.stringify(['home', 'service', 'benefits', 'my']), 'navigation must expose exactly four tabs in order: home, service, benefits, my');
  expect(JSON.stringify(tabHrefs) === JSON.stringify(['mp-home-01.html', 'mp-service-01.html', 'mp-benefits-01.html', 'mp-my-01.html']), 'four tabs must use canonical relative page links');
  expect(navigation?.memberCode?.href === 'mp-member-code-01.html', 'floating member code must use the canonical relative page link');
  expect(navigation?.memberCode?.selfScreenId === 'MP-MEMBER-CODE-01', 'member-code navigation contract must identify the self page for omission');
  expect(!tabIds?.includes('member-code'), 'member code must not be a fifth tab');
  expect(JSON.stringify(shellContract?.stateContractFields) === JSON.stringify(['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']), 'state evidence panel must expose the six canonical state-contract fields');
  expect(Object.keys(shellContract?.actionFeedback ?? {}).length >= 5, 'shared shell must expose feedback contracts for page actions');
  expect(/min-height\s*:\s*var\(--control-height\)/i.test(shellSource), 'page shell controls must use the 48px Care UI control token');
  expect(/min-height\s*:\s*var\(--touch-target\)/i.test(shellSource), 'page shell important touch targets must use the 60px Care UI touch token');
  expect(/\.page-device-stage\s*>\s*\.care-tabs\s*\{[^}]*position\s*:\s*absolute[^}]*bottom\s*:\s*var\(--space-2\)/is.test(shellSource), 'desktop tab bar must be an absolute overlay at the device-stage bottom');
  expect(/\.page-device-stage\s*>\s*\.care-member-code\s*\{[^}]*position\s*:\s*absolute[^}]*bottom\s*:\s*calc\(var\(--space-2\)\s*\+\s*var\(--touch-target\)\s*\+\s*var\(--space-6\)\s*\+\s*1px\)/is.test(shellSource), 'desktop member code must clear the tab bar by the 24px spacing token plus rendering compensation');
  expect(/@media\s*\(max-width:\s*820px\)[\s\S]*?\.page-device-stage\s*>\s*\.care-member-code\s*\{[^}]*position\s*:\s*fixed[^}]*top\s*:\s*var\(--space-2\)[^}]*bottom\s*:\s*auto/is.test(shellSource), 'mobile member code must move to the reserved topbar safe area');
  expect(/@media\s*\(max-width:\s*820px\)[\s\S]*?\.page-lab__topbar\s*\{[^}]*padding-right\s*:\s*calc\(64px\s*\+\s*var\(--space-6\)\)/is.test(shellSource), 'mobile topbar must reserve horizontal space for the member-code action');
  expect(/root\.dataset\.screenId\s*===\s*navigation\.memberCode\.selfScreenId/.test(shellSource), 'shared shell must explicitly omit the member-code self-link on its destination page');
  expect(/stage\.append\(device,\s*tabs\)/.test(shellSource) && /stage\.append\(memberCodeLink\)/.test(shellSource), 'tab bar must always render while the member-code overlay remains conditional');
  expect(/data-navigation-geometry/.test(shellSource) && /data-member-code-tab-gap/.test(shellSource), 'shared shell must write runtime navigation geometry evidence');
  expect(/selftest/.test(shellSource) && /data-selftest-state-transition/.test(shellSource), 'shared shell must expose the deterministic local action selftest probe');
  expect(/role['"],\s*['"]status['"]/.test(shellSource) && /data-action/.test(shellSource), 'page shell must create visible role=status action feedback');
  expect(/root\.addEventListener\(['"]click['"]/.test(shellSource) && /closest\(['"]\[data-action\]['"]\)/.test(shellSource), 'page shell must delegate actionable page-button clicks');
  expect(/data-state-contract-panel/.test(shellSource) && /data-state-contract-field/.test(shellSource), 'page shell must render a current-state evidence panel');
  expect(/screen\?\.states\?\.find\(\(item\)\s*=>\s*item\.stateId\s*===\s*stateId\)/.test(shellSource), 'state evidence panel must read the selected contract from screen.states');
  for (const selector of ['.state-copy', '.identity-note', '.scope-note', '.phase2-preview p', '.page-action-feedback']) {
    expect(/font-size\s*:\s*var\(--font-body\)/.test(cssRuleBody(shellSource, selector)), `${selector} must use the 18px body token inside the device`);
  }
  expect(!/\.screen-intro\s+\.care-title\s*\{[^}]*max-width\s*:\s*12ch/is.test(shellSource), 'screen titles must not be forced into the orphan-prone 12ch width');
  for (const match of shellSource.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/gi)) {
    expect(Number(match[1]) >= 14, `page-shell.js contains forbidden ${match[1]}px font-size`);
  }
}

for (const selector of ['.care-card__body', '.care-professional-card__details', '.care-store-card__details', '.care-report-card__details', '.care-empty-state__message', '.care-error-state__message']) {
  expect(/font-size\s*:\s*var\(--font-body\)/.test(cssRuleBody(designSystemSource, selector)), `${selector} must use the 18px body token inside the device`);
}

const memberCodeScreen = data?.screens?.find((screen) => screen.screenId === 'MP-MEMBER-CODE-01');
expect(memberCodeScreen?.requiredStates?.includes('offline'), 'MP-MEMBER-CODE-01 required-state baseline must include offline');
expect(memberCodeScreen?.states?.some((state) => state.stateId === 'offline'), 'MP-MEMBER-CODE-01 canonical states must include offline');

for (const screenList of canonicalScreens) {
  const screen = screenList[0];
  if (!screen) continue;
  const pagePath = path.resolve(canvasDirectory, screen.htmlPath);
  let html = '';
  try {
    await access(pagePath, constants.R_OK);
    html = await readFile(pagePath, 'utf8');
  } catch (error) {
    failures.push(`${screen.screenId} page path is missing or unreadable: ${screen.htmlPath} (${error.message})`);
    continue;
  }

  expect(/<!doctype html>/i.test(html), `${screen.screenId} must be an independent HTML document`);
  expect(html.includes('<link rel="stylesheet" href="../design-system.css">'), `${screen.screenId} must use the relative Care UI stylesheet`);
  expect(html.includes('<script src="../traceability-data.js"></script>'), `${screen.screenId} must load canonical data with a relative script path`);
  expect(html.includes('<script src="../page-shell.js"></script>'), `${screen.screenId} must load the shared page shell with a relative script path`);
  expect(!/\b(?:fetch|XMLHttpRequest)\s*\(/.test(html), `${screen.screenId} must remain file:// compatible without network reads`);
  expect(!/(?:src|href)=["']https?:\/\//i.test(html), `${screen.screenId} must not use CDN or remote assets`);

  const rootPattern = new RegExp(`<main\\b[^>]*\\bid=(['"])${escapeRegExp(screen.screenId)}\\1[^>]*>`, 'i');
  const rootTag = html.match(rootPattern)?.[0] ?? '';
  expect(Boolean(rootTag), `${screen.screenId} must have one canonical <main> root with id="${screen.screenId}"`);
  expect((html.match(new RegExp(`\\sid=(['"])${escapeRegExp(screen.screenId)}\\1`, 'gi')) ?? []).length === 1, `${screen.screenId} root id must occur exactly once`);
  for (const [attribute, deriveExpected] of Object.entries(canonicalAttributes)) {
    const actual = attributeValue(rootTag, attribute);
    const expected = deriveExpected(screen);
    expect(actual === expected, `${screen.screenId} ${attribute} must exactly equal "${expected}"; found "${actual ?? '(missing)'}"`);
  }
  expect(attributeValue(rootTag, 'data-active-tab') === activeTabs[screen.screenId], `${screen.screenId} data-active-tab must match the four-tab IA`);
  expect(attributeValue(rootTag, 'data-shell-navigation') === 'care-four-tabs', `${screen.screenId} must opt into the shared four-tab shell`);

  for (const stateId of screen.requiredStates) {
    const statePattern = new RegExp(`\\bdata-state-view=(['"])${escapeRegExp(stateId)}\\1`, 'i');
    expect(statePattern.test(html), `${screen.screenId} is missing required state view: ${stateId}`);
  }
  for (const state of screen.states) {
    const statePattern = new RegExp(`\\bdata-state-view=(['"])${escapeRegExp(state.stateId)}\\1`, 'i');
    expect(statePattern.test(html), `${screen.screenId} canonical state lacks a visible state view: ${state.stateId}`);
    for (const field of ['message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']) {
      expect(typeof state[field] === 'string' && state[field].trim() !== '', `${screen.screenId}.${state.stateId}.${field} must be available to the state evidence panel`);
    }
  }
  expect(/\bdata-state-view=(['"])[a-z0-9-]+\1/i.test(html), `${screen.screenId} must expose auditable state views`);
  expect(!/立即预约/.test(html), `${screen.screenId} must not contain a Phase 1 “立即预约” CTA`);
  for (const match of html.matchAll(/<(?:a|button)\b([^>]*)>([\s\S]*?)<\/(?:a|button)>/gi)) {
    const attrs = match[1];
    const text = match[2].replace(/<[^>]+>/g, '').trim();
    if (/care-button--primary/.test(attrs)) expect(!/预约/.test(text), `${screen.screenId} must not present booking as a primary CTA: ${text}`);
  }
  const pageButtons = [...html.matchAll(/<button\b([^>]*)>/gi)].map((match) => match[1]);
  const enabledButtons = pageButtons.filter((attributes) => !/\bdisabled\b/i.test(attributes));
  expect(enabledButtons.length > 0, `${screen.screenId} must expose at least one actionable page button`);
  for (const attributes of enabledButtons) {
    expect(/\bdata-action=(['"])[a-z0-9-]+\1/i.test(attributes), `${screen.screenId} has a dead enabled button without data-action: <button${attributes}>`);
  }
  for (const match of html.matchAll(/font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)px/gi)) {
    expect(Number(match[1]) >= 14, `${screen.screenId} contains forbidden ${match[1]}px font-size`);
  }
}

const loadedPaths = canonicalScreens.flatMap((items) => items.map((screen) => screen.htmlPath));
expect(new Set(loadedPaths).size === targetIds.length, 'the five canonical screens must resolve to five distinct page paths');

if (failures.length) {
  console.error(`FAIL page contract validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS 5 canonical roots/states; PASS action/state evidence; PASS Phase 1 scope; PASS navigation clearance; PASS Care UI body sizing');
}
