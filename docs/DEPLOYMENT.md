# Deployment and release checklist
**Current status: not deployed or live-verified.** Do not invent a contract address or reuse an unrelated project's address.

## Contract
1. Open https://studio.genlayer.com/contracts (Studionet, chain ID 61999).
2. Import contracts/form_path.py and use Studio's built-in wallet. Constructor has no parameters.
3. Compile/schema-check and deploy. Confirm successful execution and finalization.
4. Save the real address, exact source commit, deployment transaction hash and genuine explorer URL in a release record.
5. Publish a fixture at its actual source commit URL. Compute raw SHA-256/byte count.
6. Execute create_review, lock_review, submit_evidence and review; record every real transaction hash and state.
7. Execute a grounded challenge and adjudicate. Confirm the receipt chain and conservative failure behavior.
8. Test a second case with the inconsistent fixture. Do not claim an expected fixture outcome as a live consensus result.

No signing keys should be stored in frontend code, CI or source. Studio signing must happen through its normal built-in-wallet interface. The dashboard cannot access that wallet directly.

## Website
Netlify configuration is included. Connect the repository, use the included build command and dist publication directory. Set VITE_CONTRACT_ADDRESS to the verified address before building. A .netlify directory is ignored so local linking state is not committed.

Alternatively, build locally using npm install and npm run build, then deploy the dist output through a supported hosting flow. Before the first public release, generate and commit a reviewed package-lock.json using the validated toolchain, then switch CI/build installation to npm ci.

## Required verification before a complete release
- Passing Python deterministic/adversarial harness and JS evidence tests.
- Passing JS syntax checks and Vite build.
- GenVM runtime schema/lint/compile verification.
- Real contract deploy and full lifecycle, including independent LLM consensus.
- MetaMask connection, rejection, chain switch and account-change handling in a browser.
- Studio built-in wallet execution and dashboard readback.
- Mobile/desktop UI inspection, form submission and transaction timeout resumption.
- Actual public website and explorer links added to docs/EVIDENCE-RUN.md.

The in-memory Python test double verifies business logic and independent re-execution behavior. It is not a GenVM, SDK sandbox or network-consensus test.

## Official references consulted
- https://docs.genlayer.com/developers/intelligent-contracts/first-contract
- https://docs.genlayer.com/developers/intelligent-contracts/equivalence-principle
- https://docs.genlayer.com/developers/intelligent-contracts/features/web-access
- https://docs.genlayer.com/developers/decentralized-applications/writing-data
- https://docs.genlayer.com/api-references/genlayer-js
