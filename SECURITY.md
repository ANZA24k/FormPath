# Security
This implementation has not had a production security audit or a verified GenVM deployment.

## Trust boundaries
- Reviewers must establish the authority of the policy source. SHA-256 and a commit do not establish it.
- A form-model export must be checked against actual deployed form behavior. The contract cannot inspect arbitrary production JavaScript.
- Only public synthetic/model data belongs on this public-chain workflow.
- Policy text, publisher, scenario names and challenge strings are untrusted data. They are delimited in JSON and explicitly denied instruction authority in the LLM prompt.
- Prompt injection mitigation is not a proof against all model attacks. Independent consensus and deterministic guards limit what can be accepted, but correlated validator errors remain possible.

## Controls
Immutable source commitment; creator-only locking; duplicate case protection; strict bounded JSON schema; string-only enum arithmetic; finite state-space cap; full commit URL allowlist; HTTP/size/hash verification; exact quotation grounding; independent validator derivation; exact decision matching; no AI ability to erase deterministic findings; bounded application reviews; one challenge; hash-linked receipts.

The source allowlist excludes arbitrary internal URLs and mutable branch links. HTTP redirection behavior is controlled by GenVM's web provider, not by a custom network stack here. The commitment still rejects differing content bytes, and a full-pinned raw GitHub path is the only permitted requested origin.

## Known limitations
Public challenges can delay a reviewed verdict pending permissionless adjudication. Failed consensus attempts do not consume the contract's successful-attempt counter. There is no escrow, challenge deposit, owner identity certification, trusted publisher registry, native production adapter, applicant scoring or automatic policy updates.

Model outputs can be wrong even after consensus. INCONCLUSIVE is the safe result for ambiguity and incomplete coverage, but correctness depends on validators following the instructions. Do not use FormPath to automatically deny services to people.

## Reporting
Open a repository issue describing a non-sensitive reproduction. Do not include credentials, private applicant information or live exploit payloads containing confidential data.
