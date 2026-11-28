# Project submission notes
**Not ready for a complete-project submission until live verification is recorded.**

Name: FormPath

Description:
FormPath verifies whether a submitted online-form model follows its published eligibility policy. Organizations pin policy text, schema and scenarios to a Git commit. A GenLayer Intelligent Contract exhaustively checks branches, eligibility exclusions, required fields and unreachable paths. Independent AI validators compare the structured policy with the prose, with exact source quotations and conservative outcomes. The dashboard supports wallet transactions, disputes, receipt-chain verification and reproducible exports.

Problem:
An application can silently exclude valid users through an incorrect branch or a mistranslated policy. FormPath separates provable finite-model discrepancies from ambiguous policy interpretation and preserves an auditable review trail.

How to use:
Publish a versioned evidence package, create and lock a review, retrieve and check evidence, request GenLayer consensus, inspect the verdict and optionally challenge/adjudicate it. MetaMask signs through the dashboard; Studio's built-in wallet can execute copied methods with state read back into the dashboard.

Evidence:
- Source: https://github.com/ANZA24k/FormPath
- Architecture and tests: repository docs and GitHub Actions
- Live website: pending
- Contract/explorer: pending
- Real full-lifecycle transaction evidence: pending

Limits:
Checks cover a bounded submitted form model. They do not certify arbitrary production JavaScript, policy-author identity, external facts or an individual's eligibility. The sample policies are fictional.
