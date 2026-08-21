/* Local demo analytics. Events remain in AmplifonDemoStore/localStorage. */
(function attachAnalytics(global) {
  'use strict';
  global.AmplifonAnalytics = {
    track: function (eventName, payload) {
      return global.AmplifonDemoStore.track(eventName, payload);
    },
    getEvents: function () {
      return global.AmplifonDemoStore.getEvents();
    }
  };
})(window);
