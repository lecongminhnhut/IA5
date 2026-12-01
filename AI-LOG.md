## API implementation

- Date: 2026-12-01
- Tool: OpenAI Codex CLI
- Request: Implement the reviews API according to the specification in `docs/api/`, as recorded in `PROMPT.md`.

### Result

Codex implemented the API in `src/app.js`, covering all five endpoints, requirements R1–R12, and decisions D1–D5. The implementation added 131 lines and removed 3 lines.

### Verification

| Command                                                                             | Result                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------- |
| `git status --short`                                                                | Only `src/app.js` was modified              |
| `git diff --stat`                                                                   | 1 file changed, 131 insertions, 3 deletions |
| `npm test`                                                                          | 24/24 checks passed                         |
| `node tools/contract-check.mjs`                                                     | 27/27 examples passed, 0 FAIL lines         |
| `node tools/contract-check.mjs --strict-values`                                     | 27/27 examples passed, 0 FAIL lines         |
| Endpoint coverage                                                                   | 5/5 endpoints have passing examples         |
| `git diff HEAD -- checks tools src/data.js docs/api package.json package-lock.json` | No differences                              |

### Changed

No manual corrections were needed after implementation. All 24 checks and 27 contract examples passed, including the strict-values check.

### Rejected

No changes were rejected. The Git status and protected-file diff confirmed that Codex modified only `src/app.js` and left the specification, checks, tools, seed data, and package files unchanged.
