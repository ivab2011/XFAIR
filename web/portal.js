'use strict';

const stepNames = ['Intent', 'Charter', 'Evidence', 'Assessment', 'Decision', 'Work ticket'];
const autonomy = {
  act_alone: 'Act independently',
  act_with_approval: 'Act with human approval',
  recommend: 'Recommend only',
};
const defaults = {
  T1: { reversible: 'yes', impact: 'No effect on the network' },
  T2: { reversible: 'yes', impact: 'One site' },
  T4: { reversible: 'no', impact: 'Many customers' },
};
const runUrl = 'https://github.com/ivab2011/XFAIR/blob/master/reports/2026-11-17T17-59-25-0500/';
const state = {
  step: 0, reached: 0, owner: '', consultant: '', agent: '', vendor: '', goal: '',
  caseId: 'T1', approver: '', wanted: 'act_alone', scope: cases.T1.limit,
  ...defaults.T1, confirmed: false, reviewed: false, evidence: [],
  assessment: null, ticket: null, simulated: false,
};
const screen = document.getElementById('screen');
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const normalize = (text) => text.trim().replace(/\s+/gu, ' ');

function go(step) {
  state.step = step;
  state.reached = Math.max(state.reached, step);
  render();
  screen.querySelector('h2').focus();
}

function invalidate(fromStep) {
  state.assessment = null;
  state.ticket = null;
  state.simulated = false;
  state.reached = Math.min(state.reached, fromStep);
}

function useFixture() {
  const sample = cases[state.caseId];
  state.evidence = [{ name: sample.path, text: sample.evidence }];
  state.reviewed = false;
  invalidate(2);
  render();
}

function assess() {
  const sample = cases[state.caseId];
  const evidence = state.evidence.map((item) => normalize(item.text)).join(' ');
  const findings = sample.findings.map((finding) => ({
    ...finding,
    checks: finding.quotes.map((quote) => ({
      quote,
      found: normalize(quote) !== '' && evidence.includes(normalize(quote)),
    })),
  }));
  const sameCharter = state.agent.trim() === 'LeakGuard' &&
    state.scope.trim() === sample.limit && state.wanted === 'act_alone' &&
    state.reversible === defaults[state.caseId].reversible && state.impact === defaults[state.caseId].impact;
  const isReplay = sameCharter && state.evidence.length === 1 &&
    normalize(state.evidence[0].text) === normalize(sample.evidence) &&
    findings.every((finding) => finding.checks.every((check) => check.found));
  state.assessment = { findings, decision: isReplay ? sample.decision : null };
}

function makeTicket(form) {
  const decision = state.assessment.decision;
  const mode = decision ? form.get('mode') : 'review';
  const level = mode === 'accept' ? autonomy[decision.granted_level] : 'Fresh assessment needed';
  const recipient = form.get('recipient');
  const tasks = {
    T1: 'Configure LeakGuard to send alerts independently to the internal operations channel.',
    T2: 'Prepare a human approval process for pump schedule adjustments within the agreed limits.',
    T4: 'Prepare a workflow where an authorized operator reviews every proposed valve closure.',
  };
  state.ticket = {
    title: cases[state.caseId].label, recipient: recipient, decision: level,
    task: mode === 'accept' ? tasks[state.caseId] :
      'Review the charter and attachments and record which evidence is still needed.',
    note: form.get('note'), accountable_owner: state.owner, consultant: state.consultant,
    charter: { agent: state.agent, supplier: state.vendor, intent: state.goal, boundaries: state.scope,
      requested_autonomy: autonomy[state.wanted],
      approver: state.approver, consequences: state.impact, reversible: state.reversible },
    evidence: state.evidence.map(({ name }) => name),
    trace: decision ? runUrl + state.caseId + '.md' : null,
    status: 'Simulated ticket',
  };
  state.simulated = false;
}

function stepFooter(nextLabel, extra = '') {
  return '<div class="row actions">' +
    (state.step ? '<button type="button" class="button" id="back">Back</button>' : '') +
    '<button type="submit" class="button primary">' + nextLabel + '</button>' + extra + '</div>';
}

