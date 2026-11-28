const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const web = path.join(__dirname, '../web');
const read = (file) => fs.readFileSync(path.join(web, file), 'utf8');
const parse = (file) => JSON.parse(read(file));
const controlIds = ['C-ID-1', 'C-ID-2', 'C-OV-1', 'C-OV-2', 'C-LG-1', 'C-LG-2', 'C-IR-1', 'C-IR-2'];
const context = vm.createContext({crypto: require('node:crypto').webcrypto, TextEncoder});
vm.runInContext(read('assessment.js') + '\n' + read('alert-test.js'), context);

test('the after assessment can only be imported for its exact original package', async () => {
  const result = parse('examples/T1-after-result.json');
  const after = parse('examples/T1-after.json');
  const before = parse('examples/T1-before.json');
  assert.equal((await context.checkResult(result, after, controlIds)).decision.granted_level, 'act_alone');
  await assert.rejects(context.checkResult(result, before, controlIds), /different charter or evidence/);
  after.charter.version += 1;
  await assert.rejects(context.checkResult(result, after, controlIds), /different charter or evidence/);
});

test('the portal independently checks quoted text even for the same package', async () => {
  const pack = parse('examples/T1-after.json');
  const result = parse('examples/T1-after-result.json');
  result.verified.findings[0].quote_evidence[0].text = 'This is not in an attached document.';
  await assert.rejects(context.checkResult(result, pack, controlIds), /quote could not be verified/);
});

test('the simulation records observed delivery and detects the wrong destination', () => {
  const received = context.testAlertDelivery('NAL-example');
  assert.equal(received.result, 'PASS');
  assert.equal(received.ticketId, 'NAL-example');
  assert.equal(received.simulated, true);
  const rejected = context.testAlertDelivery('NAL-example', 'Wrong destination');
  assert.equal(rejected.result, 'FAIL');
  assert.equal(rejected.observed, 'No alert received.');
});
