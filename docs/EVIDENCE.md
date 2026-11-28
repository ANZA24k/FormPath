# Evidence format
A package is UTF-8 JSON, at most 24,576 raw bytes. Duplicate JSON keys are rejected by the contract. Only the exact top-level keys in fixtures/compliant.json are accepted.

| Key | Meaning |
|---|---|
| version | Must be formpath/1 |
| title / publisher | Bounded labels; publisher is self-reported, not an authentication mechanism |
| policy.text | Full policy version, 20–8,000 characters |
| policy.scope | Explicit domain, boundary and coverage scope |
| policy.eligibility | 1–8 rule objects with unique id, exact policy quote and when expression; rules are ANDed |
| policy.required | 0–8 rule objects with id, quote, field and when; conditions for each field are ORed |
| fields | 1–8 fields with id, values, visible and required |
| start | Entry branch node ID |
| nodes | 1–16 branch nodes: id, condition, yes, no |
| scenarios | 1–24 complete answer assignments with name and expected ACCEPT/REJECT |

## Conditions
Expressions are disjunctive normal form. The outer list is OR; every inner list is AND. An atom is exactly {"field":"adult","equals":"yes"}.

```json
[[{"field":"adult","equals":"yes"}]]
```

[] is always false. [[]] is always true. No eval, regex, arbitrary code or numeric coercion occurs.

Every field domain consists of 2–8 unique strings, including __MISSING__ for no answer. The Cartesian product must contain no more than 256 assignments. All scenario answers and expression values must exist in these domains.

Map numbers and dates into complete equivalence classes around all policy boundaries before submission. A coarse or incomplete mapping must not receive COMPLIANT. The semantic validator assesses this mapping; a fixed finite model cannot independently prove that every real-world applicant falls into one of its categories.

## Branch and required-field semantics
The graph routes each complete assignment to ACCEPT or REJECT. ACCEPT means the eligibility branch allows the path; required-field completion is checked separately. An eligible registration missing its contact value may still have an ACCEPT route while the contact control is correctly marked required. This models the distinction between eligibility routing and submission validation.

For every eligible ACCEPT path, form-required conditions must equal the policy's required conditions; all required fields must be visible. Branch cycles and nodes unreachable under every declared assignment produce findings. Dangling nodes, malformed expressions and unknown schema keys reject the package before semantic review.

## Byte identity
Use https://raw.githubusercontent.com/OWNER/REPOSITORY/FULL_40_CHARACTER_COMMIT/path/package.json. No query strings, branch references, localhost, non-GitHub hosts or parent-path traversal.

The commitment uses SHA-256 of the original file bytes, including whitespace and final newline, with the exact byte length. Do not hash reserialized JSON. The dashboard computes this from a bounded streaming fetch. The contract verifies the HTTP status, byte length and digest after retrieval. The runtime performs the request; the contract's 24 KiB limit applies to accepted/stored content, not necessarily to the network's download buffering.

## Authority
Publish real policies through an organization-controlled source and record how its version is authoritative. Self-asserted publisher labels are insufficient. This release pins a single package; it does not verify independent signatures or follow mutable official pages. No private applicant information should be included.

Fixtures are fictional. compliant has 6 states and no deterministic findings; inconsistent introduces a contact branch that rejects a valid adult with contact; hidden-required hides a control that the policy requires.
