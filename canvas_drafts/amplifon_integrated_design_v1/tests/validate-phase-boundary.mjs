import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const canvasDirectory = path.resolve(testDirectory, '..');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attributeValue = (tag, name) => tag.match(new RegExp(`\\b${escapeRegExp(name)}=(['"])(.*?)\\1`, 'i'))?.[2];
const cssRuleBody = (source, selector) => source.match(new RegExp(`${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`, 'i'))?.[1] ?? '';
const pixelValue = (body, property) => Number(body.match(new RegExp(`(?:^|;)\\s*${escapeRegExp(property)}\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)px`, 'i'))?.[1]);

const dataSource = await readFile(path.join(canvasDirectory, 'traceability-data.js'), 'utf8');
const sandbox = { window: {}, globalThis: {} };
vm.createContext(sandbox);
vm.runInContext(dataSource, sandbox, { filename: 'traceability-data.js' });
const data = sandbox.window.AMPLIFON_TRACEABILITY;

const phase1Screens = data.screens.filter((screen) => screen.phase === 'Phase 1' || screen.phase === 'Conditional');
const phase2Screens = data.screens.filter((screen) => screen.phase === 'Phase 2');
const expectedPhase2 = [
  ['P2-APPOINTMENT-01', 'pages/p2-appointment-01.html', 'KIMI-08'],
  ['P2-APPOINTMENT-02', 'pages/p2-appointment-02.html', 'KIMI-09'],
  ['P2-APPOINTMENT-03', 'pages/p2-appointment-03.html', 'KIMI-10'],
  ['P2-APPOINTMENT-04', 'pages/p2-appointment-04.html', 'KIMI-11'],
  ['P2-FAMILY-01', 'pages/p2-family-01.html', 'KIMI-12'],
  ['P2-FAMILY-02', 'pages/p2-family-02.html', 'KIMI-13'],
  ['P2-FAMILY-03', 'pages/p2-family-03.html', 'KIMI-14'],
];

expect(phase1Screens.length === 28, `expected 28 Phase 1/Conditional screens, found ${phase1Screens.length}`);
expect(phase2Screens.length === 7, `expected 7 Phase 2 screens, found ${phase2Screens.length}`);

const phase2Ids = new Set(phase2Screens.map((screen) => screen.screenId));
let phase2SwitchButtonCount = 0;
for (const chain of Object.values(data.chains)) {
  for (const screenId of chain.screens ?? []) {
    expect(!phase2Ids.has(screenId), `${chain.chainId} directly includes Phase 2 screen ${screenId}`);
  }
}

