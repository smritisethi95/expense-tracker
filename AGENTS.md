## Project
PaisaLens: privacy-first expense tracker for India. Parses bank transaction emails on-device (Gmail read-only or bundled demo emails), categorises them with explainable rules, shows insights and budgets. Expo React Native + TypeScript (scaffolded in P07).
## Working rules
- Never pass a component directly as a render prop (renderItem etc.); wrap it as JSX, because the React Compiler adds hooks to components.
- Do only the task in the current prompt. Read only the files it names, plus AGENTS.md and PROGRESS.md.
- Never scan the whole repo. Never open node_modules, lockfiles, ios/, android/, dist/, coverage/.
- No unrequested refactors, renames or new dependencies. If a dependency is essential, justify it in one line.
- Keep docs short (one page unless told). Keep replies to 10 lines or fewer.
- Run commands with quiet flags; report only failures.
- Never git commit, push, amend, rebase or squash. The human commits.
## Data and privacy
- Never write secrets, OAuth tokens, signing keys, or real financial or personal data. Fixtures are synthetic: fictional banks, fake names, masked accounts (XX1234), example.com addresses.
- Email content and transactions stay on the device. No backend, no analytics. Network calls only to Google OAuth and the Gmail API.
- Gmail scope is gmail.readonly only.
- Money is stored as integer paise, never floats.
## Eval integrity
- Never read evals/holdout/ unless the TASK header says Stage: Eval.
## Finish protocol (every task)
1. Run the checks the prompt lists.
2. Append one row to EVIDENCE.md from the TASK header. Outcome = what actually happened (checks and results). Commit = "pending".
3. In the previous row, replace "pending" with the output of `git log -1 --format=%h` and append the header's Prev note to its Outcome.
4. Update PROGRESS.md: last done, next prompt, open issues, and add the header's Quota to the quota log.
5. Reply with: files changed, check results, how the human verifies, suggested commit message.
## Code Review Rules
- Flag code that sends email content or transactions off the device.
- Flag logging of tokens, email bodies or account numbers.
- Flag Gmail scopes other than gmail.readonly.
- Flag parser or categoriser changes without a new fixture and test.
- Flag money handled as floating point.

## Commands
- `npm test`
- `npm run typecheck`
- `npm run lint`
- `npm run eval`
- `npx expo start`
