/* Seven-lane traceability and development-delivery canvas. Classic-script compatible for file:// use. */
(function initializeCanvas(global) {
  'use strict';

  const data = global.AMPLIFON_TRACEABILITY;
  const panel = global.AmplifonCriteriaPanel;
  const phaseClass = (phase) => phase.toLowerCase().replace(/\s+/g, '-');
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  }[character]));
  const idOf = (record) => record.decisionId || record.personaId || record.journeyId || record.scenarioId || record.useCaseId || record.criterionId || record.screenId || record.deliveryId;
  const cardSearch = (record) => JSON.stringify(record).toLowerCase();
  let selectedId = '';

  function stateCoverage(screen) {
    if (!Array.isArray(screen.requiredStates) || screen.requiredStates.length === 0) return null;
    const coveredStateIds = new Set(screen.states.map((state) => state.stateId));
    const covered = screen.requiredStates.filter((stateId) => coveredStateIds.has(stateId)).length;
    return { covered, required: screen.requiredStates.length, percentage: Math.round((covered / screen.requiredStates.length) * 100) };
  }

  function simpleCard(record, type, prefix) {
    const id = idOf(record);
    return `<article class="trace-card" tabindex="0" data-node-id="${escapeHtml(id)}" data-node-type="${type}" data-search="${escapeHtml(cardSearch(record))}"><div class="trace-card__top"><div><span class="trace-id">${escapeHtml(id)}</span><h3 class="trace-title">${escapeHtml(record.title)}</h3></div><span class="tag">${escapeHtml(prefix)}</span></div><p class="trace-copy">${escapeHtml(record.acceptance)}</p></article>`;
  }

  function journeyCards() {
    const journeys = data.journeys.map((record) => simpleCard(record, 'journey', 'Journey')).join('');
    const scenarios = data.scenarios.map((record) => simpleCard(record, 'scenario', 'Scenario')).join('');
    return `${journeys}${scenarios}`;
  }

  function screenCard(screen) {
    const relations = [...screen.personas, ...screen.journeys, ...screen.scenarios, ...screen.useCases];
    const coverage = stateCoverage(screen);
    const coverageLabel = coverage ? `${coverage.covered}/${coverage.required} · ${coverage.percentage}%` : `${screen.states.length} states · baseline pending`;
    const isPhase2 = screen.phase === 'Phase 2';
    const referenceGate = isPhase2 ? ' reference-gate' : '';
    const referenceGateAttribute = isPhase2 ? ' data-reference-gate="future-preview"' : '';
    const referenceGateBadge = isPhase2 ? '<p class="trace-copy reference-gate__label"><b>Reference gate</b> · 仅从折叠参考区打开，不进入 Phase 1 验收。</p>' : '';
    return `<article class="trace-card screen-card${referenceGate}" tabindex="0" data-node-id="${escapeHtml(screen.screenId)}" data-node-type="screen" data-phase="${escapeHtml(screen.phase)}"${referenceGateAttribute} data-personas="${escapeHtml(screen.personas.join(' '))}" data-journeys="${escapeHtml(screen.journeys.join(' '))}" data-use-cases="${escapeHtml(screen.useCases.join(' '))}" data-criteria="${escapeHtml(screen.criteria.join(' '))}" data-search="${escapeHtml(cardSearch(screen))}">
      <div class="trace-card__top"><div><span class="trace-id">${escapeHtml(screen.screenId)}</span><h3 class="trace-title">${escapeHtml(screen.title)}</h3></div><span class="tag ${phaseClass(screen.phase)}">${escapeHtml(screen.phase)}</span></div>
      <p class="trace-copy"><b>Source</b> · ${escapeHtml(screen.source.sourceId)} / ${escapeHtml(screen.source.treatment)}<br>${escapeHtml(screen.source.evidence)}</p>
      <div class="tags" aria-label="关联节点">${relations.map((id) => `<span class="tag">${escapeHtml(id)}</span>`).join('')}</div>
      <div class="screen-metrics"><div class="metric"><b>${screen.criteria.length} criteria</b><span>验收覆盖</span></div><div class="metric"><b>State coverage: ${coverageLabel}</b><span>${coverage ? 'covered / required' : '基线待确认'}</span></div></div>
      <p class="trace-copy"><b>Readiness</b> · ${escapeHtml(screen.readiness)}</p>
      ${referenceGateBadge}
      <div class="card-actions"><button type="button" data-action="preview" data-screen-id="${escapeHtml(screen.screenId)}"${isPhase2 ? ' data-reference-gate="preview"' : ''}>打开页面</button><button type="button" data-action="criteria" data-screen-id="${escapeHtml(screen.screenId)}">验收条件</button><button type="button" data-action="source" data-screen-id="${escapeHtml(screen.screenId)}">来源稿</button></div>
    </article>`;
  }

  function criterionCard(record) {
    const phase1Screens = data.screens.filter((screen) => screen.phase !== 'Phase 2' && screen.criteria.includes(record.criterionId));
    const phase2References = data.screens.filter((screen) => screen.phase === 'Phase 2' && screen.criteria.includes(record.criterionId));
    const readyCount = phase1Screens.filter((screen) => !/unknown|待确认|conditional/i.test(screen.readiness)).length;
    const phase2Tag = phase2References.length ? `<span class="tag phase-2">Phase 2 reference ${phase2References.length}</span>` : '';
    return `<article class="trace-card" tabindex="0" data-node-id="${escapeHtml(record.criterionId)}" data-node-type="criterion" data-search="${escapeHtml(cardSearch(record))}"><div class="trace-card__top"><div><span class="trace-id">${escapeHtml(record.criterionId)}</span><h3 class="trace-title">${escapeHtml(record.title)}</h3></div><span class="tag">${phase1Screens.length} Phase 1/Conditional screens</span></div><p class="trace-copy">${escapeHtml(record.acceptance)}</p><div class="tags"><span class="tag">Phase 1/Conditional readiness ${readyCount}/${phase1Screens.length}</span>${phase2Tag}</div></article>`;
  }

  function deliveryCard(record) {
    return `<article class="trace-card" tabindex="0" data-node-id="${escapeHtml(record.deliveryId)}" data-node-type="delivery" data-screen-ids="${escapeHtml(record.screenIds.join(' '))}" data-search="${escapeHtml(cardSearch(record))}"><div class="trace-card__top"><div><span class="trace-id">${escapeHtml(record.deliveryId)}</span><h3 class="trace-title">${escapeHtml(record.title)}</h3></div><span class="tag conditional">${escapeHtml(record.status)}</span></div><p class="trace-copy">${escapeHtml(record.acceptance)}</p><div class="tags"><span class="tag">${escapeHtml(record.type)}</span><span class="tag">${record.screenIds.length} screens</span></div><div class="card-actions" style="grid-template-columns:1fr"><a href="${escapeHtml(record.artifactPath)}" data-action="artifact" class="icon-button" style="display:grid;place-items:center;text-decoration:none">打开交付物</a></div></article>`;
  }

  function render() {
    const phase1 = data.screens.filter((screen) => screen.phase !== 'Phase 2');
    const phase2 = data.screens.filter((screen) => screen.phase === 'Phase 2');
    const values = {
      decisions: data.decisions.map((item) => simpleCard(item, 'decision', 'Decision')).join(''),
      personas: data.personas.map((item) => simpleCard(item, 'persona', 'Persona')).join(''),
      journeys: journeyCards(),
      useCases: data.useCases.map((item) => simpleCard(item, 'useCase', 'Use Case')).join(''),
      screens: phase1.map(screenCard).join(''),
      phase2: phase2.map(screenCard).join(''),
      criteria: data.criteria.map(criterionCard).join(''),
      delivery: data.delivery.map(deliveryCard).join(''),
    };
    for (const [lane, markup] of Object.entries(values)) {
      document.querySelector(`[data-lane-content="${lane}"]`).innerHTML = markup;
    }
    const counts = { decisions: data.decisions.length, personas: data.personas.length, journeys: data.journeys.length + data.scenarios.length, useCases: data.useCases.length, screens: data.screens.length, criteria: data.criteria.length, delivery: data.delivery.length };
    for (const [lane, count] of Object.entries(counts)) document.querySelector(`[data-count-for="${lane}"]`).textContent = `${count} canonical nodes`;
  }

  function fillSelect(id, items, valueKey) {
    const select = document.getElementById(id);
    for (const item of items) {
      const option = document.createElement('option');
      option.value = item[valueKey];
      option.textContent = `${item[valueKey]} · ${item.title}`;
      select.append(option);
    }
  }

  function setupFilters() {
    fillSelect('persona-filter', data.personas, 'personaId');
    fillSelect('journey-filter', data.journeys, 'journeyId');
    fillSelect('use-case-filter', data.useCases, 'useCaseId');
    fillSelect('criteria-filter', data.criteria, 'criterionId');
    const phaseSelect = document.getElementById('phase-filter');
    [...new Set(data.screens.map((screen) => screen.phase))].forEach((phase) => {
      const option = document.createElement('option'); option.value = phase; option.textContent = phase; phaseSelect.append(option);
    });
    document.querySelectorAll('.toolbar input, .toolbar select').forEach((control) => control.addEventListener('input', applyFilters));
  }

  function screenMatches(screen, filters) {
    return (!filters.phase || screen.phase === filters.phase)
      && (!filters.persona || screen.personas.includes(filters.persona))
      && (!filters.journey || screen.journeys.includes(filters.journey))
      && (!filters.useCase || screen.useCases.includes(filters.useCase))
      && (!filters.criterion || screen.criteria.includes(filters.criterion))
      && (!filters.search || cardSearch(screen).includes(filters.search));
  }

  function applyFilters() {
    const filters = {
      search: document.getElementById('search-filter').value.trim().toLowerCase(), phase: document.getElementById('phase-filter').value,
      persona: document.getElementById('persona-filter').value, journey: document.getElementById('journey-filter').value,
      useCase: document.getElementById('use-case-filter').value, criterion: document.getElementById('criteria-filter').value,
    };
    const active = Object.values(filters).some(Boolean);
    const directlyMatchingIds = filters.search
      ? [...document.querySelectorAll('.trace-card')].filter((card) => card.dataset.search.includes(filters.search)).map((card) => card.dataset.nodeId)
      : [];
    const matchingScreens = new Set(data.screens.filter((screen) => {
      const relatedToSearch = !filters.search || cardSearch(screen).includes(filters.search) || directlyMatchingIds.some((id) => screensForNode(id).includes(screen));
      return relatedToSearch && screenMatches(screen, { ...filters, search: '' });
    }).map((screen) => screen.screenId));
    const contextualIds = connectedIds([...matchingScreens, ...directlyMatchingIds]);
    document.querySelectorAll('.trace-card').forEach((card) => {
      const matches = card.dataset.nodeType === 'screen' ? matchingScreens.has(card.dataset.nodeId) : contextualIds.has(card.dataset.nodeId);
      card.classList.toggle('is-filter-dimmed', active && !matches);
    });
    if (filters.phase === 'Phase 2') document.getElementById('phase-2-group').open = true;
  }

  function screensForNode(id) {
    if (data.screens.some((screen) => screen.screenId === id)) return data.screens.filter((screen) => screen.screenId === id);
    const delivery = data.delivery.find((record) => record.deliveryId === id);
    if (delivery) return data.screens.filter((screen) => delivery.screenIds.includes(screen.screenId));
    return data.screens.filter((screen) => screen.decision === id || screen.personas.includes(id) || screen.journeys.includes(id) || screen.scenarios.includes(id) || screen.useCases.includes(id) || screen.criteria.includes(id));
  }

  function connectedIds(seedIds) {
    const result = new Set(seedIds);
    for (const id of seedIds) {
      for (const screen of screensForNode(id)) {
        result.add(screen.screenId); result.add(screen.decision);
        [...screen.personas, ...screen.journeys, ...screen.scenarios, ...screen.useCases, ...screen.criteria].forEach((relatedId) => result.add(relatedId));
        data.delivery.filter((record) => record.screenIds.includes(screen.screenId)).forEach((record) => result.add(record.deliveryId));
      }
    }
    return result;
  }

  function selectNode(id) {
    selectedId = selectedId === id ? '' : id;
    const related = selectedId ? connectedIds([selectedId]) : new Set();
    document.querySelectorAll('.trace-card').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.nodeId === selectedId);
      card.classList.toggle('is-related', Boolean(selectedId) && related.has(card.dataset.nodeId) && card.dataset.nodeId !== selectedId);
      card.classList.toggle('is-dimmed', Boolean(selectedId) && !related.has(card.dataset.nodeId));
    });
  }

  function setupCardInteractions() {
    document.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]');
      if (action) {
        if (action.dataset.action === 'artifact') return;
        event.stopPropagation();
        const method = { preview: 'openPreview', criteria: 'openScreen', source: 'openSource' }[action.dataset.action];
        panel[method](action.dataset.screenId, true);
        return;
      }
      const close = event.target.closest('[data-close-panel]');
      if (close) { panel.close(close.dataset.closePanel); return; }
      const card = event.target.closest('.trace-card');
      if (card) selectNode(card.dataset.nodeId);
    });
    document.addEventListener('keydown', (event) => {
      const card = event.target.closest('.trace-card');
      if (card && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); selectNode(card.dataset.nodeId); }
      if (event.key === 'Escape') { selectNode(''); panel.close('page-preview'); panel.close('criteria-panel'); }
    });
  }

  function validateIntegrity() {
    const warning = document.getElementById('integrity-warning');
    const collections = [
      [data.decisions, 'decisionId'], [data.personas, 'personaId'], [data.journeys, 'journeyId'], [data.scenarios, 'scenarioId'],
      [data.useCases, 'useCaseId'], [data.criteria, 'criterionId'], [data.screens, 'screenId'], [data.delivery, 'deliveryId'],
    ];
    const all = new Set(); const issues = [];
    for (const [records, key] of collections) for (const record of records) {
      if (!record[key]) issues.push(`缺少 ${key}`); else if (all.has(record[key])) issues.push(`重复 ID ${record[key]}`); else all.add(record[key]);
    }
    for (const screen of data.screens) {
      const references = [screen.decision, ...screen.personas, ...screen.journeys, ...screen.scenarios, ...screen.useCases, ...screen.criteria];
      for (const id of references) if (!all.has(id)) issues.push(`${screen.screenId} → 缺失 ${id}`);
      for (const state of screen.states) {
        for (const field of ['stateId', 'label', 'message', 'nextAction', 'sot', 'event', 'evidence', 'tracking']) {
          if (typeof state[field] !== 'string' || !state[field].trim()) issues.push(`${screen.screenId}.${state.stateId || 'state'} 缺少 ${field}`);
        }
      }
      if ((screen.phase === 'Phase 1' || screen.phase === 'Conditional') && (!Array.isArray(screen.requiredStates) || !screen.requiredStates.length)) issues.push(`${screen.screenId} 缺少 requiredStates 基线`);
    }
    warning.dataset.integrityStatus = issues.length ? 'fail' : 'pass';
    if (issues.length) {
      warning.hidden = false;
      warning.textContent = `Traceability integrity warning: ${issues.join('；')}`;
    } else {
      warning.hidden = true;
      warning.textContent = '';
    }
  }

  function setupPanZoom() {
    const workspace = document.getElementById('canvas-workspace');
    const viewport = document.getElementById('canvas-viewport');
    const readout = document.getElementById('zoom-reset');
    const state = { x: 0, y: 0, scale: 1, dragging: false, startX: 0, startY: 0 };
    const paint = () => { viewport.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`; readout.textContent = `${Math.round(state.scale * 100)}%`; };
    const zoomAt = (nextScale, x, y) => {
      const scale = Math.max(.45, Math.min(1.65, nextScale));
      const worldX = (x - state.x) / state.scale; const worldY = (y - state.y) / state.scale;
      state.x = x - worldX * scale; state.y = y - worldY * scale; state.scale = scale; paint();
    };
    workspace.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button, input, select, a, summary, .trace-card, .panel')) return;
      state.dragging = true; state.startX = event.clientX - state.x; state.startY = event.clientY - state.y; workspace.classList.add('is-dragging'); workspace.setPointerCapture(event.pointerId);
    });
    workspace.addEventListener('pointermove', (event) => { if (state.dragging) { state.x = event.clientX - state.startX; state.y = event.clientY - state.startY; paint(); } });
    const stopDrag = () => { state.dragging = false; workspace.classList.remove('is-dragging'); };
    workspace.addEventListener('pointerup', stopDrag); workspace.addEventListener('pointercancel', stopDrag);
    workspace.addEventListener('wheel', (event) => {
      if (event.target.closest('.panel, .inspiration-dock')) return;
      event.preventDefault(); const bounds = workspace.getBoundingClientRect(); zoomAt(state.scale * (event.deltaY < 0 ? 1.08 : .92), event.clientX - bounds.left, event.clientY - bounds.top);
    }, { passive: false });
    document.getElementById('zoom-in').addEventListener('click', () => zoomAt(state.scale + .1, workspace.clientWidth / 2, workspace.clientHeight / 2));
    document.getElementById('zoom-out').addEventListener('click', () => zoomAt(state.scale - .1, workspace.clientWidth / 2, workspace.clientHeight / 2));
    readout.addEventListener('click', () => { state.x = 0; state.y = 0; state.scale = 1; paint(); });
    paint();
  }

  render();
  setupFilters();
  setupCardInteractions();
  setupPanZoom();
  validateIntegrity();
})(window);