for (const screen of phase1Screens) {
  const pagePath = path.join(canvasDirectory, screen.htmlPath);
  const html = await readFile(pagePath, 'utf8');
  const directLinks = [...html.matchAll(/\b(?:href|src)=(['"])(.*?)\1/gi)]
    .map((match) => match[2])
    .filter((target) => /(?:^|\/)p2-(?:appointment|family)-\d+\.html(?:[?#].*)?$/i.test(target));
  expect(directLinks.length === 0, `${screen.screenId} directly links Phase 2 page(s): ${directLinks.join(', ')}`);
}

for (const [screenId, htmlPath, sourceId] of expectedPhase2) {
  const screen = phase2Screens.find((item) => item.screenId === screenId);
  expect(Boolean(screen), `missing canonical Phase 2 screen ${screenId}`);
  if (!screen) continue;
  expect(screen.htmlPath === htmlPath, `${screenId}.htmlPath must be ${htmlPath}; found ${screen.htmlPath}`);
  expect(screen.source?.sourceId === sourceId, `${screenId} must trace to ${sourceId}`);
  expect(screen.readiness === 'future-preview', `${screenId} must remain future-preview`);

  const pagePath = path.join(canvasDirectory, htmlPath);
  try {
    await access(pagePath, constants.R_OK);
  } catch {
    failures.push(`${screenId} page is missing or unreadable: ${htmlPath}`);
    continue;
  }
  const html = await readFile(pagePath, 'utf8');
  expect(/<!doctype html>/i.test(html), `${screenId} must be an independent HTML document`);
  const root = html.match(new RegExp(`<main\\b[^>]*\\bid=(['"])${escapeRegExp(screenId)}\\1[^>]*>`, 'i'))?.[0] ?? '';
  expect(Boolean(root), `${screenId} requires one canonical <main id="${screenId}"> root`);
  const expectedAttributes = {
    'data-screen-id': screen.screenId,
    'data-personas': screen.personas.join(' '),
    'data-journeys': screen.journeys.join(' '),
    'data-scenarios': screen.scenarios.join(' '),
    'data-usecases': screen.useCases.join(' '),
    'data-criteria': screen.criteria.join(' '),
    'data-phase': screen.phase,
    'data-visual-source': sourceId,
  };
  for (const [name, expected] of Object.entries(expectedAttributes)) {
    expect(attributeValue(root, name) === expected, `${screenId} ${name} must exactly equal "${expected}"`);
  }
  expect((html.match(/Phase 2 概念稿\s*\/\s*不是本期承诺/g) ?? []).length >= 2, `${screenId} must show the Phase 2 boundary at least twice`);
  expect(/data-phase-warning=(['"])top\1/i.test(html), `${screenId} requires a top boundary banner`);
  expect(/data-phase-warning=(['"])bottom\1/i.test(html), `${screenId} requires a bottom boundary banner`);
  expect(/data-assumption-boundary/i.test(html), `${screenId} must expose its assumption boundary`);
  expect(/待确认/.test(html), `${screenId} must mark unresolved facts as 待确认`);
  expect(!/\b(?:fetch|XMLHttpRequest)\s*\(/.test(html), `${screenId} must remain file:// compatible`);
  expect(!/(?:src|href)=(['"])https?:\/\//i.test(html), `${screenId} must not use remote assets or scripts`);
  phase2SwitchButtonCount += [...html.matchAll(/<button\b[^>]*class=(['"])[^'"]*\bp2-switch\b[^'"]*\1[^>]*>/gi)].length;

  for (const match of html.matchAll(/\b(?:href|src)=(['"])(.*?)\1/gi)) {
    const target = match[2].trim();
    if (!target || target.startsWith('#') || /^(?:https?:|data:|mailto:|tel:|javascript:)/i.test(target)) continue;
    const targetWithoutFragment = target.split(/[?#]/, 1)[0];
    if (!targetWithoutFragment) continue;
    const resolvedTarget = path.resolve(path.dirname(pagePath), targetWithoutFragment);
    try {
      await access(resolvedTarget, constants.R_OK);
    } catch {
      failures.push(`${screenId} has a missing local dependency: ${target}`);
    }
  }
}

expect(phase2SwitchButtonCount >= 3, `expected at least 3 semantic Phase 2 permission switch buttons, found ${phase2SwitchButtonCount}`);

const phase2Css = await readFile(path.join(canvasDirectory, 'phase2-pages.css'), 'utf8');
const switchRule = cssRuleBody(phase2Css, '.p2-switch');
expect(pixelValue(switchRule, 'width') >= 60, `.p2-switch actual width must be at least 60px; found ${pixelValue(switchRule, 'width') || '(missing)'}`);
expect(pixelValue(switchRule, 'min-height') >= 60, `.p2-switch actual min-height must be at least 60px; found ${pixelValue(switchRule, 'min-height') || '(missing)'}`);
expect(/\.p2-switch:focus-visible\s*\{[^}]*box-shadow\s*:/i.test(phase2Css), '.p2-switch requires an explicit visible keyboard focus treatment');

const canvasSource = await readFile(path.join(canvasDirectory, 'canvas.js'), 'utf8');
expect(/data-reference-gate/.test(canvasSource), 'Phase 2 screen cards must expose a data-reference-gate marker');
expect(/reference-gate/.test(canvasSource), 'Phase 2 screen cards must be visibly marked as reference-gate');

if (failures.length) {
  console.error(`FAIL Phase boundary validation (${failures.length} issues):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('PASS no Phase 2 links in Phase 1 main chain; PASS 7 canonical future-reference pages; PASS reference gate');
}
