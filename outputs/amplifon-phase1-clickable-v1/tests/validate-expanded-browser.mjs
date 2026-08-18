import http from 'node:http';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../amplifon-mini-program-formal-v1/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const captures = path.join(root, 'implementation-captures');
await mkdir(captures, { recursive:true });
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8' };
const server = http.createServer(async (req,res)=>{try{const urlPath=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=path.resolve(root,`.${urlPath}`);if(!file.startsWith(root))throw new Error('outside root');if((await stat(file)).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('not found');}});
await new Promise((resolve)=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}/app/pages`;
const failures=[];const check=(condition,message)=>{if(!condition)failures.push(message);};
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--disable-gpu']});
  const phone=await browser.newPage({viewport:{width:375,height:812},isMobile:true,deviceScaleFactor:2});
  phone.setDefaultTimeout(8000);
  await phone.goto(`${base}/products.html`);
  check(await phone.locator('a[href="product-detail.html"]').isVisible(),'products list does not expose product detail');
  await phone.locator('a[href="product-detail.html"]').click();
  await phone.waitForURL(/product-detail\.html/);
  check(await phone.locator('body[data-screen-id="MP-PRODUCT-DETAIL-01"]').count()===1,'product detail canonical root missing');
  check(await phone.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'product detail overflows mobile viewport');
  await phone.screenshot({path:path.join(captures,'product-detail-375x812.png'),fullPage:false});

  await phone.goto(`${base}/stores.html`);
  await phone.locator('a[href="store-detail.html"]').click();
  await phone.waitForURL(/store-detail\.html/);
  check(await phone.locator('body[data-screen-id="MP-STORE-DETAIL-01"]').count()===1,'store detail canonical root missing');
  check(await phone.getByText('拨打电话',{exact:true}).isVisible(),'store phone action missing');
  check(await phone.getByText('地图导航',{exact:true}).isVisible(),'store navigation action missing');
  await phone.screenshot({path:path.join(captures,'store-detail-375x812.png'),fullPage:false});

  await phone.goto(`${base}/points.html`);
  check(await phone.getByText('去积分商城',{exact:true}).isVisible(),'points-to-mall guidance missing');
  await phone.getByText('去积分商城',{exact:true}).click();
  await phone.waitForURL(/mall\.html/);
  await phone.goto(`${base}/mall-confirm.html`);
  await phone.evaluate(()=>window.AmplifonDemoStore.reset());
  await phone.getByRole('button',{name:'确认兑换',exact:true}).click();
  await phone.getByText('兑换已创建（演示）',{exact:true}).waitFor();
  const redemption=await phone.evaluate(()=>{const s=window.AmplifonDemoStore.getState();return {balance:s.points.availableBalance,orders:s.mall.orders.length,ledger:s.points.ledger[0]?.reasonCode};});
  check(redemption.balance===60,`redemption balance expected 60, got ${redemption.balance}`);
  check(redemption.orders===1,'redemption order not created');
  check(redemption.ledger==='MALL_REDEMPTION',`redemption ledger mismatch: ${redemption.ledger}`);
  await phone.screenshot({path:path.join(captures,'mall-confirm-redeemed-375x812.png'),fullPage:false});

  const desktop=await browser.newPage({viewport:{width:1440,height:900}});desktop.setDefaultTimeout(8000);
  const routes=[['邀请与绑定管理','store-workbench.html'],['埋点监测与建议','analytics.html'],['积分与奖励对账','rewards.html'],['会员与等级','members.html'],['复聪大使迁移','ambassadors.html'],['报告中心','reports.html'],['规则配置','rules.html']];
  for(const [label,route] of routes){await desktop.goto(`${base}/dashboard.html`);await desktop.locator('.ni').filter({hasText:label}).click();await desktop.waitForURL(new RegExp(route.replace('.','\\.')));check(desktop.url().includes(`/${route}`),`${label} did not route to ${route}: ${desktop.url()}`);}
  for(const [,route] of routes.slice(2)){await desktop.goto(`${base}/${route}`);await desktop.evaluate(()=>window.scrollTo(0,0));const links=await desktop.locator('[data-ops-module-nav] a').count();check(links>=8,`${route} missing complete PC navigation`);check(!await desktop.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),`${route} overflows at 1440`);check(await desktop.evaluate(()=>window.scrollY===0),`${route} capture is not at page origin`);await desktop.screenshot({path:path.join(captures,`${route.replace('.html','')}-1440x900.png`),fullPage:false});}
}catch(error){failures.push(`browser runtime: ${error.stack||error.message}`);}finally{await browser?.close();await new Promise((resolve)=>server.close(resolve));}

if(failures.length){console.error(`FAIL expanded browser (${failures.length} issues)`);failures.forEach((failure)=>console.error(`- ${failure}`));process.exitCode=1;}else console.log('PASS product/store detail; PASS points→mall→redemption state; PASS seven PC nav routes; PASS 375/1440 geometry');
