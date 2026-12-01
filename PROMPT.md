# Implementation prompts

## Request 1 - Implement the reviews API

Read `docs/api/README.md` and `docs/api/reviews.md`, then implement the reviews API based on these documents. Follow the specification in `docs/api/` if anything conflicts with it.

Implement all five endpoints, covering R1–R12 and the decisions D1–D5.

### Constraints

- Use Express 5 and Node.js built-in modules.
- Keep reviews in memory and initialize them from the original seed data.
- Preserve support for the `PORT` environment variable.
- Leave `checks/`, `tools/`, `src/data.js`, `docs/api/`, `package.json`, and `package-lock.json` unchanged.
- Do not add dependencies or endpoints outside the specification.
- Do not modify, skip, or bypass any existing tests.

If any part of the specification is unclear or contradictory, stop and ask me before proceeding.

### Acceptance criteria

- `npm test` passes all 24 checks.
- `node tools/contract-check.mjs` reports zero FAIL lines.
- Every documented endpoint has a passing HTTP example.
- `node tools/contract-check.mjs --strict-values` reports no unexpected value differences.
- All protected files remain unchanged.

Restart the server before each contract-check run to ensure the examples start with the original seed data.

After implementation, summarize the files you changed, the completed functionality, and the actual test results. Report any remaining issues.

Leave all changes unstaged. I will review and commit them myself.
