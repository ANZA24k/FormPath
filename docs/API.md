# Public contract methods
All IDs begin with an ASCII letter and contain letters, digits, underscores or hyphens, at most 40 characters. They are caller-chosen and cannot overwrite an existing case.

| Method | Arguments | Permission / transition |
|---|---|---|
| create_review | case_id, title, source_url, sha256, byte_length | Anyone; creates DRAFT, immutable commitment |
| lock_review | case_id | Owner only; DRAFT → LOCKED |
| submit_evidence | case_id | Anyone; LOCKED → SUBMITTED after hash/schema/model checks |
| review | case_id | Anyone; SUBMITTED → REVIEWED after independent consensus |
| retry_inconclusive | case_id | Owner only; REVIEWED + INCONCLUSIVE + attempts < 2 → SUBMITTED |
| challenge | case_id, reason, policy_quote | Anyone; REVIEWED → DISPUTED, at most one challenge |
| adjudicate | case_id | Anyone; DISPUTED → ADJUDICATED |
| get_review | case_id | View; JSON string containing evidence, result and receipt head |
| get_receipt | case_id, seq | View; zero-based receipt JSON |
| get_count | none | View; number of cases created |

Reason: 20–1,200 characters. Challenge quotation: 5–800 characters and an exact substring of the pinned policy. This prevents fabricated quotations, but does not by itself establish that a challenge is correct.

The creator alone can lock and open the one optional inconclusive retry. Public retrieval, review and adjudication preserve liveness. A malicious public challenge can temporarily mark a review disputed; anyone can adjudicate it. No fees, deposits or anti-spam staking are implemented in this contract; network transaction costs apply.

Every successful create/lock/submit/review/retry/challenge/adjudicate appends a receipt. At most two normal successful semantic reviews and one successful adjudication occur. Failed network consensus transactions are not application-state writes and do not increment this attempt count. There is no contract-admin override, editable evidence, on-chain registry pagination or automatic new-deployment migration.

Dashboard connection modes:
- MetaMask: provider-backed GenLayer JS writes and account-free reads.
- Studio: copy contract/method/args and execute manually in Studio; then read actual state from the dashboard. It never imports Studio's key or impersonates its address.
