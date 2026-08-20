(function(global){'use strict';
  const routes={dashboard:'dashboard.html',bindings:'store-workbench.html',analytics:'analytics.html',rewards:'rewards.html',members:'members.html',ambassadors:'ambassadors.html',reports:'reports.html',rules:'rules.html'};
  const labels={dashboard:'📊 数据看板',bindings:'🔗 邀请与绑定管理',analytics:'◉ 埋点监测与建议',rewards:'🎁 积分与奖励对账',members:'👥 会员与等级',ambassadors:'🎖 复聪大使迁移',reports:'📄 报告中心',rules:'⚙️ 规则配置'};
  function nav(active){return `<div class="ops-brand">amplifon<br><small style="padding:0;color:#b9b0b2">运营管理平台 · 演示</small></div>${Object.entries(routes).map(([key,href])=>`<a class="${key===active?'on':''}" href="${href}">${labels[key]}</a>`).join('')}<small>异常处理</small><a href="exceptions.html">⚠️ 异常与人工核对</a>`;}
  function show(title,body){const modal=document.createElement('div');modal.className='ops-modal';modal.innerHTML=`<article role="dialog" aria-modal="true"><h2>${title}</h2><p>${body}</p><p style="color:#8a8284;font-size:12px">演示动作；真实接口、权限、审计、幂等与字段口径待 IT 确认。</p><button type="button">关闭</button></article>`;document.body.appendChild(modal);modal.querySelector('button').onclick=()=>modal.remove();}
  document.addEventListener('DOMContentLoaded',()=>{const active=document.body.dataset.module;const navRoot=document.querySelector('[data-ops-module-nav]');if(navRoot)navRoot.innerHTML=nav(active);document.querySelectorAll('[data-demo-action]').forEach(button=>button.onclick=()=>show(button.dataset.actionTitle||button.textContent,button.dataset.actionBody||'操作已记录（演示）。'));});
  global.AmplifonOpsModules=Object.freeze({routes,show});
})(window);
