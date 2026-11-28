# Architecture
The GenLayer contract is the source of truth. Browser state stores only a local list of review IDs and pending transaction references.

## Deterministic work
Strict schema validation rejects unsupported expressions instead of guessing. The engine enumerates all assignments in declared string domains, traverses the graph with cycle detection and compares eligibility with all policy eligibility rules. It also checks required fields, visibility, unreachable nodes and named scenarios. Finding count is complete; only the first 32 counterexamples are stored.

## Non-deterministic work
submit_evidence uses strict equality consensus over the exact retrieved text after each node independently verifies the committed raw SHA-256 and byte count.

review and adjudicate copy immutable evidence out of storage before entering nondeterministic execution. The leader returns a bounded parsed JSON decision. Each validator independently reruns the source-based LLM task and compares mapping and coverage exactly. A validator does not merely check JSON formatting. Both outputs must have exact quotations contained in the policy.

Reason wording and quote selection can differ, while decision-bearing mapping/coverage fields must agree. The leader's explanation is stored as explanatory text; it is not independently reproduced verbatim. Invalid JSON, hallucinated quotes or disagreement fail consensus rather than fabricate success.

Mapping=MISMATCH directly records a policy-model inconsistency. Otherwise, incomplete/unclear mapping produces INCONCLUSIVE. Deterministic findings imply INCONSISTENT only when the semantic mapping is MATCH and coverage COMPLETE. A result is COMPLIANT only if those gates pass and no deterministic findings exist.

## Evidence history
Each receipt includes case ID, sequence, preceding receipt hash, event, actor, phase, verdict, evidence digest and a canonical state hash. Its own digest hashes all those fields. The new case head links to that receipt. Receipt JSON is canonicalized with sorted keys, compact separators and ASCII escaping.

The dashboard verifies receipt digests and the final chain head on load. Full review export contains current evidence/results; view methods retrieve historical receipt summaries. Previous full semantic explanations are not separately archived as snapshots: receipts preserve their state hashes and verdicts. Chain transaction history provides execution provenance.

## Transaction UI
The SDK estimates the concrete development call, requests the wallet signature, persists the returned transaction hash, waits for a materialized decision, checks execution success, waits for finalization and checks success again. A timeout leaves the pending hash recoverable. Finalization does not by itself prove a successful return.

No live address is preconfigured. This prevents accidentally claiming that unrelated deployed code implements FormPath. Deployment and wallet validation remain separate required release checks.
