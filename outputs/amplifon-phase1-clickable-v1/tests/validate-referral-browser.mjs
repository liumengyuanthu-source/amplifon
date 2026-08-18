import http from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../amplifon-mini-program-formal-v1/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifacts = path.join(root, 'artifacts');
await mkdir(artifacts, { recursive:true });
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg' };
const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, `.${urlPath}`);
    if (!file.startsWith(root)) throw new Error('outside root');
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    res.writeHead(200, { 'content-type':types[path.extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}/app/pages`;
const failures = [];
const pageErrors = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

let browser;
try {
  browser = await chromium.launch({ headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args:['--no-sandbox','--disable-gpu'] });
  const page = await browser.newPage({ viewport:{ width:390, height:844 } });
  page.setDefaultTimeout(8000);
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto(`${base}/r1.html`);
  console.log('STEP r1 loaded');
  await page.evaluate(() => window.AmplifonDemoStore.reset());
  await page.getByText('生成我的邀请海报', { exact:true }).click();
  await page.getByText('邀请海报已生成', { exact:true }).waitFor();
  await page.locator('.delivery-scrim.is-open [data-primary]').click();
  await page.waitForURL(/r2\.html/);
  console.log('STEP r2 reached from primary CTA');
  for (const label of ['发给微信好友','生成朋友圈海报','保存到相册','复制邀请码']) {
    console.log(`STEP share ${label}`);
    await page.getByText(label, { exact:true }).click();
    await page.locator('.delivery-scrim.is-open').waitFor();
    await page.locator('.delivery-scrim.is-open [data-primary]').click();
    await page.locator('.delivery-scrim').waitFor({ state:'detached' });
  }
  const shares = await page.evaluate(() => window.AmplifonDemoStore.getState().shareEvents.map((event) => event.channel));
  check(JSON.stringify(shares) === JSON.stringify(['WECHAT_FRIEND','MOMENTS_POSTER','SAVE_ALBUM','COPY_CODE']), `four share channels mismatch: ${shares.join(',')}`);

  await page.goto(`${base}/r3.html`);
  console.log('STEP r3 loaded');
  const authorize = page.getByText(/手机号一键授权|接受邀请/, { exact:true }).first();
  await authorize.click();
  await page.locator('.delivery-scrim.is-open').waitFor();
  await page.waitForTimeout(520);
  const primary = page.locator('.delivery-scrim.is-open [data-primary]');
  await primary.click();
  await page.waitForURL(/r4\.html/);
  console.log('STEP r4 reached');
  let state = await page.evaluate(() => window.AmplifonDemoStore.getState());
  check(state.referral.currentStage === 'BOUND', `binding should reach BOUND, got ${state.referral.currentStage}`);

  for (const stage of ['ARRIVED','TESTED','PURCHASED','REWARDED']) {
    console.log(`STEP advance ${stage}`);
    await page.locator(`[data-stage="${stage}"]`).click();
  }
  state = await page.evaluate(() => window.AmplifonDemoStore.getState());
  check(state.referral.currentStage === 'REWARDED', 'frontend progress must reach REWARDED');
  check(state.points.availableBalance === 38760, `rewarded balance expected 38760, got ${state.points.availableBalance}`);
  check(state.points.ledger.some((entry) => entry.reasonCode === 'REFERRAL_HEARING_TEST'), 'hearing reward ledger missing');
  check(state.points.ledger.some((entry) => entry.reasonCode === 'REFERRAL_PURCHASE'), 'purchase reward ledger missing');
  await page.screenshot({ path:path.join(artifacts, 'wang-auntie-referral-rewarded-390x844.png'), fullPage:false });

  await page.locator('[data-stage="CLAWED_BACK"]').click();
  state = await page.evaluate(() => window.AmplifonDemoStore.getState());
  check(state.points.availableBalance === 8760, `clawback balance expected 8760, got ${state.points.availableBalance}`);

  await page.setViewportSize({ width:1440, height:900 });
  await page.goto(`${base}/analytics.html`);
  console.log('STEP analytics loaded');
  const analytics = await page.evaluate(() => ({ kpis:document.querySelectorAll('.kpi').length, funnel:document.querySelectorAll('.step').length, rules:document.querySelectorAll('.rule').length, events:document.querySelectorAll('.event').length, overflow:document.documentElement.scrollWidth > document.documentElement.clientWidth }));
  check(analytics.kpis === 5, `analytics KPI count ${analytics.kpis}`);
  check(analytics.funnel === 9, `analytics funnel count ${analytics.funnel}`);
  check(analytics.rules >= 1, 'analytics must show at least one rule');
  check(analytics.events >= 9, `analytics events expected >=9, got ${analytics.events}`);
  check(!analytics.overflow, 'analytics has horizontal overflow at 1440');
  await page.screenshot({ path:path.join(artifacts, 'referral-analytics-1440x900.png'), fullPage:false });

  check(pageErrors.length === 0, `page errors: ${pageErrors.join(' | ')}`);
} catch (error) {
  failures.push(`browser runtime: ${error.stack || error.message}`);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}

if (failures.length) {
  console.error(`FAIL referral browser (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else console.log('PASS four share clicks; PASS binding→ARRIVED→TESTED→PURCHASED→REWARDED→CLAWED_BACK; PASS points; PASS analytics; PASS screenshots');
