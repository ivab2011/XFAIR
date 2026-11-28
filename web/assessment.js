'use strict';

function assessmentPackage(state) {
  return {
    schema: 'xfair-assessment-package-v1',
    id: state.id,
    charter: state.charter,
    register: state.register,
    evidence: state.evidence,
  };
}

async function contentHash(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function checkResult(result, state, controlIds) {
  const packageHash = await contentHash(JSON.stringify(assessmentPackage(state), null, 2));
  if (result.schema !== 'xfair-assessment-result-v1' || result.package_id !== state.id ||
      result.package_sha256 !== packageHash || result.charter_id !== state.charter.id ||
      result.charter_version !== state.charter.version ||
      JSON.stringify(result.evidence_ids) !== JSON.stringify(state.evidence.map((item) => item.id))) {
    throw new Error('This result belongs to a different charter or evidence package. Reassess the current export.');
  }
  const decision = result.decision;
  const order = ['recommend', 'act_with_approval', 'act_alone'];
  const granted = order.indexOf(decision?.granted_level);
  if (decision?.action_id !== state.charter.id || decision.wanted_autonomy !== state.charter.wanted ||
      granted < 0 || granted > order.indexOf(state.charter.wanted) ||
      !['decided', 'needs_human_review'].includes(decision.status) ||
      (decision.status === 'needs_human_review' && decision.granted_level !== 'recommend') ||
      !Array.isArray(decision.levels) || typeof result.model?.model !== 'string' ||
      !result.crosswalk || typeof result.crosswalk !== 'object') {
    throw new Error('The result contains an invalid decision.');
  }
  const findings = result.verified?.findings;
  if (!Array.isArray(findings) || findings.length !== controlIds.length ||
      !controlIds.every((id) => findings.filter((row) => row.control_id === id).length === 1)) {
    throw new Error('The result does not include one finding for each control.');
  }
  for (const row of findings) {
    if (!['met', 'missing', 'conflicting'].includes(row.finding) || !Array.isArray(row.quote_evidence)) {
      throw new Error('The result contains an invalid finding.');
    }
    for (const quote of row.quote_evidence) {
      const text = typeof quote.text === 'string' && quote.text.trim().replace(/\s+/gu, ' ');
      if (!text || !Array.isArray(quote.evidence) || !quote.evidence.length ||
          !quote.evidence.every((id) => state.evidence.some((item) => item.id === id &&
            (item.control === 'all' || item.control === row.control_id) &&
            item.excerpt.trim().replace(/\s+/gu, ' ').includes(text)))) {
        throw new Error('A quote could not be verified against its linked evidence.');
      }
    }
  }
  return result;
}
