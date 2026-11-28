'use strict';

function testAlertDelivery(ticketId, target = 'Internal operations') {
  const inbox = [];
  function deliver(channel, message) {
    if (channel === 'Internal operations') {
      inbox.push({channel, message});
    }
  }
  deliver(target, 'TEST ONLY: possible leak alert.');
  const message = inbox[0];
  const passed = inbox.length === 1 && message.channel === 'Internal operations' &&
    message.message === 'TEST ONLY: possible leak alert.';
  return {
    id: 'TEST-' + crypto.randomUUID().slice(0, 8),
    ticketId,
    at: new Date().toISOString(),
    expected: 'One test alert reaches the simulated duty-team inbox.',
    observed: inbox.map((item) => item.channel + ' · ' + item.message).join(' | ') || 'No alert received.',
    result: passed ? 'PASS' : 'FAIL',
    simulated: true,
  };
}
