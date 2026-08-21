/* Amplifon Phase 1 shared browser contracts. */
(function attachContracts(global) {
  'use strict';
  global.AmplifonContracts = Object.freeze({
    stateStorageKey: 'amplifon-demo-state-v2',
    identityModes: Object.freeze(['GUEST', 'MEMBER', 'INVITEE']),
    bindingStatuses: Object.freeze(['UNBOUND', 'PENDING_VERIFICATION', 'BOUND']),
    referralStages: Object.freeze(['CREATED', 'SHARED', 'VIEWED', 'AUTHORIZED', 'BOUND', 'ARRIVED', 'TESTED', 'PURCHASED'])
  });
})(window);
