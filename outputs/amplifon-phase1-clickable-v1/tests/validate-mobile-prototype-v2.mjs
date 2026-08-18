import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative) => readFile(path.join(root, relative), 'utf8');
const exists = async (relative) => access(path.join(root, relative)).then(() => true, () => false);
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };

const [deliveryCss, runtime, home, service, memberCode, poster, progress, me, appIndex] = await Promise.all([
  read('app/shared/delivery.css'),
  read('app/shared/prototype-runtime.js'),
  read('app/pages/home.html'),
  read('app/pages/service.html'),
  read('app/pages/code.html'),
  read('app/pages/r2.html'),
  read('app/pages/r4.html'),
  read('app/pages/me.html'),
  read('app/index.html')
]);

check(/overflow-y\s*:\s*auto\s*!important/.test(deliveryCss), 'mobile shell must allow vertical scrolling');
check(/\.tabbar[^}]*position\s*:\s*fixed\s*!important/s.test(deliveryCss), 'bottom menu must be fixed');
check(/\.status[^}]*position\s*:\s*fixed\s*!important/s.test(deliveryCss), 'status header must be fixed');
check(/\.topbar[^}]*position\s*:\s*fixed\s*!important/s.test(deliveryCss), 'page header must be fixed');
check(/prototype-hotline/.test(deliveryCss) && /prototype-hotline/.test(runtime), 'floating 400 hotline must be globally rendered');

check(/class=["'][^"']*fback/.test(memberCode) && /memberCodeBack/.test(runtime) && /go\('home\.html'\)/.test(runtime), 'member-code page must expose a working return path');
check(/建议本月做一次清洁保养/.test(home) && /查看门店/.test(home), 'home care CTA must guide to stores');
check(!/建议本月做一次清洁保养[\s\S]{0,200}立即预约/.test(home), 'home care CTA must not promise appointment');
check(/store-support/.test(runtime) && /查看门店/.test(runtime) && /拨打400/.test(runtime), 'out-of-scope capabilities must offer store/phone fallback');

check(/data-referral-poster/.test(poster), 'invitation poster needs a canonical poster canvas');
check(/<img[^>]+\.\.\/assets\/qr\.png/.test(poster), 'invitation poster must use the actual local QR asset');
check(/爱听戏的王阿姨/.test(poster), 'poster must show the WeChat nickname');
check(/data-remind-friend/.test(progress), 'referral progress needs an explicit reminder action');
check(/demo-reminder/.test(runtime), 'reminder action needs runtime behavior');

check(/hearing-test\.html/.test(service), 'service page must preserve a hearing-test entry');
const hearingExists = await exists('app/pages/hearing-test.html');
check(hearingExists, 'hearing-test page is missing');
const hearing = hearingExists ? await read('app/pages/hearing-test.html') : '';
check(/MP-HEARING-TEST-01/.test(hearing) && /data-hearing-question/.test(hearing), 'hearing test must be a clickable Phase 1 existing-capability simulation');

const requiredPersonalModules = ['我的订单','优惠券','我的预约','会员权益','听力档案','积分商城','我的积分','个人信息','安全与隐私政策','用户服务协议','我的产品','寻找门店','听力测试'];
for (const label of requiredPersonalModules) check(me.includes(label), `personal center missing module: ${label}`);

const comparisonExists = await exists('Before_After_Module_Comparison.md');
check(comparisonExists, 'before/after module comparison is missing');
const comparison = comparisonExists ? await read('Before_After_Module_Comparison.md') : '';
check(/Before/.test(comparison) && /After/.test(comparison) && /听力测试/.test(comparison) && /转介绍/.test(comparison), 'before/after module comparison is incomplete');
check(/Before_After_Module_Comparison\.md/.test(appIndex), 'delivery entry must link the before/after comparison');

if (failures.length) {
  console.error(`FAIL mobile prototype v2 (${failures.length} issues)`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log('PASS scroll/sticky/fixed nav; PASS member-code return/hotline/store fallback; PASS poster/reminder/hearing/personal modules; PASS before-after comparison');
}
