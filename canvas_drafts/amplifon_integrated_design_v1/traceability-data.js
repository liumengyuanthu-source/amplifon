/* Canonical design traceability data. Classic-script compatible for file:// use. */
(function attachTraceability(global) {
  const state = (stateId, label, evidence, contract) => ({
    stateId,
    label,
    message: contract?.message ?? `待确认：${label}状态的用户文案`,
    nextAction: contract?.nextAction ?? '待确认：此状态下的用户下一步',
    sot: contract?.sot ?? '待确认：状态事实源（SoT）',
    event: contract?.event ?? '待确认：状态事件名称与触发条件',
    evidence,
    tracking: contract?.tracking ?? '待确认：埋点名称、字段与验收口径',
    ...contract,
  });
  const source = (sourceId, treatment, evidence) => ({ sourceId, treatment, evidence });
  const phase1States = [
    state('default', '默认', '展示当前可确认的信息与主任务。'),
    state('loading', '加载中', '等待已确认的数据读取；不承诺具体 CRM/API 实现。'),
    state('empty', '空状态', '无可展示数据时解释原因并提供下一步；事实源待确认。'),
    state('success', '成功', '读取成功后仍仅展示已确认信息；数据口径待确认。'),
    state('error', '错误', '失败原因可理解，并提供重试或人工兜底。'),
    state('unavailable', '暂不可用', '明确功能边界与下一步。'),
    state('manual-fallback', '人工兜底', '联系门店或进入人工处理；流程和责任人待业务确认。'),
  ];
  const consumerCriteria = ['R1', 'R2', 'R3', 'R4', 'R5', 'Q-SCOPE-01', 'Q-UX-01', 'Q-UX-02', 'Q-UX-03', 'Q-UX-04', 'Q-UX-06', 'Q-FE-01', 'Q-FE-02', 'Q-SEC-02', 'Q-SEC-03'];
  const globalRequiredStates = ['default', 'loading', 'empty', 'success', 'error', 'unavailable', 'manual-fallback'];
  const permissionRequiredStates = ['default', 'loading', 'empty', 'success', 'error', 'unavailable', 'permission-denied', 'manual-fallback'];
  const baseline = (globalStates, ...pageStates) => [...new Set([...globalStates, ...pageStates])];
  const requiredStateBaselines = Object.freeze({
    'MP-HOME-01': baseline(globalRequiredStates, 'has-status', 'no-record', 'stale-data'),
    'MP-SERVICE-01': baseline(globalRequiredStates, 'has-status', 'no-record', 'stale-data', 'store-contact-fallback'),
    'MP-BENEFITS-01': baseline(globalRequiredStates, 'available', 'near-available', 'expired', 'used', 'temporarily-unavailable'),
    'MP-MEMBER-CODE-01': baseline(permissionRequiredStates, 'expired', 'offline'),
    'MP-REFERRAL-01': baseline(globalRequiredStates),
    'MP-REFERRAL-02': baseline(globalRequiredStates, 'generating', 'ready', 'failed', 'retry', 'invite-code-fallback'),
    'MP-REFERRAL-03': baseline(permissionRequiredStates, 'checking', 'eligible', 'existing-member', 'protection-conflict', 'authorization-denied', 'expired', 'bound'),
    'MP-REFERRAL-04': baseline(globalRequiredStates, 'bound', 'waiting-test', 'test-settling', 'purchased', 'awarded', 'delayed', 'returned'),
    'MP-POINTS-01': baseline(globalRequiredStates),
    'MP-MY-01': baseline(globalRequiredStates),
    'PC-DASHBOARD-01': baseline(permissionRequiredStates),
    'PC-STORE-01': baseline(permissionRequiredStates),
    'PC-EXCEPTION-01': baseline(permissionRequiredStates),
  });

  const data = {
    schemaVersion: '1.0.0',
    decisions: [
      { decisionId: 'D01', title: '首页主任务', acceptance: 'Phase 1 首页以服务状态和联系门店为主，不以新增预约作为主 CTA。' },
      { decisionId: 'D02', title: '底部导航', acceptance: 'C 端统一四栏：首页、服务、权益、我的；会员码不是第五个 Tab。' },
      { decisionId: 'D03', title: '会员码定位', acceptance: 'Phase 1 仅承接现有会员身份展示，不承诺完整核销状态。' },
      { decisionId: 'D04', title: 'Phase 2 能力边界', acceptance: '预约、家庭协同和完整核销均为 Phase 2 预览，不进入 Phase 1 主链。' },
    ],
    personas: [
      { personaId: 'PER-01', title: '王阿姨·银龄会员/推荐人', acceptance: '能以大字、低步骤完成查服务、查权益、推荐和查进度。' },
      { personaId: 'PER-02', title: '李叔叔·被介绍新客', acceptance: '能理解双方权益、完成授权绑定，并确认到店下一步。' },
      { personaId: 'PER-03', title: '陈老师·门店验配师', acceptance: '能识别会员、解释权益并在异常时进入补绑或人工兜底。' },
      { personaId: 'PER-04', title: '周经理·总部运营', acceptance: '能以统一口径观察漏斗、异常与迁移，并导出复盘数据。' },
      { personaId: 'PER-05', title: 'Jason·IT负责人', acceptance: '能看到范围、依赖、系统证据和未确认项，不被页面承诺替代。' },
    ],
    journeys: [
      { journeyId: 'J01', title: '推荐触达', acceptance: '邀请可发起且信任表达清楚。' },
      { journeyId: 'J02', title: '权益理解', acceptance: '双方权益、时效与限制可被理解。' },
      { journeyId: 'J03', title: '身份校核与绑定', acceptance: '授权、资格、冲突与绑定结果可解释。' },
      { journeyId: 'J04', title: '到店测听', acceptance: '到店后的下一步和线上线下状态可衔接。' },
      { journeyId: 'J05', title: '购机/退机与结算', acceptance: '结算、扣回和异常均可追溯。' },
      { journeyId: 'J06', title: '会员积分与权益', acceptance: '等级、双积分和权益状态可被区分。' },
      { journeyId: 'J07', title: '售后服务与提醒', acceptance: '服务状态、提醒与联系门店有可执行下一步。' },
      { journeyId: 'J08', title: '再推荐循环', acceptance: '会员能在获得服务后再次完成可信推荐。' },
    ],
    scenarios: [
      { scenarioId: 'SCN-01', title: '王阿姨推荐李叔叔', acceptance: '邀请、绑定、到店和积分进度不丢失，异常可由门店补绑。' },
      { scenarioId: 'SCN-02', title: '会员查看现在能用什么', acceptance: '用户知道等级、积分、权益和不可用原因。' },
      { scenarioId: 'SCN-03', title: '门店解释权益/处理补绑', acceptance: '门店能识别状态、说明原因并留下人工处理痕迹。' },
      { scenarioId: 'SCN-04', title: '重复推荐、退机和迁移异常', acceptance: '异常不能静默结算，须可对账、可审计、可处理。' },
    ],
    useCases: [
      { useCaseId: 'UC-01', title: '推荐人发起邀请', acceptance: '生成可信邀请卡并记录已发送状态。' },
      { useCaseId: 'UC-02', title: '新客绑定与校核', acceptance: '一次授权完成归因；重复、保护期和已有会员冲突可解释。' },
      { useCaseId: 'UC-03', title: '节点事件结算', acceptance: '测听、购机、退机导致的积分变化可追溯并可对账。' },
      { useCaseId: 'UC-04', title: '会员查看权益', acceptance: '会员看懂可用权益、等级与双积分。' },
      { useCaseId: 'UC-05', title: '门店补绑/异常', acceptance: '到店未绑定时可补绑或进入带审计的人工处理。' },
      { useCaseId: 'UC-06', title: '大使迁移', acceptance: '历史大使迁移结果、异常率和权益生效可核验。' },
    ],
    criteria: [
      { criterionId: 'R1', title: '角色', acceptance: '明确谁在使用、谁在失败时兜底。' },
      { criterionId: 'R2', title: '任务', acceptance: '一页一个主任务，主 CTA 不突破范围。' },
      { criterionId: 'R3', title: '状态', acceptance: '默认、成功、失败、不可用和人工处理可解释。' },
      { criterionId: 'R4', title: '系统证据', acceptance: '页面状态追溯到已确认的 SoT、事件或人工流程；未确认时显式标注。' },
      { criterionId: 'R5', title: '可验收', acceptance: '字号、点击区、文案、埋点和边界可测试。' },
      { criterionId: 'Q-SCOPE-01', title: '范围一致性', acceptance: '页面不把 Phase 2 或未确认能力承诺为 Phase 1 可用。' },
      { criterionId: 'Q-UX-01', title: '正文字号', acceptance: '核心正文不低于 18px；辅助说明不低于 14px。' },
      { criterionId: 'Q-UX-02', title: '触控目标', acceptance: '主按钮至少 48px 高，重点区域至少 60×60px。' },
      { criterionId: 'Q-UX-03', title: '对比度', acceptance: '核心文字、状态与操作具有清晰可辨的对比。' },
      { criterionId: 'Q-UX-04', title: '主动作数量', acceptance: '每屏主动作不超过 4 个。' },
      { criterionId: 'Q-UX-05', title: '信息层级', acceptance: '核心标题、数字、正文和辅助说明层级明确，银龄用户可识别。' },
      { criterionId: 'Q-UX-06', title: '状态可理解', acceptance: '状态配有用户文案、下一步动作与可核验依据。' },
      { criterionId: 'Q-UX-07', title: '导航一致性', acceptance: 'C 端使用四栏 IA；会员码作为行动入口而非第五个导航。' },
      { criterionId: 'Q-FE-01', title: '大字体不破版', acceptance: '系统字体放大后核心内容不截断。' },
      { criterionId: 'Q-FE-02', title: '错误与弱网恢复', acceptance: '错误、延迟与弱网均有重试、解释或人工兜底。' },
      { criterionId: 'Q-SEC-02', title: '授权前收集', acceptance: '手机号等信息的收集目的在授权前明确说明。' },
      { criterionId: 'Q-SEC-03', title: 'PII 最小化', acceptance: '个人信息不进入日志或埋点展示。' },
      { criterionId: 'Q-SEC-04', title: '权限与脱敏', acceptance: '敏感编号、角色权限与人工处理记录按最小必要原则展示。' },
      { criterionId: 'Q-OPS-01', title: '总部/门店视角', acceptance: '总部/门店视角清晰可识别；门店不可切换到其他门店。' },
      { criterionId: 'Q-OPS-02', title: '组织逐级下钻', acceptance: '总部只能逐级下钻：全国 → 大区 → 区域 → 城市 → 门店。' },
      { criterionId: 'Q-OPS-03', title: '面包屑上下文', acceptance: '面包屑返回不丢失视角、当前层级和筛选条件。' },
      { criterionId: 'Q-OPS-04', title: '指标证据', acceptance: '指标显示口径、数据源、更新时间和待确认状态。' },
      { criterionId: 'Q-OPS-05', title: '运营异常下一步', acceptance: '权限拒绝、部分范围、空数据、延迟和错误均有可理解下一步。' },
      { criterionId: 'Q-OPS-06', title: '门店叶子上下文', acceptance: '门店叶子节点明确显示门店上下文，不冒充区域/总部汇总。' },
      { criterionId: 'Q-OPS-07', title: '门店权限边界', acceptance: '门店端不显示跨门店选择器、总部汇总或越权入口。' },
      { criterionId: 'Q-OPS-08', title: '月度报告边界', acceptance: '报告中心只提供月度报告生成与 Excel 导出，不出现定期推送入口。' },
    ],
    stateBaselines: requiredStateBaselines,
    screens: [
      { screenId: 'MP-HOME-01', title: '首页', phase: 'Phase 1', source: source('KIMI-01', 'Adapt', '服务状态的真实来源待 CRM/业务确认；不新增预约。'), visualReferences: ['REF-MED-04'], personas: ['PER-01', 'PER-03'], journeys: ['J07'], scenarios: ['SCN-02', 'SCN-03'], useCases: ['UC-04'], states: [...phase1States, state('has-status', '有服务状态', '已有服务记录可读时展示。'), state('no-record', '无服务记录', '引导联系门店。'), state('stale-data', '数据延迟', '标明更新时间和人工兜底。')], criteria: [...consumerCriteria, 'Q-UX-07'], htmlPath: 'pages/mp-home-01.html', readiness: 'design-ready; service SoT unknown', decision: 'D01', legacyAliases: ['P01'] },
      { screenId: 'MP-SERVICE-01', title: '服务', phase: 'Phase 1', source: source('KIMI-02', 'Adapt', '仅呈现既有服务状态；预约能力为 Phase 2。'), visualReferences: ['REF-MED-01', 'REF-MED-04'], personas: ['PER-01', 'PER-03'], journeys: ['J04', 'J07'], scenarios: ['SCN-03'], useCases: ['UC-04', 'UC-05'], states: [...phase1States, state('has-status', '有服务状态', '既有记录。'), state('no-record', '无记录', '解释并联系门店。'), state('stale-data', '数据延迟', '数据证据待确认。'), state('store-contact-fallback', '联系门店兜底', '人工承接。')], criteria: [...consumerCriteria], htmlPath: 'pages/mp-service-01.html', readiness: 'design-ready; source evidence unknown', decision: 'D01', legacyAliases: ['P02'] },
      { screenId: 'MP-BENEFITS-01', title: '权益', phase: 'Phase 1', source: source('KIMI-04', 'Adapt', '等级、可用积分、定级积分和权益状态需由后续数据合同确认。'), visualReferences: ['REF-MED-02', 'REF-MED-04'], personas: ['PER-01', 'PER-03'], journeys: ['J02', 'J06'], scenarios: ['SCN-02', 'SCN-03'], useCases: ['UC-04', 'UC-05'], states: [...phase1States, state('available', '可用', '权益可使用。'), state('near-available', '即将可用', '说明条件。'), state('expired', '已过期', '说明原因和下一步。'), state('used', '已使用', '保留记录。'), state('temporarily-unavailable', '暂不可用', '提供兜底。')], criteria: [...consumerCriteria], htmlPath: 'pages/mp-benefits-01.html', readiness: 'design-ready; entitlement SoT unknown', decision: 'D02', legacyAliases: ['P04'] },
      { screenId: 'MP-MEMBER-CODE-01', title: '会员码', phase: 'Phase 1', source: source('KIMI-03', 'Adapt', 'Phase 1 仅身份展示；完整核销及状态回写为 Phase 2。'), personas: ['PER-01', 'PER-03'], journeys: ['J06'], scenarios: ['SCN-03'], useCases: ['UC-04'], states: [...phase1States, state('expired', '已过期', '刷新或联系门店。'), state('permission-denied', '权限被拒绝', '解释并退出。'), state('offline', '离线', '离线时不承诺身份码可用。', { message: '当前处于离线状态；离线身份展示能力待确认。', nextAction: '恢复网络后刷新，或联系门店人工核对。', sot: '待确认：离线状态与身份码有效性事实源', event: '待确认：离线识别、恢复与刷新事件', tracking: '待确认：离线展示、刷新与人工核对埋点口径' })], criteria: [...consumerCriteria, 'Q-SEC-04'], htmlPath: 'pages/mp-member-code-01.html', readiness: 'design-ready; redemption capability excluded', decision: 'D03', legacyAliases: ['P05'] },
      { screenId: 'MP-REFERRAL-01', title: '推荐有礼', phase: 'Phase 1', source: source('KIMI-15', 'Adapt', '奖励、时效和退机规则文案待合规确认。'), personas: ['PER-01'], journeys: ['J01', 'J02', 'J08'], scenarios: ['SCN-01'], useCases: ['UC-01'], states: [...phase1States], criteria: [...consumerCriteria], htmlPath: 'pages/mp-referral-01.html', readiness: 'design-ready; compliance wording unknown', decision: 'D04', legacyAliases: ['P06'] },
      { screenId: 'MP-REFERRAL-02', title: '邀请海报', phase: 'Phase 1', source: source('KIMI-16', 'Adapt', '海报服务及邀请码生成机制待 IT 确认。'), personas: ['PER-01'], journeys: ['J01', 'J08'], scenarios: ['SCN-01'], useCases: ['UC-01'], states: [...phase1States, state('generating', '生成中', '等待生成。'), state('ready', '已生成', '可分享。'), state('failed', '生成失败', '可重试。'), state('retry', '重试', '重新发起。'), state('invite-code-fallback', '邀请码兜底', '图片失败时仍可继续。')], criteria: [...consumerCriteria], htmlPath: 'pages/mp-referral-02.html', readiness: 'design-ready; generation service unknown', decision: 'D04', legacyAliases: ['P07'] },
      { screenId: 'MP-REFERRAL-03', title: '好友落地与绑定', phase: 'Phase 1', source: source('KIMI-17', 'Adapt', '资格、保护期和绑定 SoT 待 CRM/SCRM/业务共同确认。'), personas: ['PER-02', 'PER-03'], journeys: ['J02', 'J03', 'J04'], scenarios: ['SCN-01'], useCases: ['UC-02', 'UC-05'], states: [...phase1States, state('permission-denied', '权限被拒绝', '显示未继续资格校核或绑定；权限判定证据待确认。', { message: '当前无法继续访问资格校核；权限判定原因待确认。', nextAction: '退出页面，或联系门店人工核对；处理权限待确认。', sot: '待确认：权限判定事实源与角色映射', event: '待确认：权限拒绝事件名称与触发条件', tracking: '待确认：权限拒绝、退出与人工核对埋点口径' }), state('checking', '校核中', '检查资格。'), state('eligible', '可绑定', '可授权继续。'), state('existing-member', '已有会员', '说明原因。'), state('protection-conflict', '保护期冲突', '说明原因。'), state('authorization-denied', '授权被拒绝', '可退出。'), state('expired', '已过期', '邀请码失效说明。'), state('bound', '已绑定', '确认下一步。')], criteria: [...consumerCriteria, 'Q-SEC-04'], htmlPath: 'pages/mp-referral-03.html', readiness: 'design-ready; identity mapping unknown', decision: 'D04', legacyAliases: ['P08'] },
      { screenId: 'MP-REFERRAL-04', title: '邀请进度与到账', phase: 'Phase 1', source: source('KIMI-18', 'Adapt', 'CRM/YS/SCRM 事件、T+0/T+1 口径与退机扣回待确认。'), personas: ['PER-01'], journeys: ['J05', 'J08'], scenarios: ['SCN-01', 'SCN-04'], useCases: ['UC-01', 'UC-03'], states: [...phase1States, state('bound', '已绑定', '绑定节点。'), state('waiting-test', '待测听', '等待事件。'), state('test-settling', '测听结算中', '等待结算。'), state('purchased', '已购机', '等待到账。'), state('awarded', '已到账', '积分确认。'), state('delayed', '数据延迟', '解释时效。'), state('returned', '退机扣回', '展示扣回原因。')], criteria: [...consumerCriteria], htmlPath: 'pages/mp-referral-04.html', readiness: 'design-ready; event contract unknown', decision: 'D04', legacyAliases: ['P09'] },
      { screenId: 'MP-POINTS-01', title: '积分明细', phase: 'Conditional', source: source('KIMI-05', 'Adapt', '双账户、来源、时间和退机扣回口径待数据确认。'), personas: ['PER-01'], journeys: ['J05', 'J06'], scenarios: ['SCN-02', 'SCN-04'], useCases: ['UC-03', 'UC-04'], states: [...phase1States, state('success', '已加载', '显示每笔来源、时间、原因与状态。')], criteria: [...consumerCriteria], htmlPath: 'pages/mp-points-01.html', readiness: 'conditional; ledger evidence unknown', decision: 'D04', legacyAliases: ['P10'] },
      { screenId: 'MP-MY-01', title: '我的', phase: 'Phase 1', source: source('KIMI-07', 'Adapt', '家庭协同仅保留 Phase 2 预览或隐藏。'), personas: ['PER-01'], journeys: ['J06', 'J07'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [...phase1States], criteria: [...consumerCriteria, 'Q-UX-07'], htmlPath: 'pages/mp-my-01.html', readiness: 'design-ready; family capability excluded', decision: 'D04', legacyAliases: ['P11'] },
      { screenId: 'PC-DASHBOARD-01', title: '运营看板', phase: 'Phase 1', source: source('KIMI-06', 'Adapt', '漏斗口径、数据源和导出字段待运营与数据负责人确认。'), visualReferences: ['REF-MED-02'], personas: ['PER-04', 'PER-05'], journeys: ['J03', 'J05', 'J06'], scenarios: ['SCN-04'], useCases: ['UC-03', 'UC-06'], states: [...phase1States, state('permission-denied', '权限被拒绝', '看板保持脱敏且不展示受限指标；权限证据待确认。', { message: '当前角色无权查看所选运营指标；权限范围待确认。', nextAction: '申请人工核对角色与数据范围；审批流程待确认。', sot: '待确认：运营角色、指标范围与权限事实源', event: '待确认：看板权限拒绝事件名称与触发条件', tracking: '待确认：权限拒绝与申请核对埋点口径' }), state('HQ_VIEW', '总部视角', '总部可在权限允许的组织层级中逐级下钻；权限、组织树和指标事实源待确认。', { message: '当前为总部视角，可按全国、大区、区域、城市、门店逐级查看；可见范围待确认。', nextAction: '选择下一层级查看数据；组织树与授权规则待确认。', sot: '待确认：总部角色、组织树与指标范围事实源', event: '待确认：总部视角进入与组织下钻事件', tracking: '待确认：总部视角、层级选择与下钻埋点口径' }), state('STORE_VIEW', '门店视角', '当前门店范围锁定，不可切换至其他门店；门店归属和权限事实源待确认。', { message: '当前为门店视角，仅展示当前门店上下文；门店范围待确认。', nextAction: '查看当前门店指标，或联系人工核对门店范围；流程待确认。', sot: '待确认：门店归属、角色与可见范围事实源', event: '待确认：门店视角进入与范围锁定事件', tracking: '待确认：门店视角、范围锁定与人工核对埋点口径', scopeLocked: true }), state('PARTIAL-SCOPE', '部分组织范围', '仅显示已授权的组织范围，不显示未经授权汇总；授权边界待确认。', { message: '当前仅可查看部分组织范围，未授权汇总不会展示；可见范围待确认。', nextAction: '调整至已授权范围，或申请人工核对权限；流程待确认。', sot: '待确认：组织授权范围与角色事实源', event: '待确认：部分组织范围识别事件', tracking: '待确认：部分范围展示、权限申请与人工核对埋点口径' }), state('STALE-DATA', '数据延迟', '数据可能延迟，更新时间和新鲜度口径待确认。', { message: '当前数据可能延迟，最新更新时间待确认。', nextAction: '稍后刷新，或联系人工核对数据；刷新时机待确认。', sot: '待确认：指标数据源、更新时间与新鲜度事实源', event: '待确认：数据延迟识别事件与阈值', tracking: '待确认：延迟提示、刷新与人工核对埋点口径' }), state('PARTIAL-DATA', '部分数据', '当前范围的数据未完整返回，指标口径和缺失原因待确认。', { message: '当前仅展示已返回的数据，缺失范围与指标口径待确认。', nextAction: '保留当前筛选并联系人工核对缺失数据；处理流程待确认。', sot: '待确认：指标数据源、完整性与缺失原因事实源', event: '待确认：部分数据返回事件与判断规则', tracking: '待确认：部分数据提示、筛选保留与人工核对埋点口径' }), state('STORE-LEAF', '门店叶子节点', '已到达门店叶子节点，仅显示门店上下文，不再提供下钻；门店归属待确认。', { message: '当前已到达门店层级，仅展示该门店上下文，不能继续下钻。', nextAction: '使用面包屑返回上级，或查看当前门店指标；返回规则待确认。', sot: '待确认：门店层级、归属与上下文事实源', event: '待确认：门店叶子节点进入事件', tracking: '待确认：门店叶子展示、面包屑返回与指标查看埋点口径', drillAction: null }), state('UNAVAILABLE', '组织或权限不可用', '组织树或权限服务不可用时不展示未经核验范围；服务状态待确认。', { message: '当前无法获取组织或权限范围，数据展示受限；服务状态待确认。', nextAction: '稍后重试，或联系人工核对组织与权限；处理流程待确认。', sot: '待确认：组织树、权限服务与可用性事实源', event: '待确认：组织或权限不可用事件', tracking: '待确认：不可用提示、重试与人工核对埋点口径' })], criteria: ['R1', 'R2', 'R3', 'R4', 'R5', 'Q-SCOPE-01', 'Q-UX-03', 'Q-UX-05', 'Q-FE-02', 'Q-SEC-03', 'Q-SEC-04', 'Q-OPS-01', 'Q-OPS-02', 'Q-OPS-03', 'Q-OPS-04', 'Q-OPS-05', 'Q-OPS-06', 'Q-OPS-07', 'Q-OPS-08'], dashboardContract: { viewScopes: ['HQ', 'STORE'], hierarchyLevels: ['GLOBAL', 'REGION', 'AREA', 'CITY', 'STORE'], stateIds: ['HQ_VIEW', 'STORE_VIEW', 'PARTIAL-SCOPE', 'STALE-DATA', 'PARTIAL-DATA', 'STORE-LEAF', 'UNAVAILABLE'], metricIds: ['INVITES', 'BIND_RATE', 'TEST_CONVERSION', 'PURCHASE_CONVERSION', 'POINTS_ACCURACY'], metrics: ['INVITES', 'BIND_RATE', 'TEST_CONVERSION', 'PURCHASE_CONVERSION', 'POINTS_ACCURACY'], reportCapabilities: ['MONTHLY_EXCEL'], pushCapabilities: [], criteriaIds: ['Q-OPS-01', 'Q-OPS-02', 'Q-OPS-03', 'Q-OPS-04', 'Q-OPS-05', 'Q-OPS-06', 'Q-OPS-07', 'Q-OPS-08'], metricDefinitions: '待确认', freshnessValues: '待确认', owners: '待确认', systems: '待确认', apiExamples: '待确认' }, htmlPath: 'pages/pc-dashboard-01.html', readiness: 'design-ready; metrics definition unknown', decision: 'D04', legacyAliases: ['P12'] },
      { screenId: 'PC-STORE-01', title: '门店工作台', phase: 'Conditional', source: source('CANVAS-05', 'Adapt', '门店权限、补绑写入和审计字段待确认。'), visualReferences: ['REF-MED-01'], personas: ['PER-03'], journeys: ['J03', 'J04', 'J06'], scenarios: ['SCN-03'], useCases: ['UC-04', 'UC-05'], states: [...phase1States, state('permission-denied', '权限被拒绝', '未提交补绑或外部写入；角色与审计证据待确认。', { message: '当前角色无补绑操作权限；权限判定原因待确认。', nextAction: '申请人工核对角色权限，或进入只读人工兜底；流程待确认。', sot: '待确认：门店角色、补绑权限与范围事实源', event: '待确认：门店补绑权限拒绝事件名称与触发条件', tracking: '待确认：权限拒绝、申请核对与人工兜底埋点口径' })], criteria: ['R1', 'R2', 'R3', 'R4', 'R5', 'Q-SCOPE-01', 'Q-UX-02', 'Q-UX-03', 'Q-UX-05', 'Q-FE-02', 'Q-SEC-03', 'Q-SEC-04'], htmlPath: 'pages/pc-store-01.html', readiness: 'conditional; permissions and audit unknown', decision: 'D04', legacyAliases: ['P14'] },
      { screenId: 'PC-EXCEPTION-01', title: '异常处理', phase: 'Phase 1', source: source('CANVAS-05', 'Adapt', '异常原因码、处理权限和审计留存待业务/IT 确认。'), personas: ['PER-03', 'PER-04', 'PER-05'], journeys: ['J03', 'J05', 'J06'], scenarios: ['SCN-03', 'SCN-04'], useCases: ['UC-03', 'UC-05', 'UC-06'], states: [...phase1States, state('permission-denied', '权限被拒绝', '异常记录未被修改；处理权限与审计证据待确认。', { message: '当前角色无权处理所选异常；可见范围与原因待确认。', nextAction: '申请人工核对处理权限，保留现有异常记录；流程待确认。', sot: '待确认：异常类型、角色与处理权限事实源', event: '待确认：异常处理权限拒绝事件名称与触发条件', tracking: '待确认：权限拒绝、权限申请与人工复核埋点口径' })], criteria: ['R1', 'R2', 'R3', 'R4', 'R5', 'Q-SCOPE-01', 'Q-UX-03', 'Q-UX-05', 'Q-FE-02', 'Q-SEC-03', 'Q-SEC-04'], htmlPath: 'pages/pc-exception-01.html', readiness: 'design-ready; exception taxonomy unknown', decision: 'D04', legacyAliases: ['P15'] },
      { screenId: 'P2-APPOINTMENT-01', title: '预约：选择服务', phase: 'Phase 2', source: source('KIMI-08', 'Reference', '仅作未来预约参考。'), personas: ['PER-01'], journeys: ['J04'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01'], htmlPath: 'pages/p2-appointment-01.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-B1'] },
      { screenId: 'P2-APPOINTMENT-02', title: '预约：选择门店', phase: 'Phase 2', source: source('KIMI-09', 'Reference', '仅作未来预约参考。'), personas: ['PER-01'], journeys: ['J04'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01'], htmlPath: 'pages/p2-appointment-02.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-B2'] },
      { screenId: 'P2-APPOINTMENT-03', title: '预约：选择时间', phase: 'Phase 2', source: source('KIMI-10', 'Reference', '仅作未来预约参考。'), visualReferences: ['REF-MED-03', 'REF-MED-04'], personas: ['PER-01'], journeys: ['J04'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01'], htmlPath: 'pages/p2-appointment-03.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-B3'] },
      { screenId: 'P2-APPOINTMENT-04', title: '预约：确认提交', phase: 'Phase 2', source: source('KIMI-11', 'Reference', '仅作未来预约参考。'), personas: ['PER-01'], journeys: ['J04'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01'], htmlPath: 'pages/p2-appointment-04.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-B4'] },
      { screenId: 'P2-FAMILY-01', title: '家庭协同：成员入口', phase: 'Phase 2', source: source('KIMI-12', 'Reference', '仅作未来家庭协同参考。'), personas: ['PER-01'], journeys: ['J07'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01'], htmlPath: 'pages/p2-family-01.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-F1'] },
      { screenId: 'P2-FAMILY-02', title: '家庭协同：授权管理', phase: 'Phase 2', source: source('KIMI-13', 'Reference', '仅作未来家庭协同参考。'), personas: ['PER-01'], journeys: ['J07'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01', 'Q-SEC-04'], htmlPath: 'pages/p2-family-02.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-F2'] },
      { screenId: 'P2-FAMILY-03', title: '家庭协同：服务协助', phase: 'Phase 2', source: source('KIMI-14', 'Reference', '仅作未来家庭协同参考。'), personas: ['PER-01'], journeys: ['J07'], scenarios: ['SCN-02'], useCases: ['UC-04'], states: [state('preview', 'Phase 2 预览', '不进入 Phase 1 主链。')], criteria: ['R1', 'R2', 'Q-SCOPE-01', 'Q-SEC-04'], htmlPath: 'pages/p2-family-03.html', readiness: 'future-preview', decision: 'D04', legacyAliases: ['P2-F3'] },
    ],
    chains: {
      phase1MainChain: { chainId: 'CHAIN-01', title: '推荐人发起邀请至进度', personas: ['PER-01'], journeys: ['J01', 'J02', 'J08'], scenarios: ['SCN-01'], useCases: ['UC-01'], screens: ['MP-REFERRAL-01', 'MP-REFERRAL-02', 'MP-REFERRAL-04'] },
      referralBindingChain: { chainId: 'CHAIN-02', title: '新客绑定', personas: ['PER-02'], journeys: ['J02', 'J03', 'J04'], scenarios: ['SCN-01'], useCases: ['UC-02'], screens: ['MP-REFERRAL-03'] },
      benefitsStoreChain: { chainId: 'CHAIN-03', title: '会员权益与门店承接', personas: ['PER-01', 'PER-03'], journeys: ['J06', 'J07'], scenarios: ['SCN-02', 'SCN-03'], useCases: ['UC-04', 'UC-05'], screens: ['MP-BENEFITS-01', 'PC-STORE-01'] },
      operationsExceptionChain: { chainId: 'CHAIN-04', title: '运营异常处理', personas: ['PER-04', 'PER-05'], journeys: ['J03', 'J05', 'J06'], scenarios: ['SCN-04'], useCases: ['UC-03', 'UC-05', 'UC-06'], screens: ['PC-DASHBOARD-01', 'PC-EXCEPTION-01'] },
    },
    sources: {
      manifestPath: 'references/source-manifest.js',
      policy: 'Source metadata is canonical only in references/source-manifest.js; screens retain only sourceId references and treatment evidence.',
    },
  };

  for (const screen of data.screens) {
    if (!Array.isArray(screen.visualReferences) || !screen.visualReferences.length) screen.visualReferences = ['REF-MED-04'];
    if (requiredStateBaselines[screen.screenId]) screen.requiredStates = [...requiredStateBaselines[screen.screenId]];
  }

  global.AMPLIFON_TRACEABILITY = data;
  global.AMPLIFON_TRACEABILITY_DATA = data;
})(window);
