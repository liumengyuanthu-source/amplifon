import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const canvasDir = path.resolve(testDir, '..');
const dataPath = path.join(canvasDir, 'traceability-data.js');
const manifestPath = path.join(canvasDir, 'references', 'source-manifest.js');
const problems = [];

const fail = (message) => problems.push(message);
const recordIds = (items, field, collection) => {
  const seen = new Set();
  for (const item of items) {
    const id = item?.[field];
    if (!id || typeof id !== 'string') fail(`${collection} has an item without ${field}`);
    else if (seen.has(id)) fail(`duplicate ${collection} ID: ${id}`);
    else seen.add(id);
  }
  return seen;
};
const assertReferences = (owner, field, ids, targetIds) => {
  if (!Array.isArray(ids)) return fail(`${owner}.${field} must be an array`);
  for (const id of ids) if (!targetIds.has(id)) fail(`${owner}.${field} references missing ID: ${id}`);
};
const assertExactIds = (collection, actual, expected) => {
  if (actual.size !== expected.length) fail(`${collection} expected ${expected.length} IDs, found ${actual.size}`);
  for (const id of expected) if (!actual.has(id)) fail(`${collection} missing confirmed ID: ${id}`);
};
const assertChineseText = (item, collection, idField) => {
  const owner = `${collection} ${item?.[idField] ?? '(missing)'}`;
  for (const field of ['title', 'acceptance']) {
    if (typeof item?.[field] !== 'string' || item[field].trim() === '') fail(`${owner}.${field} must be a non-empty string`);
    else if (!/[\u3400-\u9fff]/.test(item[field])) fail(`${owner}.${field} must contain Chinese text`);
  }
};
const normalizeChain = (chain) => ({
  chainId: chain?.chainId,
  personas: [...(chain?.personas ?? [])].sort(),
  journeys: [...(chain?.journeys ?? [])].sort(),
  scenarios: [...(chain?.scenarios ?? [])].sort(),
  useCases: [...(chain?.useCases ?? [])].sort(),
  // Screen order expresses the directional end-to-end flow and must not be normalized.
  screens: [...(chain?.screens ?? [])],
});
const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);

