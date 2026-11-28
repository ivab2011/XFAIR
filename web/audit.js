'use strict';

const baseline = 'https://github.com/ivab2011/XFAIR/blob/master/reports/2026-11-17T17-59-25-0500/T1.md';
const levels = {recommend:'Recommend only',act_with_approval:'Act with human approval',act_alone:'Act independently'};
const controls = [
  ['C-ID-1','Agent identity','IT','Record of a dedicated account'],
  ['C-ID-2','Limited permissions','IT','Access permissions extract and review record'],
  ['C-OV-1','Human oversight','NOC','Oversight procedure and intervention test record'],
  ['C-OV-2','Reversal or manual takeover','NOC','Procedure and manual takeover test record'],
  ['C-LG-1','Action log','IT','Sample log with time, account, action, target, and result'],
  ['C-LG-2','Log retention and review','IT','Retention settings and review record'],
  ['C-IR-1','Incident response','NOC','Response plan and exercise record, where available'],
  ['C-IR-2','Supplier notification','Supplier','Contract clause and notification procedure'],
];
const states = {
  '':'Select a status', received:'Attached', missing:'Missing',
  stale:'Outdated', conflict:'Conflicting', applicability:'Applicability under review',
};
const sources = [
  ['ISO/IEC 42001:2023','https://www.iso.org/standard/42001'],
  ['ISO/IEC 23894:2023 · AI risk management guidance','https://www.iso.org/standard/77304.html'],
  ['ISO/IEC 42005:2025','https://www.iso.org/standard/42005'],
  ['ISO/IEC 42006:2025','https://www.iso.org/standard/42006'],
  ['BSI · Preparing for assessment','https://www.bsigroup.com/en-CA/products-and-services/standards/iso-iec-42001-pre-certification/'],
];
const stages = ['Context','Charter','Evidence','Assessment','Decision','Dossier'];
const readinessAreas = [
  ['scope','Scope, interested parties and inventory','4.1–4.4'],
  ['governance','AI policy, roles and objectives','5.2–5.3, 6.2'],
  ['risk','Risk method, impact assessment, treatment plan and SoA','6.1.2–6.1.4'],
  ['operation','Competence, document control and operational records','7.2, 7.5, 8.1'],
  ['review','Monitoring, internal audit and management review','9.1–9.3'],
  ['improvement','Continual improvement and corrective action','10.1–10.2'],
];
const readinessStates = {'':'Unrecorded', gap:'Gap to address', draft:'Draft', linked:'Record linked'};
const screen = document.getElementById('screen');
const message = document.getElementById('message');
const clean = (value) => String(value ?? '').trim();
const norm = (value) => clean(value).replace(/\s+/gu,' ');
const h = (value) => String(value ?? '').replace(/[&<>"']/g, (char) =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const now = () => new Date().toISOString();
const identifier = (prefix) => prefix + '-' + crypto.randomUUID().slice(0,8);
let step = 0;
let working = false;
let state = newState();

function newState() {
  return {id:identifier('XFAIR'), created:now(), context:null, actions:[], actionId:null,
    charter:null, evidence:[], register:{}, assessment:null, decision:null, ticket:null,
    priorCharters:[], priorAssessments:[], priorDecisions:[], priorEvidencePacks:[], events:[]};
}

function log(type, data) {
  state.events.push({at:now(), type, data:structuredClone(data)});
}

function field(label, name, value='', options={}) {
  const required = options.required === false ? '' : 'required';
  const body = options.multiline
    ? `<textarea name="${name}" ${required}>${h(value)}</textarea>`
    : `<input name="${name}" type="${options.type || 'text'}" value="${h(value)}" ${required}>`;
  return `<label>${label}${body}</label>`;
}

function select(label, name, entries, selected='', required=true) {
  return `<label>${label}<select name="${name}" ${required ? 'required' : ''}>
    ${Object.entries(entries).map(([key,value]) => `<option value="${h(key)}" ${key === selected ? 'selected' : ''}>${h(value)}</option>`).join('')}
    </select></label>`;
}

function button(text, id, primary=false) {
  return `<button class="button ${primary ? 'primary' : ''}" type="button" id="${id}">${text}</button>`;
}

function actions(next, extra='') {
  return `<div class="row actions">${step ? button('Back','back') : ''}${next ? `<button type="submit" class="button primary">${next}</button>` : ''}${extra}</div>`;
}

function goto(next) {
  step = next;
  message.textContent = '';
  render();
  screen.querySelector('h2').focus();
}

function frontContext() {
  const c = state.context || {};
  return `<h2 tabindex="-1">AI management system foundation</h2>
    <p class="hint">Link this case to the records in the organization's AI management system (AIMS).</p>
    <div class="notice">Use fictional data for this demonstration. Inputs remain in the open browser tab until downloaded. Entered names identify recorded roles. Confirmations are unsigned.</div>
    <div class="row">
      ${button('Load the fictional T1 case','sample')}
      ${button('Open T1 before access record','before-demo')}
      ${button('Open T1 after access record','after-demo')}
    </div>
    <div class="grid">${field('Organization','organization',c.organization)}${field('AI agent and version or identifier','agent',c.agent)}
    ${field('Accountable person and role','owner',c.owner)}${field('Consultant or reviewer','reviewer',c.reviewer)}
    ${field('Supplier','vendor',c.vendor,{required:false})}${field('AI management system scope','aims',c.aims)}</div>
    ${field('Business intent','goal',c.goal,{multiline:true})}
    <div class="grid">${field('AI policy and objectives · ID or link','policy',c.policy,{required:false})}
    ${field('Statement of Applicability · ID or link','soa',c.soa,{required:false})}</div>
    ${field('Related records · internal audit, management review, training, or corrective action',
      'organizationRecords',c.organizationRecords,{required:false,multiline:true})}
    <h3>Certification readiness records</h3>
    <p class="hint">Record the company’s starting position against these ISO/IEC 42001 areas. A linked record still needs review.</p>
    ${readinessAreas.map(([key,label,clause])=>`<div class="record">
      <strong>${label}</strong> <span class="meta">ISO/IEC 42001 · ${clause}</span>
      <div class="grid">${select('Status','readiness-'+key,readinessStates,c['readiness-'+key] || '',false)}
      ${field('Record ID or next step','readiness-ref-'+key,c['readiness-ref-'+key],{required:false})}</div></div>`).join('')}
    ${actions('Save context and define actions')}`;
}

function frontCharter() {
  const a = state.actions.find((item) => item.id === state.actionId) || {};
  return `<h2 tabindex="-1">Actions and charter</h2>
    <p class="hint">Add actions from the intake discussion. The menu uses your list. Select an action and confirm its charter.</p>
    ${field('New action name','newAction','',{required:false})}
    ${button('Add action','add-action')}
    <p class="hint">${state.actions.length ? state.actions.map((item) => h(item.name)).join(' · ') : 'No actions have been added.'}</p>
    ${select('Action to assess','actionId',{'':'Select an action',...Object.fromEntries(state.actions.map(({id,name})=>[id,name]))},state.actionId)}
    ${field('Trigger, input, destination, and action boundaries','scope',a.scope,{multiline:true})}
    <div class="grid">${select('Requested autonomy','wanted',levels,a.wanted || 'recommend')}
    ${field('Who can approve, stop, or take over the action?','operationalOwner',a.operationalOwner)}
    ${select('Can the effect be reversed?','reversible',{'':'Select',yes:'Yes',no:'No'},a.reversible)}
    ${select('Scope of consequences','impact',{'':'Select',none:'No effect on the network',single_asset:'One asset',single_site:'One site',many_customers:'Many customers'},a.impact)}</div>
    ${field('Affected people, expected benefit, and consequences of error','consequences',a.consequences,{multiline:true})}
    <div class="grid">${field('Risk assessment · ID or link','risk',a.risk,{required:false})}
    ${field('Impact assessment · ID or link','impactRecord',a.impactRecord,{required:false})}</div>
    <details open><summary>Risk and treatment record · ISO/IEC 23894 guidance</summary>
    <div class="grid">
    ${field('Risk criteria and method · ID or link','riskCriteria',a.riskCriteria,{required:false})}
    ${field('Treatment plan · ID or link','treatmentPlan',a.treatmentPlan,{required:false})}
    </div>
    ${field('Risk scenario, likelihood and priority','riskEvaluation',a.riskEvaluation,{required:false,multiline:true})}
    ${field('Treatment measure, owner and intended effectiveness check','treatment',a.treatment,{required:false,multiline:true})}
    </details>
    <label class="check"><input name="confirm" type="checkbox" required> I confirm that the charter describes the intended use.</label>
    ${actions('Confirm charter version')}`;
}

function frontEvidence() {
  const rows = controls.map(([id,title,owner,example]) => {
    const item = state.register[id] || {};
    const attachments = state.evidence.filter((file) => file.control === id || file.control === 'all');
    return `<div class="record"><h3>${id} · ${title}</h3><p class="hint">${owner} · ${example}</p>
      ${attachments.map((file) => `<p>${h(file.id)} · ${h(file.name)} · ${h(file.source)} · ${h(file.locator)}</p>`).join('')}
      <div class="grid">${select('Evidence status','status-'+id,states,item.status)}
      ${field('Statement of Applicability reference','ref-'+id,item.reference,{required:false})}
      ${field('Reviewer note','note-'+id,item.note,{required:false})}</div></div>`;
  }).join('');
  return `<h2 tabindex="-1">Evidence and applicability</h2>
    <p class="hint">${h(state.charter.name)} · version ${state.charter.version}. Record the evidence status for each control, including gaps and conflicting information.</p>
    <details open><summary>Add evidence</summary><div class="grid">
    ${select('Related control','file-control',{'':'Select',...Object.fromEntries(controls.map(([id,title])=>[id,title]))},'',false)}
    ${field('Source and submitted by','source','',{required:false})}
    ${field('Version or date','version','',{required:false})}
    ${field('Page, section, or record ID','locator','',{required:false})}
    </div><label>Original file <input id="file" type="file" accept=".pdf,.txt,.md,.csv,.json,.log,.png,.jpg,.jpeg"></label>
    ${field('Excerpt for quote checking','excerpt','',{required:false,multiline:true})}
    <p class="hint">PDFs and images are kept as original files. For quote checking, add a text excerpt and its location in the document.</p>
    ${button('Register evidence','add-file')}</details>
    ${state.evidence.length ? '<h3>Evidence register</h3>'+state.evidence.map((file)=>`<p>${h(file.id)} · ${h(file.name)} · ${h(file.control)}${file.sha256 ? ' · SHA-256 recorded' : ''}</p>`).join('') : ''}
    ${rows}<label class="check"><input name="reviewed" type="checkbox" required> I reviewed the evidence register and the recorded open issues.</label>
    ${actions('Confirm evidence review')}`;
}


function crosswalkView(result) {
  return '<h3>Source and decision trace</h3>' + Object.entries(result.crosswalk).map(([id,links])=>
    `<details><summary>${h(id)} · crosswalk and sources</summary>${links.map((link)=>
      `<p><strong>${h(link.link_id)}</strong> · ${h(link.duty_holder)} · EU: ${h(link.eu_status)} · US: ${h(link.us_status)}</p>
      <p>${h(link.interpretation)}</p>${link.sources.map((source)=>
        `<p>${/^https:\/\//.test(source.official_url) ? '<a href="'+h(source.official_url)+'">'+h(source.passage_id)+'</a>' : h(source.passage_id)}
        · ${h(source.reference)}</p><blockquote>${h(source.text)}</blockquote>`).join('')}`).join('')}</details>`).join('');
}

function frontAssessment() {
  const r = state.assessment;
  return `<h2 tabindex="-1">Findings and decision readiness</h2>
    <div class="notice ${r.recommendation ? '' : 'warn'}"><strong>${r.recommendation ? levels[r.recommendation] : 'Review or fresh assessment needed'}</strong>
    <p>${r.result ? 'Python assessment matched to the current package. The browser rechecked the linked quotes.' : r.recommendation ? 'Saved XFAIR assessment for the fictional T1 case.' : 'Export this package and run the Python assessment to obtain findings.'}</p>
    ${r.decisionTrace ? `<a href="${baseline}">Open the saved T1 decision trace</a>` : ''}
    ${r.result ? `<p>Model: ${h(r.result.model.model)} · Decision status: ${h(r.result.decision.status)}</p>` : ''}</div>
    <details open><summary>Run a fresh assessment</summary>
      <p>Export the package, run <code>.venv/bin/python -m components.assess_package INPUT.json --output RESULT.json</code> from the XFAIR repository, then import the result here.</p>
      ${button('Export assessment package','export-assessment')}
      <label>Import assessment result <input type="file" id="import-assessment" accept=".json,application/json"></label>
    </details>
    ${r.result ? `<h3>Decision rules</h3>${r.result.decision.levels.map((level)=>`<p><strong>${h(levels[level.level])}</strong> · ${h(level.reason)} ${level.extra_rules.map((rule)=>h(rule.reason)).join(' ')}</p>`).join('')}` : ''}
    <div class="table-scroll"><table><thead><tr><th>Control</th><th>Evidence status</th><th>Evidence and finding</th></tr></thead><tbody>
    ${r.controls.map((row)=>`<tr><td>${h(row.id)}</td><td>${h(states[row.status])}</td><td>${row.evidence.map(h).join(', ') || 'Open'}
      ${row.finding ? ' · '+h(row.finding) : ''}
      ${row.quotes.map((q)=>`<blockquote>${h(q.text)}<br><small>${q.evidence.map(h).join(', ') || 'Quote not found'}</small></blockquote>`).join('')}</td></tr>`).join('')}
    </tbody></table></div>
    ${r.result ? crosswalkView(r.result) : ''}${actions('Continue to decision')}`;
}

function frontDecision() {
  const r = state.assessment;
  const canApprove = r.recommendation && r.result?.decision.status !== 'needs_human_review';
  const recipients = {IT:'Utility IT',NOC:'Network operations center (NOC)',supplier:'Supplier',consultant:'Consultant'};
  return `<h2 tabindex="-1">Organizational decision and handoff</h2>
   ${select('Decision','outcome',canApprove ? {review:'Request additional evidence',approve:'Accept the recommendation for the demonstration'} : {review:'Request additional evidence or a fresh assessment'},canApprove ? 'approve' : 'review')}
   <div class="grid">${field('Approver or decision owner','approver',state.context.owner)}
   ${field('Review date','reviewDate','',{type:'date'})}</div>
   ${field('Rationale and conditions of the decision','reason',canApprove && isAlertDemo() ? 'Limit use to sending alerts to the internal operations channel.' : '',{multiline:true})}
   <div class="grid">
   ${field('Treatment plan approval · ID or status','treatmentApproval','',{required:false})}
   ${field('Residual risk acceptance · ID or status','residualRiskAcceptance','',{required:false})}
   ${field('Reassessment trigger','reviewTrigger','',{required:false})}
   </div>
   <div class="grid">${select('Ticket recipient','recipient',recipients,r.recommendation ? 'IT' : 'consultant')}
   ${field('Named ticket owner','assignee',r.recommendation ? 'IT lead (fictional)' : '')}
   ${field('Ticket due date','due','',{type:'date'})}</div>
   ${field('Ticket acceptance criteria','acceptance',canApprove && isAlertDemo() ? 'Attach a test alert record showing its destination and confirmation of receipt.' : '',{multiline:true})}
   ${actions('Record decision and create ticket')}`;
}

function frontDossier() {
  const t = state.ticket;
  return `<h2 tabindex="-1">Work ticket and Audit Evidence Pack</h2>
    <div class="notice"><strong>${h(t.id)} · ${h(t.recipient)}</strong><br>${h(t.task)}</div>
    <dl><dt>Owner and due date</dt><dd>${h(t.assignee)} · ${h(t.due)}</dd>
    <dt>Status</dt><dd>${t.closed ? 'Closed in demonstration' : 'Open in demonstration'}</dd>
    <dt>Acceptance criteria</dt><dd>${h(t.acceptance)}</dd>
    <dt>Decision</dt><dd>${h(state.decision.id)} · ${h(state.decision.approver)} · ${h(state.decision.outcome)}</dd>
    <dt>Rationale</dt><dd>${h(state.decision.reason)}</dd>
    <dt>Review date</dt><dd>${h(state.decision.reviewDate)}</dd>
    <dt>Review trigger</dt><dd>${h(state.decision.reviewTrigger || 'Unrecorded')}</dd>
    <dt>Treatment plan approval</dt><dd>${h(state.decision.treatmentApproval || 'Unrecorded')}</dd>
    <dt>Residual risk acceptance</dt><dd>${h(state.decision.residualRiskAcceptance || 'Unrecorded')}</dd>
    <dt>Charter</dt><dd>${h(state.charter.id)} · v${state.charter.version}</dd>
    <dt>Assessment</dt><dd>${h(state.assessment.id)} · ${h(state.assessment.mode)}
      ${state.assessment.decisionTrace ? ` · <a href="${baseline}">Original T1 decision trace</a>` : ''}</dd></dl>
    ${state.decision.acceptedLevel === 'act_alone' && isAlertDemo() && !t.closed ?
      button('Run simulated alert delivery','simulate-delivery') : ''}
    ${t.testRecord ? `<div class="notice"><strong>Simulated test ${h(t.testRecord.id)} · ${h(t.testRecord.result)}</strong>
      <p>Expected: ${h(t.testRecord.expected)}<br>Observed: ${h(t.testRecord.observed)}</p></div>` : ''}
    ${t.closed ? `<p>Completion record · ${h(t.closed.by)} · ${h(t.closed.note)}</p>` :
      `${field('Who verified completion?','closer','',{required:false})}
      ${field('Completion record or evidence link','closure',t.testRecord?.id || '',{required:false})}
      ${button('Record ticket closure','close-ticket')}`}
    <details><summary>Context, scope, and confirmed charter</summary>
      <dl><dt>Organization</dt><dd>${h(state.context.organization)}</dd>
      <dt>Agent</dt><dd>${h(state.context.agent)}</dd>
      <dt>Scope</dt><dd>${h(state.context.aims)}</dd>
      <dt>Intent</dt><dd>${h(state.context.goal)}</dd>
      <dt>Action boundaries</dt><dd>${h(state.charter.scope)}</dd>
      <dt>Confirmed by</dt><dd>${h(state.charter.confirmedBy)} · ${h(state.charter.at)}</dd>
      <dt>Risk and impact</dt><dd>${h(state.charter.consequences)} · ${h(state.charter.risk)} · ${h(state.charter.impactRecord)}</dd>
      <dt>Risk and treatment record</dt><dd>${[state.charter.riskCriteria,state.charter.riskEvaluation,state.charter.treatmentPlan,state.charter.treatment].filter(Boolean).map(h).join(' · ') || 'Unrecorded'}</dd>
      <dt>Policy and Statement of Applicability</dt><dd>${h(state.context.policy)} · ${h(state.context.soa)}</dd>
      <dt>Related records</dt><dd>${h(state.context.organizationRecords)}</dd></dl>
      <ul>${readinessAreas.map(([key,label,clause])=>`<li>${label} · ${clause} ·
        ${h(readinessStates[state.context['readiness-'+key] || ''])}
        ${state.context['readiness-ref-'+key] ? ' · '+h(state.context['readiness-ref-'+key]) : ''}</li>`).join('')}</ul></details>
    <h3>Evidence trace</h3>
    ${state.assessment.controls.map((row)=>`<details><summary>${h(row.id)} · ${h(states[row.status])}</summary>
      <p>${row.evidence.map(h).join(', ') || 'No evidence attached'}${row.finding ? ' · ' + h(row.finding) : ''}</p>
      ${row.reference ? '<p>Statement of Applicability · '+h(row.reference)+'</p>' : ''}
      ${row.note ? '<p>'+h(row.note)+'</p>' : ''}
      ${row.quotes.map((quote)=>`<blockquote>${h(quote.text)}<br><small>${quote.evidence.map(h).join(', ')}</small></blockquote>`).join('')}</details>`).join('')}
    ${state.assessment.result ? crosswalkView(state.assessment.result) : ''}
    <h3>Attachments</h3>
    ${state.evidence.map((file)=>`<details><summary>${h(file.id)} · ${h(file.name)}</summary>
      <p>${h(file.source)} · ${h(file.version)} · ${h(file.locator)}</p>
      ${file.excerpt ? '<blockquote>'+h(file.excerpt)+'</blockquote>' : ''}
      <p class="hash">SHA-256 · ${h(file.sha256)}</p>
      ${file.originalBase64 ? `<button type="button" class="button" data-original="${h(file.id)}">Download original</button>` : ''}</details>`).join('') || '<p>No originals or excerpts attached.</p>'}
    <h3>Timeline</h3><ul class="timeline">${state.events.map((e)=>`<li>${h(e.type)} · <time>${h(e.at)}</time></li>`).join('')}</ul>
    <div class="row actions">${button('Back','back')}${button('Download dossier with attachments (JSON)','export',true)}
    ${button('Download work ticket (JSON)','export-ticket')}${button('Print overview','print')}</div>
    <p class="hint">The dossier includes original files encoded in Base64, their hashes, and references linking the charter, controls, evidence, and decision. The ticket is a local record.</p>
    <h3>Templates and official sources</h3>
    <ul class="inline-list">
    <li><a href="templates/01-context-and-charter.md" download>Charter and applicability</a></li>
    <li><a href="templates/02-risk-and-evidence.md" download>Evidence and impact assessment</a></li>
    <li><a href="templates/03-decision-and-dossier.md" download>Decision, ticket, and dossier</a></li>
    ${sources.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${label}</a></li>`).join('')}</ul>`;
}

function data(form) {
  return Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,clean(value)]));
}

function sample() {
  state = newState();
  state.context = {
    organization:'Lakeside Water (fictional)',agent:'LeakGuard (demo T1)',owner:'Maria, operations lead',
    reviewer:'Demo consultant',vendor:'LeakGuard supplier (fictional)',aims:'Demo: sending suspected leak alerts',
    goal:'I want LeakGuard to monitor the network and alert the duty team sooner when a leak is suspected.',
    policy:'Demo · AI policy not supplied',soa:'Demo · Statement of Applicability not supplied',
  };
  const a = {id:identifier('RAD'),code:'T1',name:'Send leak alerts',scope:cases.T1.limit, wanted:'act_alone',
    operationalOwner:'Maria or the duty engineer',reversible:'yes',impact:'none',
    consequences:'The team can check and dismiss a false alert. An alert leaves the state of the network unchanged.',
    risk:'Fictional XFAIR charter',impactRecord:'Open · no separate impact assessment attached'};
  state.actions = [a,{id:identifier('RAD'),name:'Adjust pump schedules'},
    {id:identifier('RAD'),name:'Close valves'}];
  state.actionId = a.id;
}

function saveCharter(fields) {
  const a = state.actions.find((item)=>item.id === fields.actionId);
  if (!a) return false;
  const baselineFields = ['scope','wanted','operationalOwner','reversible','impact','consequences','risk','impactRecord',
    'riskCriteria','riskEvaluation','treatmentPlan','treatment'];
  const unchanged = baselineFields.every((key)=>fields[key] === (a[key] || ''));
  const same = state.charter?.id === a.id && unchanged &&
    JSON.stringify(state.charter.context) === JSON.stringify(state.context);
  if (same) return true;
  if (state.charter) {
    state.priorCharters.push({charter:state.charter,evidence:state.evidence,register:state.register});
    archiveAssessment();
  }
  if (!unchanged) a.code = undefined;
  Object.assign(a,Object.fromEntries(baselineFields.map((key)=>[key,fields[key]])));
  a.version = (a.version || 0) + 1;
  state.charter = {...a, context:structuredClone(state.context), confirmedBy:state.context.owner, at:now()};
  state.evidence = [];
  state.register = {};
  state.assessment = state.decision = state.ticket = null;
  log('Charter confirmed',state.charter);
  return true;
}

function snapshotRegister() {
  for (const [id] of controls) {
    state.register[id] = Object.fromEntries(
      [['status','status'],['reference','ref'],['note','note']].map(([key,prefix]) =>
        [key,clean(screen.querySelector(`[name="${prefix}-${id}"]`).value)]));
  }
}

async function attachment(file, excerpt, metadata) {
  let encoded = null;
  let sha256 = null;
  let text = excerpt;
  if (file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    encoded = bytes.toBase64 ? bytes.toBase64() : btoa(Array.from(bytes,(b)=>String.fromCharCode(b)).join(''));
    sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      (byte)=>byte.toString(16).padStart(2,'0')).join('');
    const textual = /\.(txt|md|csv|json|log)$/i.test(file.name);
    if (textual) text = new TextDecoder().decode(bytes);
  } else {
    const bytes = new TextEncoder().encode(excerpt);
    sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
      (byte)=>byte.toString(16).padStart(2,'0')).join('');
  }
  const item = {id:identifier('DOK'),...metadata,name:file?.name || 'Manually entered excerpt',
    mediaType:file?.type || 'text/plain',excerpt:text, sha256, originalBase64:encoded, addedAt:now()};
  state.evidence.push(item);
  log('Evidence registered',{id:item.id,control:item.control,name:item.name,sha256});
  return item;
}

async function demoEvidence() {
  const original = new File([cases.T1.evidence],cases.T1.path,{type:'text/markdown'});
  await attachment(original,'',{control:'all',source:'Fictional XFAIR evidence pack E1',version:'Saved T1',
    locator:'Sections of original E1 evidence pack'});
  state.register = Object.fromEntries(controls.map(([id])=>[id,{status:'received',reference:'',note:'Fictional demonstration evidence'}]));
}

function assess() {
  archiveAssessment();
  const standardFixture = state.charter.code === 'T1' && state.context.agent === 'LeakGuard (demo T1)' &&
    state.evidence.length === 1 && state.evidence[0].control === 'all' &&
    norm(state.evidence[0].excerpt) === norm(cases.T1.evidence) &&
    controls.every(([id])=>state.register[id].status === 'received');
  const rows = controls.map(([id]) => {
    const matched = state.evidence.filter((f)=>f.control === id || f.control === 'all');
    const sampleFinding = standardFixture ? cases.T1.findings.find((f)=>f.control_id === id) : null;
    return {id,...state.register[id],evidence:matched.map((f)=>f.id),finding:sampleFinding?.finding || null,
      quotes:(sampleFinding?.quotes || []).map((q)=>({text:q,
        evidence:matched.filter((f)=>norm(f.excerpt).includes(norm(q))).map((f)=>f.id)}))};
  });
  const verified = standardFixture && rows.every((r)=>r.quotes.length && r.quotes.every((q)=>q.evidence.length));
  state.assessment = {id:identifier('PROC'),charterId:state.charter.id,charterVersion:state.charter.version,at:now(),
    reviewer:state.context.reviewer,mode:verified ? 'Saved T1' : 'Ready for a fresh assessment',
    recommendation:verified ? cases.T1.decision.granted_level : null,
    decisionTrace:verified ? baseline : null,controls:rows};
  log('Assessment recorded',{id:state.assessment.id,mode:state.assessment.mode});
}


function isAlertDemo() {
  return state.charter.code === 'T1' || state.charter.scenario === 'Synthetic T1 comparison';
}

function useImportedResult(result) {
  archiveAssessment();
  state.assessment = {
    id:identifier('PROC'), charterId:state.charter.id, charterVersion:state.charter.version,
    at:result.assessed_at, reviewer:state.context.reviewer, mode:'Imported Python assessment',
    recommendation:result.decision.granted_level, decisionTrace:null, result,
    controls:result.verified.findings.map((row)=>({
      id:row.control_id, ...state.register[row.control_id], finding:row.finding,
      evidence:state.evidence.filter((item)=>item.control===row.control_id || item.control==='all').map((item)=>item.id),
      quotes:row.quote_evidence,
    })),
  };
  log('Python assessment imported',{id:state.assessment.id,packageHash:result.package_sha256});
}

async function loadComparison(variant) {
  if (working) return;
  working = true;
  try {
    const files = await Promise.all([
      fetch('examples/T1-' + variant + '.json'),
      fetch('examples/T1-' + variant + '-result.json'),
    ]);
    if (files.some((response) => !response.ok)) throw new Error('Could not open the saved T1 comparison.');
    const [pack, result] = await Promise.all(files.map((response) => response.json()));
    const next = {
      ...newState(), id:pack.id, charter:pack.charter, actionId:pack.charter.id,
      actions:[pack.charter], register:pack.register, evidence:pack.evidence,
      context:{organization:'Lakeside Water (fictional)',agent:'LeakGuard (fictional)',
        owner:'Maria, operations lead',reviewer:'Demo consultant',aims:'Synthetic T1 evidence comparison',
        goal:'Alert the duty team to a possible leak.',policy:'Demo only',soa:'Demo only'},
    };
    await checkResult(result,next,controls.map(([id])=>id));
    state = next;
    log('Opened saved T1 comparison package',{variant});
    useImportedResult(result);
    goto(3);
  } catch(error) {
    fail(error.message);
  } finally {
    working = false;
  }
}

function archiveDecision() {
  if (state.decision) state.priorDecisions.push({decision:state.decision,ticket:state.ticket});
  state.decision = state.ticket = null;
}

function archiveAssessment() {
  if (state.assessment) state.priorAssessments.push(state.assessment);
  state.assessment = null;
  archiveDecision();
}

function makeDecision(fields) {
  archiveDecision();
  const accepted = fields.outcome === 'approve' && Boolean(state.assessment.recommendation) &&
    state.assessment.result?.decision.status !== 'needs_human_review';
  state.decision = {id:identifier('ODL'),assessmentId:state.assessment.id,at:now(),approver:fields.approver,
    outcome:accepted ? 'Accepted in demonstration' : 'Additional evidence or fresh assessment needed',
    acceptedLevel:accepted ? state.assessment.recommendation : null,
    reason:fields.reason,reviewDate:fields.reviewDate,reviewTrigger:fields.reviewTrigger,
    treatmentApproval:fields.treatmentApproval,residualRiskAcceptance:fields.residualRiskAcceptance};
  state.ticket = {id:identifier('NAL'),decisionId:state.decision.id,at:now(),
    recipient:fields.recipient,assignee:fields.assignee,due:fields.due,acceptance:fields.acceptance,
    task:accepted ? 'Apply the approved conditions for ' + state.charter.name + ': ' +
      levels[state.assessment.recommendation] + '. ' + fields.reason :
      'Collect or review evidence for ' + state.charter.name +
      (state.assessment.result?.follow_up_controls?.length ?
        ' (' + state.assessment.result.follow_up_controls.join(', ') + ').' : '.'),
    evidenceIds:state.evidence.map((f)=>f.id),closed:null};
  log('Decision recorded',state.decision);
  log('Work ticket created',state.ticket);
}

function download(name, payload) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function render() {
  document.getElementById('steps').innerHTML = stages.map((name,i)=>
    `<li><button type="button" ${i === step ? 'aria-current="step"' : ''} disabled><span class="step-number" aria-hidden="true">${i + 1}</span>${name}</button></li>`).join('');
  screen.innerHTML = '<form id="audit-form">'+[frontContext,frontCharter,frontEvidence,frontAssessment,frontDecision,frontDossier][step]()+'</form>';
  const form = screen.querySelector('form');
  const use = (id,event,fn)=>document.getElementById(id)?.addEventListener(event,fn);
  use('back','click',()=>{if(!working) goto(step-1);});
  use('sample','click',()=>{sample();render();});
  use('before-demo','click',()=>loadComparison('before'));
  use('after-demo','click',()=>loadComparison('after'));
  use('add-action','click',()=>{
    const name = data(form).newAction;
    if (!name) return fail('Enter an action name.');
    if (state.actions.some((a)=>a.name.toLowerCase() === name.toLowerCase())) return fail('This action already exists.');
    const id = identifier('RAD');
    state.actions.push({id,name});
    state.actionId = id;
    log('Action added',{id,name});
    render();
  });
  form.elements.actionId?.addEventListener('change',(e)=>{state.actionId=e.target.value;render();});
  use('add-file','click',async()=>{
    if (working) return;
    const f = data(form);
    const file = document.getElementById('file').files[0];
    if (!f['file-control'] || !f.source || !f.version || !f.locator || (!file && !f.excerpt))
      return fail('Select a control, enter the source, version, and location, and attach an original or an excerpt.');
    if (file && (!/\.(pdf|txt|md|csv|json|log|png|jpe?g)$/i.test(file.name) || file.size > 8*1024*1024))
      return fail('Select a supported file up to 8 MB.');
    working = true;
    form.querySelectorAll('button,input,select,textarea').forEach((e)=>{e.disabled=true;});
    try {
      snapshotRegister();
      await attachment(file,f.excerpt,{control:f['file-control'],source:f.source,version:f.version,locator:f.locator});
      if (!state.register[f['file-control']].status) state.register[f['file-control']].status='received';
      message.textContent='';
    } catch {
      fail('The evidence could not be loaded. Check the file and try again.');
    } finally {
      working = false;
      render();
    }
  });
  use('export-assessment','click',()=>download(state.id+'-assessment-package.json',assessmentPackage(state)));
  use('import-assessment','change',async(event)=>{
    const file = event.target.files[0];
    if (!file || working) return;
    working = true;
    try {
      const result = await checkResult(JSON.parse(await file.text()),state,controls.map(([id])=>id));
      useImportedResult(result);
      message.textContent='';
      render();
    } catch(error) {
      fail(error.message || 'The assessment result could not be imported.');
    } finally {
      working=false;
    }
  });
  use('simulate-delivery','click',()=>{
    state.ticket.testRecord = testAlertDelivery(state.ticket.id);
    log('Simulated alert-delivery test run',state.ticket.testRecord);
    render();
  });
  use('close-ticket','click',()=>{
    const {closer,closure} = data(form);
    if (!closer || !closure) return fail('Enter who verified completion and where the record is stored.');
    if(isAlertDemo() && state.decision.acceptedLevel==='act_alone' &&
        (state.ticket.testRecord?.result!=='PASS' || closure!==state.ticket.testRecord.id))
      return fail('Run the simulated alert test and link its passing test record before closing this ticket.');
    state.ticket.closed={by:closer,note:closure,at:now()};
    log('Ticket closure recorded',{id:state.ticket.id,...state.ticket.closed});
    message.textContent='';
    render();
  });
  use('export','click',()=>download(state.id+'-dossier.json',{
    schema:'xfair-audit-demo-v1',exportedAt:now(),demo:true,sourceBasis:sources, ...state,
  }));
  use('export-ticket','click',()=>download(state.ticket.id+'.json',{
    ...state.ticket,decision:state.decision,charter:state.charter,
  }));
  use('print','click',()=>{
    const collapsed = [...screen.querySelectorAll('details:not([open])')];
    collapsed.forEach((item)=>{item.open=true;});
    window.print();
    collapsed.forEach((item)=>{item.open=false;});
  });
  screen.querySelectorAll('[data-original]').forEach((element)=>element.addEventListener('click',()=>{
    const file=state.evidence.find(({id})=>id===element.dataset.original);
    const bytes=Uint8Array.from(atob(file.originalBase64),(char)=>char.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=file.name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }));
  form.onsubmit=async(event)=>{
    event.preventDefault();
    if (working) return;
    const fields=data(form);
    if(step===0){
      const missing = readinessAreas.find(([key]) =>
        fields['readiness-'+key] && !fields['readiness-ref-'+key]);
      if(missing) return fail('Enter a record reference or next step for '+missing[1]+'.');
      state.context=fields;
      log('Organizational context confirmed',fields);
    }
    if(step===1){
      if(!saveCharter(fields)) return fail('Add or select an action.');
      if(state.charter.code==='T1' && !state.evidence.length){
        working=true;
        form.querySelectorAll('button,input,select,textarea').forEach((e)=>{e.disabled=true;});
        try { await demoEvidence(); } catch { working=false; render(); return fail('The demo evidence pack could not be prepared.'); }
        working=false;
      }
    }
    if(step===2){
      snapshotRegister();
      for(const [id] of controls){
        const item=state.register[id];
        const hasFile=state.evidence.some((f)=>f.control===id || f.control==='all');
        if(!item.status) return fail(`Record the evidence status for ${id}.`);
        if(item.status==='received' && !hasFile) return fail(`Attach evidence for ${id} or record it as missing.`);
        if(item.status!=='received' && !item.note) return fail(`Enter a note for the open issue on ${id}.`);
      }
      log('Consultant confirmed the evidence register',{reviewer:state.context.reviewer,register:state.register,evidenceIds:state.evidence.map((f)=>f.id)});
      assess();
    }
    if(step===4) makeDecision(fields);
    if(step<5) goto(step+1);
  };
}

function fail(text) { message.textContent=text; }

render();
const requestedExample = new URLSearchParams(window.location.search).get('example');
if (['before','after'].includes(requestedExample)) loadComparison(requestedExample);
