(function(global){'use strict';
  const routes={dashboard:'dashboard.html',bindings:'store-workbench.html',analytics:'analytics.html',rewards:'rewards.html',members:'members.html',ambassadors:'ambassadors.html',reports:'reports.html',rules:'rules.html',exceptions:'exceptions.html'};
  const labels={dashboard:'📊 数据看板',bindings:'🔗 推荐与绑定',analytics:'◉ 埋点监测与建议',rewards:'🎁 积分与奖励',members:'👥 会员与等级',ambassadors:'🎖 复聪大使迁移',reports:'📄 经营报告',rules:'⚙️ 规则配置',exceptions:'⚠️ 异常与人工核对'};
  function routeFor(key,scope){
    if(key==='dashboard'&&scope==='store')return 'dashboard_store.html';
    return routes[key]+(scope==='store'&&key!=='dashboard'?'?scope=store':'');
  }
  function nav(active){
    const scope=new URLSearchParams(global.location.search).get('scope')==='store'?'store':'hq';
    const role=scope==='store'?'门店授权视角':'总部授权视角';
    return `<div class="ops-brand">amplifon<br><small style="padding:0;color:#b9b0b2">运营管理平台 · ${role}</small></div>${Object.keys(routes).map((key)=>`<a class="${key===active?'on':''}" data-pc-nav data-nav-key="${key}" ${key===active?'aria-current="page" ':''}href="${routeFor(key,scope)}">${labels[key]}</a>`).join('')}`;
  }
  function show(title,body){const modal=document.createElement('div');modal.className='ops-modal';modal.innerHTML=`<article role="dialog" aria-modal="true"><h2>${title}</h2><p>${body}</p><p style="color:#8a8284;font-size:12px">演示动作；真实接口、权限、审计、幂等与字段口径待 IT 确认。</p><button type="button">关闭</button></article>`;document.body.appendChild(modal);modal.querySelector('button').onclick=()=>modal.remove();}
  document.addEventListener('DOMContentLoaded',()=>{const active=document.body.dataset.module;const navRoot=document.querySelector('[data-ops-module-nav]');if(navRoot)navRoot.innerHTML=nav(active);document.querySelectorAll('[data-demo-action]').forEach(button=>button.onclick=()=>show(button.dataset.actionTitle||button.textContent,button.dataset.actionBody||'操作已记录（演示）。'));});
  global.AmplifonOpsModules=Object.freeze({routes,routeFor,show});
})(window);
