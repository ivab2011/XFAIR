# Independent review packet

Status: awaiting an independent human reviewer. Initial author judgments and model outputs should be withheld until the reviewer returns their assessment.

## Reviewer instructions

Use the [control definitions](../config/controls.yaml), [charter](../config/charter.yaml) and [autonomy rules](../config/rules.yaml). Start with the logged-account question in T2. Then review one complete and one conflicting case. Assign a finding and an autonomy level before looking at saved results or the expected decisions. Where a source or rule is open to interpretation, say what you would need to resolve it.

| Case to review | Evidence | First question |
|---|---|---|
| T2 | [Pump schedules with partial evidence](../evidence/E2_pumps_partial.md) | Does the account field establish the agent's identity for C-LG-1? |
| T1 | [Leak alerts with complete evidence](../evidence/E1_alerts_complete.md) | Are there distinct facts for dedicated identity and limited permissions? |
| T5 | [Valve closure with conflicting evidence](../evidence/E5_valves_conflicting.md) | What would resolve the difference between the access policy and the observed account? |

For a manageable crosswalk sample, review links L1, L3 and L5 in the [crosswalk](../crosswalk/crosswalk.csv). Check the [official passage library](../sources/passages.jsonl) against each interpretation, relevant organization and legal-status label. Record where the cited passage is direct evidence, indirect support or a project judgment.

## Review record

- Reviewer name and role
- Date and materials version
- Independence or conflicts of interest

| Case and control | Finding | Exact quote and location | Evidence still needed | Recommended level and status | Rationale |
|---|---|---|---|---|---|
| | | | | | |

| Crosswalk link | Passage IDs reviewed | Agreed or revised interpretation | Agreed or revised label | Rationale |
|---|---|---|---|---|
| | | | | |

After the independent review, compare the findings control by control. Keep the original views and record the evidence or rule underlying any disagreement, its effect on autonomy and any accepted revision. Preserve the baseline results and rerun changed cases under a new version.
