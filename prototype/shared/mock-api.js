/* 兼容重建：Mock API —— request(name, payload, {delay}) → Promise */
(function () {
  'use strict';
  window.AmplifonMockApi = {
    request: function (name, payload, opts) {
      var delay = (opts && opts.delay) || 100;
      return new Promise(function (resolve) {
        setTimeout(function () { resolve({ ok: true, name: name, payload: payload || {} }); }, delay);
      });
    }
  };
})();