if (!existsSync(dataPath)) {
  fail(`missing data file: ${dataPath}`);
} else {
  try {
    const source = await readFile(dataPath, 'utf8');
    const sandbox = { window: {}, globalThis: {} };
    vm.createContext(sandbox);
    vm.runInContext(source, sandbox, { filename: dataPath });
    const data = sandbox.window.AMPLIFON_TRACEABILITY;

    if (!data || typeof data !== 'object') {
      fail('traceability data must assign window.AMPLIFON_TRACEABILITY');
    } else {
      const requiredTopLevel = ['schemaVersion', 'decisions', 'personas', 'journeys', 'scenarios', 'useCases', 'criteria', 'screens', 'chains', 'sources'];
      for (const key of requiredTopLevel) if (!(key in data)) fail(`missing top-level key: ${key}`);
      if (data.schemaVersion !== '1.0.0') fail(`unexpected schemaVersion: ${data.schemaVersion}`);

      const personaIds = recordIds(data.personas ?? [], 'personaId', 'persona');
      const journeyIds = recordIds(data.journeys ?? [], 'journeyId', 'journey');
      const scenarioIds = recordIds(data.scenarios ?? [], 'scenarioId', 'scenario');
      const useCaseIds = recordIds(data.useCases ?? [], 'useCaseId', 'use case');
      const criteriaIds = recordIds(data.criteria ?? [], 'criterionId', 'criterion');
      const screenIds = recordIds(data.screens ?? [], 'screenId', 'screen');
      const decisionIds = recordIds(data.decisions ?? [], 'decisionId', 'decision');

      for (const [items, collection, idField] of [
        [data.decisions ?? [], 'decision', 'decisionId'],
        [data.personas ?? [], 'persona', 'personaId'],
        [data.journeys ?? [], 'journey', 'journeyId'],
        [data.scenarios ?? [], 'scenario', 'scenarioId'],
        [data.useCases ?? [], 'use case', 'useCaseId'],
        [data.criteria ?? [], 'criterion', 'criterionId'],
      ]) for (const item of items) assertChineseText(item, collection, idField);

      assertExactIds('persona', personaIds, ['PER-01', 'PER-02', 'PER-03', 'PER-04', 'PER-05']);
      assertExactIds('journey', journeyIds, ['J01', 'J02', 'J03', 'J04', 'J05', 'J06', 'J07', 'J08']);
      assertExactIds('scenario', scenarioIds, ['SCN-01', 'SCN-02', 'SCN-03', 'SCN-04']);
      assertExactIds('use case', useCaseIds, ['UC-01', 'UC-02', 'UC-03', 'UC-04', 'UC-05', 'UC-06']);
      assertExactIds('review criterion', new Set([...criteriaIds].filter((id) => /^R[1-5]$/.test(id))), ['R1', 'R2', 'R3', 'R4', 'R5']);
      assertExactIds('Q criterion', new Set([...criteriaIds].filter((id) => id.startsWith('Q-'))), ['Q-SCOPE-01', 'Q-UX-01', 'Q-UX-02', 'Q-UX-03', 'Q-UX-04', 'Q-UX-05', 'Q-UX-06', 'Q-UX-07', 'Q-FE-01', 'Q-FE-02', 'Q-SEC-02', 'Q-SEC-03', 'Q-SEC-04', 'Q-OPS-01', 'Q-OPS-02', 'Q-OPS-03', 'Q-OPS-04', 'Q-OPS-05', 'Q-OPS-06', 'Q-OPS-07', 'Q-OPS-08']);
      assertExactIds('screen', screenIds, ['MP-HOME-01', 'MP-SERVICE-01', 'MP-HEARING-TEST-01', 'MP-BENEFITS-01', 'MP-MEMBER-CODE-01', 'MP-REFERRAL-01', 'MP-REFERRAL-02', 'MP-REFERRAL-03', 'MP-REFERRAL-04', 'MP-POINTS-01', 'MP-MY-01', 'MP-PRODUCTS-01', 'MP-PRODUCT-DETAIL-01', 'MP-STORES-01', 'MP-STORE-DETAIL-01', 'MP-MALL-01', 'MP-MALL-PRODUCT-01', 'MP-MALL-ADDRESS-01', 'MP-MALL-CONFIRM-01', 'PC-DASHBOARD-01', 'PC-STORE-01', 'PC-EXCEPTION-01', 'PC-ANALYTICS-01', 'PC-REWARDS-01', 'PC-MEMBERS-01', 'PC-AMBASSADORS-01', 'PC-REPORTS-01', 'PC-RULES-01', 'P2-APPOINTMENT-01', 'P2-APPOINTMENT-02', 'P2-APPOINTMENT-03', 'P2-APPOINTMENT-04', 'P2-FAMILY-01', 'P2-FAMILY-02', 'P2-FAMILY-03']);

      const allIds = new Set();
      for (const [name, ids] of Object.entries({ personaIds, journeyIds, scenarioIds, useCaseIds, criteriaIds, screenIds, decisionIds })) {
        for (const id of ids) {
          if (allIds.has(id)) fail(`ID is reused across collections: ${id} (${name})`);
          allIds.add(id);
        }
      }

      for (const screen of data.screens ?? []) {
        const owner = `screen ${screen.screenId ?? '(missing)'}`;
        for (const field of ['screenId', 'title', 'phase', 'source', 'personas', 'journeys', 'scenarios', 'useCases', 'states', 'criteria', 'htmlPath', 'readiness', 'decision', 'legacyAliases']) {
          if (!(field in screen)) fail(`${owner} missing required field: ${field}`);
        }
        assertReferences(owner, 'personas', screen.personas, personaIds);
        assertReferences(owner, 'journeys', screen.journeys, journeyIds);
        assertReferences(owner, 'scenarios', screen.scenarios, scenarioIds);
        assertReferences(owner, 'useCases', screen.useCases, useCaseIds);
        assertReferences(owner, 'criteria', screen.criteria, criteriaIds);
        if (!decisionIds.has(screen.decision)) fail(`${owner}.decision references missing ID: ${screen.decision}`);
        if (!screen.source?.sourceId || typeof screen.source.sourceId !== 'string') fail(`${owner}.source.sourceId is required`);
        if (!Array.isArray(screen.states) || screen.states.length === 0) fail(`${owner}.states must be a non-empty array`);
        for (const state of screen.states ?? []) {
          for (const field of ['stateId', 'label', 'message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']) {
            if (typeof state?.[field] !== 'string' || state[field].trim() === '') fail(`${owner}.states.${state?.stateId ?? '(missing)'}.${field} must be a non-empty string`);
          }
        }
        if (!Array.isArray(screen.legacyAliases)) fail(`${owner}.legacyAliases must be an array`);
        if (screen.phase === 'Phase 1' || screen.phase === 'Conditional') {
          if (!Array.isArray(screen.requiredStates) || screen.requiredStates.length === 0) fail(`${owner}.requiredStates must define an auditable baseline`);
          else {
            const baselineFromMap = data.stateBaselines?.[screen.screenId];
            if (!Array.isArray(baselineFromMap) || !sameJson(screen.requiredStates, baselineFromMap)) fail(`${owner}.requiredStates must mirror stateBaselines.${screen.screenId}`);
            const uniqueRequiredStates = new Set(screen.requiredStates);
            if (uniqueRequiredStates.size !== screen.requiredStates.length) fail(`${owner}.requiredStates contains duplicates`);
            for (const globalState of ['default', 'loading', 'empty', 'success', 'error', 'unavailable', 'manual-fallback']) {
              if (!screen.requiredStates.includes(globalState)) fail(`${owner}.requiredStates missing applicable global state: ${globalState}`);
            }
            for (const requiredState of screen.requiredStates) {
              if (typeof requiredState !== 'string' || !/^[a-z0-9-]+$/.test(requiredState)) fail(`${owner}.requiredStates contains invalid ID: ${requiredState}`);
            }
            const covered = screen.requiredStates.filter((stateId) => screen.states.some((state) => state.stateId === stateId)).length;
            const percentage = Math.round((covered / screen.requiredStates.length) * 100);
            if (!Number.isInteger(percentage) || percentage < 0 || percentage > 100) fail(`${owner} has invalid state coverage math`);
          }
        }
        if (screen.phase === 'Phase 1' || screen.phase === 'Conditional') {
          for (const field of ['personas', 'journeys', 'useCases', 'criteria', 'states']) {
            if (!Array.isArray(screen[field]) || screen[field].length === 0) fail(`${owner} requires non-empty ${field}`);
          }
        }
      }
      const specialtyBaselines = {
        'MP-SERVICE-01': ['has-status', 'no-record', 'stale-data', 'store-contact-fallback'],
        'MP-BENEFITS-01': ['available', 'near-available', 'expired', 'used', 'temporarily-unavailable'],
        'MP-REFERRAL-02': ['generating', 'ready', 'failed', 'retry', 'invite-code-fallback'],
        'MP-REFERRAL-03': ['checking', 'eligible', 'existing-member', 'protection-conflict', 'authorization-denied', 'expired', 'bound'],
        'MP-REFERRAL-04': ['bound', 'waiting-test', 'test-settling', 'purchased', 'awarded', 'delayed', 'returned'],
      };
      for (const [screenId, requiredSpecialtyStates] of Object.entries(specialtyBaselines)) {
        const screen = (data.screens ?? []).find((item) => item.screenId === screenId);
        for (const stateId of requiredSpecialtyStates) if (!screen?.requiredStates?.includes(stateId)) fail(`screen ${screenId}.requiredStates missing specialty state: ${stateId}`);
      }
      const phase1OrConditional = (data.screens ?? []).filter((screen) => screen.phase === 'Phase 1' || screen.phase === 'Conditional');
      const phase2 = (data.screens ?? []).filter((screen) => screen.phase === 'Phase 2');
      if (phase1OrConditional.length !== 28) fail(`expected 28 Phase 1/Conditional screens, found ${phase1OrConditional.length}`);
      if (phase2.length !== 7) fail(`expected 7 Phase 2 screens, found ${phase2.length}`);

      const chainList = Object.values(data.chains ?? {});
      if (chainList.length !== 4) fail(`expected 4 trace chains, found ${chainList.length}`);
      const chainIds = recordIds(chainList, 'chainId', 'trace chain');
      for (const chain of chainList) {
        const owner = `chain ${chain?.chainId ?? '(missing)'}`;
        assertReferences(owner, 'personas', chain?.personas, personaIds);
        assertReferences(owner, 'journeys', chain?.journeys, journeyIds);
        assertReferences(owner, 'scenarios', chain?.scenarios, scenarioIds);
        assertReferences(owner, 'useCases', chain?.useCases, useCaseIds);
        assertReferences(owner, 'screens', chain?.screens, screenIds);
      }
      const expectedChains = {
        phase1MainChain: { chainId: 'CHAIN-01', personas: ['PER-01'], journeys: ['J01', 'J02', 'J08'], scenarios: ['SCN-01'], useCases: ['UC-01'], screens: ['MP-REFERRAL-01', 'MP-REFERRAL-02', 'MP-REFERRAL-04'] },
        referralBindingChain: { chainId: 'CHAIN-02', personas: ['PER-02'], journeys: ['J02', 'J03', 'J04'], scenarios: ['SCN-01'], useCases: ['UC-02'], screens: ['MP-REFERRAL-03'] },
        benefitsStoreChain: { chainId: 'CHAIN-03', personas: ['PER-01', 'PER-03'], journeys: ['J06', 'J07'], scenarios: ['SCN-02', 'SCN-03'], useCases: ['UC-04', 'UC-05'], screens: ['MP-BENEFITS-01', 'PC-STORE-01'] },
        operationsExceptionChain: { chainId: 'CHAIN-04', personas: ['PER-04', 'PER-05'], journeys: ['J03', 'J05', 'J06'], scenarios: ['SCN-04'], useCases: ['UC-03', 'UC-05', 'UC-06'], screens: ['PC-DASHBOARD-01', 'PC-EXCEPTION-01'] },
      };
      assertExactIds('trace chain key', new Set(Object.keys(data.chains ?? {})), Object.keys(expectedChains));
      for (const [key, expected] of Object.entries(expectedChains)) {
        if (!sameJson(normalizeChain(data.chains?.[key]), normalizeChain(expected))) fail(`chain ${key} does not match the confirmed end-to-end mapping`);
      }
      const phase1MainChain = data.chains?.phase1MainChain;
      if (!phase1MainChain) fail('missing chains.phase1MainChain');
      else {
        for (const screenId of phase1MainChain.screens ?? []) {
          const screen = (data.screens ?? []).find((item) => item.screenId === screenId);
          if (screen?.phase === 'Phase 2') fail(`Phase 2 screen in phase1MainChain: ${screenId}`);
        }
      }

      if (!data.sources || data.sources.manifestPath !== 'references/source-manifest.js') {
        fail('sources.manifestPath must point to the single source manifest');
      }
      if (existsSync(manifestPath)) {
        const { sourceManifest } = await import(pathToFileURL(manifestPath).href);
        const manifestIds = new Set(sourceManifest.map((item) => item.sourceId));
        for (const screen of data.screens ?? []) {
          if (screen.source?.sourceId && !manifestIds.has(screen.source.sourceId)) fail(`screen ${screen.screenId}.source references missing manifest source: ${screen.source.sourceId}`);
        }
      } else fail(`missing source manifest: ${manifestPath}`);
    }
  } catch (error) {
    fail(`unable to evaluate traceability data: ${error.message}`);
  }
}

if (problems.length) {
  console.error(`FAIL validation (${problems.length} issue${problems.length === 1 ? '' : 's'}):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log('PASS unique IDs; PASS relations; PASS phase isolation; PASS 4 trace chains');
}
