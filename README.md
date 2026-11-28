# FormPath
Digital Form Logic and Eligibility Verification

FormPath helps organizations find the gap between a published application policy and its form implementation. It binds a policy, finite form schema and scenarios to an immutable Git commit, checks every declared answer assignment, and requests independent GenLayer consensus on whether the machine-readable policy faithfully represents the prose.

## Status
**Source implementation; not yet a verified live deployment.** The execution environment disconnected during development. Contract deployment, GenVM execution, browser QA, MetaMask signing and Studio-wallet transaction evidence are pending. No address, explorer link, website URL or successful live transaction is claimed.

Source checks passed in [GitHub Actions](https://github.com/ANZA24k/FormPath/actions/runs/46131262947): 28 Python tests, 5 JavaScript tests, syntax/compilation checks and the website build. These do not establish successful GenVM or wallet execution. See [the verification record](docs/EVIDENCE-RUN.md).

## What is implemented
- Standalone Python Intelligent Contract with immutable review commitments and owner-only locking.
- HTTPS raw GitHub evidence allowlist, full 40-character commit pinning, raw SHA-256 and byte-length verification.
- Exhaustive finite-domain checking (at most 256 assignments): eligibility parity, false admission/exclusion, missing required conditions, invisible required fields, cycles, unreachable branches and named scenarios.
- GenLayer leader/validator execution: each independently calls an LLM against the same immutable evidence. Stable mapping and coverage decisions must match.
- Grounded policy quotations, conservative INCONCLUSIVE outcomes and bounded successful review/retry/adjudication stages.
- One public challenge per reviewed case, superseding adjudication, and append-only SHA-256-linked receipts.
- Responsive dashboard with MetaMask EIP-1193 integration, read-only review loading, evidence inspection, exports and receipt-chain verification.
- Studio workflow that copies contract methods/arguments for execution by Studio's built-in wallet. Copying is never presented as sending a transaction.
- Explicit transaction states, execution-success verification, persistent transaction hashes and timeout resumption.
- Fictional, reproducible evidence fixtures and adversarial deterministic tests.

## Run
Requires Node.js 22+ and Python 3.12+.

```sh
npm install
npm run check
npm test
python -m unittest discover -s tests -p 'test_*.py' -v
npm run build
npm run dev
```

After a verified Studionet deployment, set VITE_CONTRACT_ADDRESS in a local .env file (see .env.example), or enter its address in Network settings for a browser session. This address is public. Never provide a private key or seed phrase to the application.

The default build has no address, fabricated case history or artificial results. Local package inspection is clearly separate from on-chain verification.

## Review workflow
1. Prepare a package using [EVIDENCE.md](docs/EVIDENCE.md), publish it in an organization-controlled public repository, and obtain its full commit URL.
2. Connect MetaMask to Studionet (61999), or select the Studio workflow.
3. Inspect the package and create a unique review with title, raw URL, SHA-256 and byte count.
4. Lock it with the creating wallet.
5. Submit evidence. Validators independently retrieve the pinned bytes; the contract checks the hash, strict package schema and exhaustive model.
6. Request semantic review. Inspect the mapping, coverage, quoted policy and deterministic findings together.
7. Optionally submit one quote-grounded challenge and request adjudication.
8. Load the receipt chain or export the review.

Every UI contract call maps to a documented public method in [API.md](docs/API.md). For the Studio path, execute the copied method in the deployed contract's Studio interface and refresh the review in FormPath afterward.

## Outcomes
| Verdict | Meaning |
|---|---|
| COMPLIANT | The complete scoped policy is faithfully translated, and all exhaustive model checks pass. |
| INCONSISTENT | A clear policy-model mistranslation, or deterministic mismatch against a faithful complete policy model. |
| INCONCLUSIVE | Ambiguous or incomplete policy mapping, or an active dispute. |

A network/provider failure is not an INCONCLUSIVE receipt. It can fail consensus without changing application state. Never infer success from an accepted/finalized status alone; the client also checks execution success.

## Limits and continued use
FormPath verifies a submitted finite model, not arbitrary live JavaScript or an individual person's eligibility. Organizations can export schemas per release, compare evidence hashes and attach receipts to their release-review process. Real use requires an audited adapter establishing that the submitted model matches the deployed form, source authority verification and human policy review.

A commit authenticates content identity, not policy authority or factual truth. The included workshop organization is fictional. Date-sensitive or external requirements must be provided from an authoritative versioned source with enough evidence to establish them; the current contract cannot verify requirements depending on unmodeled live facts.

See [architecture](docs/ARCHITECTURE.md), [security](SECURITY.md), [deployment](docs/DEPLOYMENT.md), and [submission notes](docs/SUBMISSION.md).

## License
MIT. See [LICENSE](LICENSE).
