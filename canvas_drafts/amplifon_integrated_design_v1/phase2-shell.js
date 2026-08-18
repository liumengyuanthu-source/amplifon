/* Local-only interactions for Phase 2 concept pages. No external state is read or written. */
(function initializePhase2Concept(global) {
  if (!global.document) return;
  const root = global.document.querySelector('main[data-screen-id][data-phase="Phase 2"]');
  if (!root) return;
  const feedback = root.querySelector('[data-concept-feedback]');
  const report = (message) => {
    if (!feedback) return;
    feedback.textContent = `${message}；仅更新本地概念稿视觉，不会提交数据。`;
    feedback.hidden = false;
  };

  for (const button of root.querySelectorAll('[data-select-group]')) {
    button.addEventListener('click', () => {
      const group = button.dataset.selectGroup;
      for (const peer of root.querySelectorAll(`[data-select-group="${group}"]`)) peer.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      report(`已选择“${button.dataset.optionLabel ?? '概念选项'}”`);
    });
  }
  for (const button of root.querySelectorAll('[data-concept-toggle]')) {
    button.addEventListener('click', () => {
      const nextValue = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', String(nextValue));
      report(`权限开关示意已${nextValue ? '打开' : '关闭'}，最终权限模型待确认`);
    });
  }
  for (const button of root.querySelectorAll('[data-concept-action]')) {
    button.addEventListener('click', () => report(button.dataset.feedback ?? '已触发概念交互'));
  }
}(window));
