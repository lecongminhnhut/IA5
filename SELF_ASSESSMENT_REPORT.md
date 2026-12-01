# Self-assessment — IA#5

Submitted by: 24120211 — Lê Công Minh Nhựt

Total I claim: 100 / 100

| Criterion | Max | I claim | Evidence |
|---|---:|---:|---|
| The spec — docs/api/ | 25 | 25 | My `docs/api/README.md` lists the endpoints, error format, and D1–D5. `docs/api/reviews.md` covers R1–R12 and has request and answer tables for each endpoint. |
| The examples run — contract-check | 15 | 15 | The “Second page” example returned review `r1`, and “Rating after deletion” returned a count of 2 and an average of 4.5. Both passed in strict mode. |
| The given checks — checks/ | 25 | 25 | All checks in `checks/reviews.test.js` passed, including C12 (one message per invalid field) and C21 (no reuse of deleted review IDs). |
| Spec first, code second — the commit history | 15 | 15 | After starter commit `45f04a6`, I committed the spec in `b36be29` and `d63638d`, then the prompt in `3b3bb80`. The API code came in `1b58375`. |
| PROMPT.md | 10 | 10 | In “Request 1” I told Codex to follow `docs/api/`, preserve the protected files, and run the tests and both contract checks. |
| AI-LOG.md | 10 | 10 | My “API implementation” entry records what Codex wrote in `src/app.js`, how I checked it, and that I accepted the changes as delivered. I also used Codex to draft this report. |

## What I did not manage

My recorded checks leave the `500 INTERNAL` response untested. The handler is in `src/app.js`, and the response is listed in the answer tables in `docs/api/reviews.md`.

## What I would do differently

I would add HTTP examples for an empty `page` and a repeated `limit` while writing the spec. That would make both pagination rules part of every contract-check run.

## Actual verification results

- `npm test` passed 24/24 checks with 0 failures.
- `node tools/contract-check.mjs` passed 27/27 examples with 0 FAIL lines.
- `node tools/contract-check.mjs --strict-values` passed 27/27 examples with 0 FAIL lines.
- Both contract runs started with the original seed reviews. All five documented endpoints have passing HTTP examples.
- The implementation changed only `src/app.js`, with 131 insertions and 3 deletions.
- `checks/`, `tools/`, `src/data.js`, `package.json`, and `package-lock.json` match starter commit `45f04a6`. The spec files were added after the starter and match their versions in `3b3bb80`, the commit before implementation.
