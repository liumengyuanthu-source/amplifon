import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const expect = (condition, message) => { if (!condition) failures.push(message); };
const storePath = path.join(root, 'app/shared/demo-store.js');
try { await access(storePath); } catch { failures.push('demo-store.js missing'); }
let source = '';
try { source = await readFile(storePath, 'utf8'); } catch {}
if (source) {
  const localStorage = new Map();
  const sandbox = { window: {}, structuredClone, console };
  sandbox.window.localStorage = { getItem:k=>localStorage.get(k) ?? null, setItem:(k,v)=>localStorage.set(k,String(v)), removeItem:k=>localStorage.delete(k) };
  sandbox.window.CustomEvent = class { constructor(type, options){ this.type=type; this.detail=options?.detail; } };
  sandbox.window.dispatchEvent = () => true;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename:'demo-store.js' });
  const store = sandbox.window.AmplifonDemoStore;
  expect(Boolean(store), 'demo store must expose AmplifonDemoStore');
  const state = store?.reset?.();
  expect(state?.personas?.some((p) => p.personaId === 'WANG_AUNTIE'), 'WANG_AUNTIE persona missing');
  const wang = state?.personas?.find((p) => p.personaId === 'WANG_AUNTIE');
  expect(wang?.levelCode && wang?.levelDisplayName && wang?.rewardMultiplier, 'level code/display/multiplier must be separate');
  expect(wang?.wechatNickname && wang?.memberName && wang.wechatNickname !== wang.memberName, 'WeChat nickname and member name must be distinct');
  for (const channel of ['WECHAT_FRIEND', 'MOMENTS_POSTER', 'SAVE_ALBUM', 'COPY_CODE']) {
    expect(store?.share?.(channel)?.shareEvents?.some((event) => event.channel === channel), `share channel ${channel} missing`);
  }
  const stages = ['VIEWED','AUTHORIZED','BOUND','ARRIVED','TESTED','PURCHASED','REWARDED'];
  for (const stage of stages) store?.advance?.(stage);
  const completed = store?.getState?.();
  expect(completed?.referral?.currentStage === 'REWARDED', 'referral must reach REWARDED');
  expect(completed?.points?.ledger?.some((entry) => entry.reasonCode === 'REFERRAL_HEARING_TEST'), 'hearing-test points ledger missing');
  expect(completed?.points?.ledger?.some((entry) => entry.reasonCode === 'REFERRAL_PURCHASE'), 'purchase points ledger missing');
  store?.advance?.('CLAWED_BACK');
  expect(store?.getState?.()?.points?.ledger?.some((entry) => entry.amount < 0), 'clawback ledger missing');
}

const r2 = await readFile(path.join(root, 'app/pages/r2.html'), 'utf8');
for (const label of ['发给微信好友','生成朋友圈海报','保存到相册','复制邀请码']) expect(r2.includes(label), `r2 missing ${label}`);
try { await access(path.join(root, 'Persona_and_WangAuntie_Journey.md')); } catch { failures.push('persona/journey document missing'); }

if (failures.length) {
  console.error(`FAIL referral simulation (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else console.log('PASS personas/name separation; PASS 4 share channels; PASS referral and points state machine');
