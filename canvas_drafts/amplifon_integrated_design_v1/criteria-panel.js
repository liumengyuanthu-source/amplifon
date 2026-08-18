/* Criteria and safe-preview panels. Classic-script compatible for file:// use. */
(function attachCriteriaPanel(global) {
  'use strict';

  const data = global.AMPLIFON_TRACEABILITY;
  const sourcePaths = global.AMPLIFON_SOURCE_PATHS || {};
  const byId = (items, key, id) => items.find((item) => item[key] === id);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  }[character]));

  function openScreen(screenId, focus) {
    const screen = byId(data.screens, 'screenId', screenId);
    if (!screen) return;
    close('page-preview');
    const panel = document.getElementById('criteria-panel');
    document.getElementById('criteria-panel-id').textContent = screen.screenId;
    document.getElementById('criteria-title').textContent = `${screen.title} · 验收与状态`;
    const criteria = screen.criteria.map((id) => byId(data.criteria, 'criterionId', id)).filter(Boolean);
    const requiredStates = Array.isArray(screen.requiredStates) ? screen.requiredStates : [];
    const coveredStateIds = new Set(screen.states.map((state) => state.stateId));
    const coveredStates = requiredStates.filter((stateId) => coveredStateIds.has(stateId));
    const uncoveredStates = requiredStates.filter((stateId) => !coveredStateIds.has(stateId));
    const isKimiSource = screen.source.sourceId.startsWith('KIMI-');
    const sourceHref = isKimiSource ? `references/kimi-source-map.html#${screen.source.sourceId}` : sourcePaths[screen.source.sourceId];
    const sourceLinkLabel = isKimiSource ? `${screen.source.sourceId} · Kimi 来源行` : `${screen.source.sourceId} · 本地来源稿`;
    const visualLinks = screen.visualReferences.map((referenceId) => `<a href="references/inspiration-board.html#${escapeHtml(referenceId)}">${escapeHtml(referenceId)}</a>`).join(' · ');
    const coverage = requiredStates.length ? `${coveredStates.length}/${requiredStates.length} · ${Math.round((coveredStates.length / requiredStates.length) * 100)}%` : `${screen.states.length} states · baseline pending`;
    const stateRows = screen.states.map((state) => `<article class="detail-row"><b>${escapeHtml(state.label)} · ${escapeHtml(state.stateId)}</b><br><span>用户文案：</span>${escapeHtml(state.message)}<br><span>下一步：</span>${escapeHtml(state.nextAction)}<br><span>SoT：</span>${escapeHtml(state.sot)}<br><span>事件：</span>${escapeHtml(state.event)}<br><span>验收证据：</span>${escapeHtml(state.evidence)}<br><span>Tracking：</span>${escapeHtml(state.tracking)}</article>`).join('');
    const criterionRows = criteria.map((criterion) => `<article class="detail-row"><b>${escapeHtml(criterion.criterionId)} · ${escapeHtml(criterion.title)}</b><br>${escapeHtml(criterion.acceptance)}</article>`).join('');
    document.getElementById('criteria-panel-content').innerHTML = `
      <section class="detail-section"><h3>Readiness 与来源决策</h3><div class="detail-grid"><div class="detail-row"><b>Phase</b><br>${escapeHtml(screen.phase)}</div><div class="detail-row"><b>Readiness</b><br>${escapeHtml(screen.readiness)}</div><div class="detail-row"><b>State coverage</b><br>${escapeHtml(coverage)}<br><span>Required baseline: ${escapeHtml(requiredStates.length ? requiredStates.join(' / ') : '待确认')}</span>${uncoveredStates.length ? `<br><span>Uncovered: ${escapeHtml(uncoveredStates.join(' / '))}</span>` : ''}</div><div class="detail-row"><b>Source decision</b><br>${escapeHtml(screen.source.sourceId)} · ${escapeHtml(screen.source.treatment)}<br><span>${escapeHtml(screen.source.evidence)}</span></div><div class="detail-row"><b>视觉参考层</b><br><a href="${escapeHtml(sourceHref)}">${escapeHtml(sourceLinkLabel)}</a><br>${visualLinks}<br><span>从当前 Canonical Screen 反查其来源处理与对应图像借鉴边界。</span></div></div></section>
      <section class="detail-section"><h3>Criteria · ${criteria.length}</h3><div class="detail-grid">${criterionRows}</div></section>
      <section class="detail-section"><h3>State evidence · ${screen.states.length}</h3><div class="detail-grid">${stateRows}</div></section>`;
    panel.hidden = false;
    if (focus) panel.querySelector('.close-button').focus();
  }

  function openSource(screenId) {
    const screen = byId(data.screens, 'screenId', screenId);
    if (!screen) return;
    const sourceId = screen.source.sourceId;
    openPathPreview(sourceId, `来源稿 · ${sourceId}`, sourcePaths[sourceId], 'source');
  }

  function openPreview(screenId) {
    const screen = byId(data.screens, 'screenId', screenId);
    if (!screen) return;
    openPathPreview(screen.screenId, screen.title, screen.htmlPath, 'page');
  }

  function openPathPreview(referenceId, title, targetPath, kind) {
    close('criteria-panel');
    const panel = document.getElementById('page-preview');
    const frame = document.getElementById('preview-frame');
    const placeholder = document.getElementById('preview-placeholder');
    document.getElementById('preview-id').textContent = referenceId;
    document.getElementById('preview-title').textContent = title;
    frame.classList.remove('is-ready');
    placeholder.hidden = false;
    panel.hidden = false;
    if (!targetPath) {
      frame.removeAttribute('src');
      placeholder.innerHTML = `<b>Missing / placeholder</b><p>${escapeHtml(referenceId)} 未在稳定来源索引中登记，未打开空白预览。</p>`;
      return;
    }
    const targetLink = `<a href="${escapeHtml(targetPath)}" target="_blank" rel="noopener">在新窗口打开</a>`;
    placeholder.innerHTML = `<b>正在检查${kind === 'source' ? '来源稿' : '页面'}目标</b><p>${escapeHtml(targetPath)}</p>${targetLink}`;

    let completed = false;
    const timeout = global.setTimeout(() => {
      if (!completed) placeholder.innerHTML = `<b>Missing / placeholder</b><p>目标 ${escapeHtml(targetPath)} 尚未生成或无法由 file:// 安全读取。</p>${targetLink}`;
    }, 900);
    frame.onload = () => {
      let validDocument = false;
      try {
        const body = frame.contentDocument?.body;
        validDocument = Boolean(body && body.children.length && (body.textContent.trim() || body.querySelector('img, svg, canvas, video')));
      } catch {
        validDocument = false;
      }
      completed = true;
      global.clearTimeout(timeout);
      if (validDocument) {
        placeholder.hidden = true;
        frame.classList.add('is-ready');
      } else {
        placeholder.innerHTML = `<b>Missing / placeholder</b><p>目标 ${escapeHtml(targetPath)} 不存在或不可读；预览不会显示为空白。</p>${targetLink}`;
      }
    };
    frame.src = targetPath;
  }

  function close(panelId) {
    const panel = document.getElementById(panelId);
    if (panel) panel.hidden = true;
    if (panelId === 'page-preview') {
      const frame = document.getElementById('preview-frame');
      frame.removeAttribute('src');
      frame.classList.remove('is-ready');
    }
  }

  global.AmplifonCriteriaPanel = { openScreen, openSource, openPreview, close };
})(window);
