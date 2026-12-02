# Progress handoff

The MIT final build runs from the company and action charter through a Python assessment to a simulated work ticket and Audit Evidence Pack. Start with the [final submission](SUBMISSION.md), [README](README.md), or [final video](https://youtu.be/RROI8ncMYx8). The GitHub source includes the portal, templates, sample inputs, saved results, and offline checks.

## Reproduce the demonstration

1. Open the [public walkthrough](https://xfair-radionica.ivabiscanic.chatgpt.site/walkthrough) without signing in, or serve `web/` locally as described in the README.
2. Compare T1 before and after adding the IT access register. The saved Python runs changed from `recommend` to `act_alone` on the same charter and rules.
3. Accept the simulated recommendation, create the Utility IT ticket, run the simulated alert test, and close it against the passing record. Inspect the [exported sample dossier](reports/final/T1-demo-dossier.json).
4. For a fresh assessment, export the case on the portal's assessment screen. Run `components.assess_package` and import the matching result. The saved demonstration is available without credentials.

## Evaluation and human review

The [final stability study](reports/final/stability-seven-cases.md) covers seven cases over three runs. All 21 decisions matched expected level and status in this batch. The original [six-case stability report](reports/stability.md) and [Promptfoo v2 reports](reports/promptfoo/) are historical results. The [independent review packet](docs/independent-review.md) is ready. Iva Biscanic confirmed T2 C-LG-1 as `met` in the [author review](docs/author-review.md). A second human reviewer still needs to return their findings.
