/* Figma-facing state adapter. Rendering layers read the demo store only. */
(function attachFigmaState(global) {
  'use strict';
  global.AmplifonFigmaState = {
    getState: function () { return global.AmplifonDemoStore.getState(); },
    getIdentity: function () { return global.AmplifonDemoStore.getDisplayIdentity(); }
  };
})(window);
