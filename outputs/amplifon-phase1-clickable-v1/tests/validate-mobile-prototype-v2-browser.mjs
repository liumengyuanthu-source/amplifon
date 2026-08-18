import http from 'node:http';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../amplifon-mini-program-formal-v1/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const captures=path.join(root,'implementation-captures');
await mkdir(captures,{recursive:true});
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.png':'image/png' };
const server = http.createServer(async (req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://local').pathname);let file=path.resolve(root,`.${pathname}`);if(!file.startsWith(root))throw new Error('outside root');if((await stat(file)).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('not found');}});
await new Promise((resolve)=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/app/pages`;
const failures=[];const check=(condition,message)=>{if(!condition)failures.push(message);};
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--disable-gpu']});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true});
  page.setDefaultTimeout(8000);

  await page.goto(`${base}/home.html`);
  await page.screenshot({path:path.join(captures,'mobile-v2-home-390x844.png'),fullPage:false});
  const initial=await page.evaluate(()=>({scrollHeight:document.documentElement.scrollHeight,innerHeight,headerTop:document.querySelector('.topbar').getBoundingClientRect().top,headerPosition:getComputedStyle(document.querySelector('.topbar')).position,statusPosition:getComputedStyle(document.querySelector('.status')).position,tabPosition:getComputedStyle(document.querySelector('.tabbar')).position,tabBottom:document.querySelector('.tabbar').getBoundingClientRect().bottom}));
  check(initial.scrollHeight>initial.innerHeight,`home must have scrollable content: ${initial.scrollHeight}/${initial.innerHeight}`);
  check(initial.tabPosition==='fixed','bottom tab bar must be fixed');
  check(Math.abs(initial.tabBottom-844)<2,`bottom tab bar not pinned: ${initial.tabBottom}`);
  await page.evaluate(()=>scrollTo(0,220));
  await page.waitForTimeout(80);
  const scrolled=await page.evaluate(()=>({scrollY,statusTop:document.querySelector('.status').getBoundingClientRect().top,headerTop:document.querySelector('.topbar').getBoundingClientRect().top,headerPosition:getComputedStyle(document.querySelector('.topbar')).position,statusPosition:getComputedStyle(document.querySelector('.status')).position,tabBottom:document.querySelector('.tabbar').getBoundingClientRect().bottom}));
  check(scrolled.scrollY>0,'home did not scroll');
  check(scrolled.headerTop>=43 && scrolled.headerTop<=46,`header did not stay sticky: ${JSON.stringify({initial,scrolled})}`);
  check(Math.abs(scrolled.tabBottom-844)<2,'bottom tab moved while scrolling');

  await page.locator('.tabcode').click();
  await page.waitForURL(/code\.html/);
  await page.locator('.fback').click();
  await page.waitForURL(/home\.html/);
  check(page.url().includes('home.html'),'member code back did not return home');

  await page.locator('[data-care-store]').click();
  await page.waitForURL(/stores\.html/);
  check(page.url().includes('stores.html'),'care CTA did not route to stores');

  await page.goto(`${base}/home.html`);
  check(await page.locator('[data-prototype-hotline]').isVisible(),'floating 400 hotline is not visible');
  await page.locator('[data-prototype-hotline]').click();
  check(await page.getByRole('dialog').getByText('400 客服',{exact:true}).isVisible(),'400 hotline did not open service dialog');

  await page.goto(`${base}/r2.html`);
  check(await page.locator('[data-referral-poster] img[src="../assets/qr.png"]').isVisible(),'designed poster QR is not visible');
  await page.screenshot({path:path.join(captures,'mobile-v2-invitation-poster-390x844.png'),fullPage:false});

  await page.goto(`${base}/r4.html`);
  await page.locator('[data-remind-friend]').click();
  check(await page.getByRole('dialog').getByText('提醒好友',{exact:true}).isVisible(),'reminder interaction did not open');

  await page.goto(`${base}/service.html`);
  await page.locator('[data-hearing-entry]').click();
  await page.waitForURL(/hearing-test\.html/);
  await page.screenshot({path:path.join(captures,'mobile-v2-hearing-test-390x844.png'),fullPage:false});
  await page.locator('[data-hearing-start]').click();
  for (let i=0;i<3;i++) await page.locator('[data-hearing-answer]').first().click();
  check(await page.locator('[data-hearing-result]').isVisible(),'hearing-test result did not render');

  await page.goto(`${base}/me.html`);
  await page.screenshot({path:path.join(captures,'mobile-v2-personal-center-390x844.png'),fullPage:false});
  const personalCount=await page.locator('[data-personal-module]').count();
  check(personalCount>=13,`personal center exposes only ${personalCount} modules`);
  await page.locator('[data-personal-module="orders"]').click();
  check(await page.getByRole('dialog').isVisible(),'personal center module is not clickable');
} catch (error) {
  failures.push(`browser runtime: ${error.stack||error.message}`);
} finally {
  await browser?.close();
  await new Promise((resolve)=>server.close(resolve));
}

if(failures.length){console.error(`FAIL mobile prototype v2 browser (${failures.length} issues)`);failures.forEach((failure)=>console.error(`- ${failure}`));process.exitCode=1;}else console.log('PASS 390 scroll/sticky/fixed nav; PASS QR return/care/hotline; PASS poster/reminder/hearing/personal interactions');