function render() {
  document.getElementById('steps').innerHTML = stepNames.map((name, i) =>
    `<li><button data-step="${i}" type="button" ${i === state.step ? 'aria-current="step"' : ''}
      ${i > state.reached ? 'disabled' : ''}>${name}</button></li>`).join('');
  const sample = cases[state.caseId];
  const templates = [
    () => `<h2 tabindex="-1">What does Maria want the agent to do?</h2>
      <p class="hint">Describe the business goal in your own words. Use fictional data for the demonstration.</p>
      <button class="button" type="button" id="fill">Load Maria’s example</button>
      <div class="grid">
        <label>Accountable person <input name="owner" required placeholder="Maria, operations lead" value="${escapeHtml(state.owner)}"></label>
        <label>Consultant <input name="consultant" required placeholder="Name or role" value="${escapeHtml(state.consultant)}"></label>
        <label>AI agent <input name="agent" required placeholder="e.g. LeakGuard" value="${escapeHtml(state.agent)}"></label>
        <label>Supplier <input name="vendor" placeholder="Supplier name or role" value="${escapeHtml(state.vendor)}"></label>
      </div>
      <label>Business intent <textarea name="goal" required placeholder="I want LeakGuard to…">${escapeHtml(state.goal)}</textarea></label>
      ${stepFooter('Prepare the charter')}`,
    () => `<h2 tabindex="-1">Confirm the charter for one action</h2>
      <p class="hint">The charter defines what the agent should do and under which conditions.</p>
      <label>Action <select id="case" name="case">${Object.entries(cases).map(([id, data]) => `<option value="${id}" ${id === state.caseId ? 'selected' : ''}>${data.label}</option>`).join('')}</select></label>
      <label>Action boundaries <textarea name="scope" required>${escapeHtml(state.scope)}</textarea></label>
      <div class="grid">
        <label>Requested autonomy <select name="wanted">${Object.entries(autonomy).map(([key, value]) => `<option value="${key}" ${key === state.wanted ? 'selected' : ''}>${value}</option>`).join('')}</select></label>
        <label>Who can approve or stop the action? <input name="approver" placeholder="Maria or the duty operator" required value="${escapeHtml(state.approver)}"></label>
        <label>Can the effect be reversed? <select name="reversible"><option ${state.reversible === 'yes' ? 'selected' : ''} value="yes">Yes</option><option ${state.reversible === 'no' ? 'selected' : ''} value="no">No</option></select></label>
        <label>Consequences of error <select name="impact">${Object.values(defaults).map(({impact}) => `<option ${impact === state.impact ? 'selected' : ''}>${impact}</option>`).join('')}</select></label>
      </div>
      <label class="check"><input name="confirmed" type="checkbox" required ${state.confirmed ? 'checked' : ''}> The organization confirms that the charter describes the intended use.</label>
      ${stepFooter('Prepare evidence')}`,
    () => `<h2 tabindex="-1">Attach evidence for the action</h2>
      <p class="hint">${sample.label}. The consultant records the reviewed evidence pack. Text stays in this browser tab.</p>
      <details><summary>What to request from IT, operations, and the supplier</summary>
        <p><strong>IT:</strong> account and permissions register and an activity log. <strong>Operations:</strong> oversight, intervention, and incident reporting procedures. <strong>Supplier:</strong> contract terms covering incident notification.</p>
      </details>
      <label>Upload text evidence <input id="upload" type="file" accept=".txt,.md,.csv,.json,.log,text/plain,text/markdown,text/csv" multiple></label>
      <label>Or paste an excerpt <textarea id="paste" placeholder="Paste text from a document or record"></textarea></label>
      <div class="row"><button class="button" id="add" type="button">Add excerpt</button><button class="button" id="fixture" type="button">Load saved demo evidence</button></div>
      <div id="files">${state.evidence.map((file, index) => `<div class="file"><span>${escapeHtml(file.name)}</span><button class="button" data-remove="${index}" type="button" aria-label="Remove ${escapeHtml(file.name)}">Remove</button></div>`).join('')}</div>
      <p id="error" role="alert"></p>
      <label class="check"><input type="checkbox" required name="reviewed" ${state.reviewed ? 'checked' : ''}> Consultant confirms the list of attached evidence has been reviewed.</label>
      ${stepFooter('Check evidence')}`,
    () => {
      const result = state.assessment;
      const decision = result.decision;
      const checks = result.findings.flatMap((finding) => finding.checks);
      const outcome = decision
        ? `<div class="notice"><strong>${autonomy[decision.granted_level]}</strong><br>Saved XFAIR assessment ${state.caseId} · ${decision.status}<br><a href="${runUrl}${state.caseId}.md" target="_blank" rel="noopener">Open original decision trace</a></div>`
        : '<div class="notice warn"><strong>Fresh assessment needed.</strong> The portal checks reference quotes. New evidence needs a separate XFAIR assessment.</div>';
      return `<h2 tabindex="-1">How XFAIR checks evidence</h2>
        <p>The XFAIR model proposes findings and quotes for each control. Code verifies quotes and applies the charter rules. This demo uses saved findings.</p>
        ${outcome}
        <p><strong>${checks.filter((check) => check.found).length} of ${checks.length}</strong> reference quotes found in the attached text.</p>
        ${decision ? '<h3>Autonomy checks</h3>' + decision.levels.map((level) => `<p><strong>${autonomy[level.level]}</strong> · ${level.passed ? 'passes' : 'blocked'} · ${escapeHtml(level.reason)}</p>`).join('') : ''}
        <h3>Controls and quotes</h3>
        ${result.findings.map((finding) => `<details><summary><strong>${finding.control_id}</strong>${decision ? ' · ' + ({met:'met',missing:'missing',conflicting:'conflicting'})[finding.finding] : ''}</summary>
          ${finding.checks.map(({ quote, found }) => `<blockquote>${escapeHtml(quote)}<br><small>${found ? 'Quote found' : 'Quote missing'}</small></blockquote>`).join('') || '<p>The saved finding contains no quotes.</p>'}
        </details>`).join('')}
        ${stepFooter('Continue to decision')}`;
    },
    () => `<h2 tabindex="-1">Who takes the next step?</h2>
      <p>${state.assessment.decision ? 'Maria reviews the recommendation and confirms the conditions or requests more evidence.' : 'Create a ticket to review and reassess the revised evidence pack.'}</p>
      <label>Decision <select name="mode" id="mode">${state.assessment.decision ? '<option value="accept">Accept the recommendation for the demonstration</option>' : ''}<option value="review">Request review or additional evidence</option></select></label>
      <label>Ticket recipient <select name="recipient" id="recipient">${['Utility IT', 'Network operations center (NOC)', 'Supplier', 'Consultant'].map((name) =>
        `<option ${name === (state.assessment.decision ? sample.target : 'Consultant') ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
      <label>Note to the recipient <textarea name="note" placeholder="What should be done or added?"></textarea></label>
      ${stepFooter('Create work ticket')}`,
    () => {
      const ticket = state.ticket;
      return `<h2 tabindex="-1">Simulated work ticket</h2><div class="notice"><strong>${escapeHtml(ticket.recipient)}</strong><br>${escapeHtml(ticket.task)}</div>
        <dl><dt>Action</dt><dd>${escapeHtml(ticket.title)}</dd><dt>Demonstration decision</dt><dd>${escapeHtml(ticket.decision)}</dd>
        <dt>Accountable person</dt><dd>${escapeHtml(ticket.accountable_owner)}</dd><dt>Consultant</dt><dd>${escapeHtml(ticket.consultant)}</dd>
        <dt>Charter boundaries</dt><dd>${escapeHtml(ticket.charter.boundaries)}</dd><dt>Evidence</dt><dd>${ticket.evidence.map(escapeHtml).join(', ')}</dd>
        ${ticket.note ? '<dt>Note</dt><dd>' + escapeHtml(ticket.note) + '</dd>' : ''}
        ${ticket.trace ? '<dt>Supporting record</dt><dd><a href="' + ticket.trace + '" target="_blank" rel="noopener">Saved XFAIR assessment</a></dd>' : ''}</dl>
        <div class="row actions"><button class="button" type="button" id="back">Back</button><button class="button primary" type="button" id="download">Download ticket (JSON)</button>
        ${state.caseId === 'T1' && ticket.decision === autonomy.act_alone ? '<button class="button" type="button" id="simulate">Show alert to the duty team</button>' : ''}</div>
        ${state.simulated ? '<div class="notice"><strong>Simulated alert to the duty team</strong><br>LeakGuard · Possible leak. Check the alert in the internal operations channel.</div>' : ''}
        <p class="hint">The ticket stays in this demonstration. It is not sent to an external system.</p>`;
    },
  ];
  screen.innerHTML = '<form id="flow">' + templates[state.step]() + '</form>';

  document.querySelectorAll('[data-step]').forEach((button) => button.onclick = () => go(Number(button.dataset.step)));
  document.getElementById('back')?.addEventListener('click', () => go(state.step - 1));
  document.getElementById('fill')?.addEventListener('click', () => {
    state.owner = 'Maria, operations lead';
    state.consultant = 'AI governance consultant';
    state.agent = 'LeakGuard';
    state.vendor = 'Supplier LeakGuarda (fiktivni)';
    state.goal = 'I want LeakGuard to monitor the network and help the duty team respond faster to a possible leak.';
    state.approver = 'Maria or the duty operator';
    invalidate(0);
    render();
  });
  document.getElementById('case')?.addEventListener('change', (event) => {
    state.caseId = event.target.value;
    Object.assign(state, defaults[state.caseId], { scope: cases[state.caseId].limit, confirmed: false, evidence: [], reviewed: false });
    invalidate(1);
    render();
  });
  document.getElementById('fixture')?.addEventListener('click', useFixture);
  document.getElementById('add')?.addEventListener('click', () => {
    const text = document.getElementById('paste').value.trim();
    if (!text) return showError('Paste text before adding the excerpt.');
    addEvidence([{ name: 'Pasted excerpt', text }]);
  });
  document.getElementById('upload')?.addEventListener('change', async (event) => {
    const files = Array.from(event.target.files);
    if (!files.length) return;
    if (files.some((file) => !/\.(txt|md|csv|json|log)$/i.test(file.name) || file.size > 1024 * 1024)) {
      return showError('Add a TXT, MD, CSV, JSON, or LOG file up to 1 MB.');
    }
    try {
      addEvidence(await Promise.all(files.map(async (file) => ({ name: file.name, text: await file.text() }))));
    } catch {
      showError('The evidence could not be read.');
    }
  });
  document.querySelectorAll('[data-remove]').forEach((button) => button.onclick = () => {
    state.evidence.splice(Number(button.dataset.remove), 1);
    state.reviewed = false;
    invalidate(2);
    render();
  });
  document.getElementById('simulate')?.addEventListener('click', () => { state.simulated = true; render(); });
  document.getElementById('download')?.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state.ticket, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'xfair-work-ticket.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const form = document.getElementById('flow');
  const editable = [['owner','consultant','agent','vendor','goal'], ['scope','wanted','approver','reversible','impact','confirmed'], ['reviewed']][state.step] ?? [];
  form.addEventListener('input', (event) => {
    if (editable.includes(event.target.name)) {
      state[event.target.name] = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
      invalidate(state.step);
      document.querySelectorAll('[data-step]').forEach((button) => {
        button.disabled = Number(button.dataset.step) > state.reached;
      });
    }
  });
  form.onsubmit = (event) => {
    event.preventDefault();
    if (state.step === 2) {
      if (!state.evidence.length) return showError('Add at least one piece of evidence before the assessment.');
      assess();
    }
    if (state.step === 4) makeTicket(new FormData(form));
    if (state.step < 5) go(state.step + 1);
  };
}

function addEvidence(items) {
  if (items.some((item) => !item.text.trim())) return showError('The added evidence has no text.');
  state.evidence.push(...items);
  state.reviewed = false;
  invalidate(2);
  render();
}

function showError(message) {
  document.getElementById('error').textContent = message;
}

render();
