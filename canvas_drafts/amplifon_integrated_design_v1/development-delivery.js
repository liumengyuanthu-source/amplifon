(function attachDevelopmentDelivery(global) {
  'use strict';
  const data = global.AMPLIFON_TRACEABILITY;
  const mobile = ['MP-HOME-01','MP-SERVICE-01','MP-BENEFITS-01','MP-MEMBER-CODE-01','MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04','MP-POINTS-01','MP-MY-01'];
  const pc = ['PC-DASHBOARD-01','PC-STORE-01','PC-EXCEPTION-01'];
  const all = [...mobile, ...pc];
  data.delivery = [
    { deliveryId:'DELIV-BRD', type:'BRD', title:'Phase 1 BRD · 纠偏版', status:'READY_FOR_REVIEW', acceptance:'我的产品、寻找门店、积分商城按现有能力复用；转介绍为新增；新预约和家庭协同排除。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/BRD_Phase1.md', screenIds:all, criteria:['R1','R2','R3','R4','R5'] },
    { deliveryId:'DELIV-HTML', type:'CLICKABLE_HTML', title:'21 页面/视图 Clickable HTML', status:'PROTOTYPE_READY', acceptance:'现有能力、王阿姨转介绍、四分享方式、积分变化、PC埋点与规则建议已进入同一交付入口；真实系统仍待联调。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/app/index.html', screenIds:all, criteria:['Q-UX-02','Q-UX-03','Q-FE-02'] },
    { deliveryId:'DELIV-API', type:'API_CONTRACT', title:'23 个 API 契约', status:'BASELINE_READY', acceptance:'加入产品、门店、商城、分析和业务事件接入；Owner/生产 schema 待 IT 确认。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/contracts/openapi.json', screenIds:all, criteria:['Q-FE-02','Q-SEC-03','Q-SEC-04'] },
    { deliveryId:'DELIV-DATA', type:'DATA_CONTRACT', title:'字段级数据契约', status:'BASELINE_READY', acceptance:'名字、等级、分享、业务进度、积分流水及现有能力实体已定义；SoT 维持待确认。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/contracts/data-contracts.json', screenIds:all, criteria:['Q-SCOPE-01','Q-SEC-03'] },
    { deliveryId:'DELIV-IT', type:'IT_INPUT_CHECKLIST', title:'IT 接口与字段提供清单', status:'READY_TO_SEND', acceptance:'按录屏域列出接口、字段、Owner、SoT、鉴权、SLA、样例、错误码和验收证据。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/IT_Interface_Field_Checklist.md', screenIds:all, criteria:['R4','Q-FE-02','Q-SEC-03'] },
    { deliveryId:'DELIV-PERSONA', type:'PERSONA_JOURNEY', title:'等级 Persona 与王阿姨全链路', status:'DEMO_READY', acceptance:'L1–L4 配置化 Persona；王阿姨四渠道分享、到店、测听、购机、到账和扣回可追踪。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/Persona_and_WangAuntie_Journey.md', screenIds:['MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04','MP-POINTS-01'], criteria:['R1','R2','R3','R4','R5'] },
    { deliveryId:'DELIV-ANALYTICS', type:'ANALYTICS_RULEBOOK', title:'埋点监测与 Rule-based 建议', status:'DEMO_READY', acceptance:'行为与业务事件分层；漏斗、渠道、数据质量和可解释规则不自动推送或处置。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/Analytics_and_Rulebook.md', screenIds:['MP-REFERRAL-01','MP-REFERRAL-02','MP-REFERRAL-03','MP-REFERRAL-04','PC-DASHBOARD-01'], criteria:['R4','R5','Q-OPS-04','Q-OPS-05'] },
    { deliveryId:'DELIV-TEST', type:'TEST_CASES', title:'测试用例与集成边界', status:'PARTIAL_PASS', acceptance:'48 项原型用例已列为 PASS_PROTOTYPE；26 项真实系统用例保持 PENDING_INTEGRATION。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/Test_Cases.md', screenIds:all, criteria:['Q-UX-05','Q-SEC-04'] },
    { deliveryId:'DELIV-VERIFY', type:'VERIFICATION', title:'当前验证报告', status:'PROTOTYPE_READY', acceptance:'静态契约与关键浏览器点击链已有证据；SIT/UAT/Pilot 未被误报为通过。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/Verification_Report.md', screenIds:all, criteria:['R5','Q-UX-05'] },
    { deliveryId:'DELIV-SOURCE', type:'SOURCE_EVIDENCE', title:'ZIP + 录屏来源映射', status:'21_MAPPINGS_PASS', acceptance:'每个页面/视图记录 Adopt/Adapt/Create、ZIP/录屏来源、目标文件和目标视口。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/source-manifest.json', screenIds:all, criteria:['R1','R2'] },
    { deliveryId:'DELIV-PENDING', type:'INTEGRATION_PENDING', title:'前后端联调待办 Gate', status:'PENDING_INTEGRATION', acceptance:'真实鉴权、组织树、CRM/SCRM/YS、积分、微信、报表、安全、Pilot 证据完成前不得进入上线 Gate。', artifactPath:'../../outputs/amplifon-phase1-clickable-v1/Frontend_Backend_Integration.md', screenIds:all, criteria:['Q-FE-02','Q-SEC-03','Q-SEC-04','Q-OPS-08'] }
  ];
})(window);
