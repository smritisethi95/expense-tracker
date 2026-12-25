# Evidence
One row per Codex task; only what actually happened

| Date | Stage | Prompt | Model | Effort | Reason | Codex feature | Outcome | Commit |
|---|---|---|---|---|---|---|---|---|
| 2026-12-24 | Setup | P01 | GPT-6 Luna | Medium | files fully specified; transcription-level | AGENTS.md | Created the four requested files; checks: none. | bb60982 |
| 2026-12-24 | Problem statement | P02 | GPT-6.2 Sol | Light | problem statement | none (ran before AGENTS.md) | row added retroactively in P03b; session ran before AGENTS.md finish protocol | e386a33 |
| 2026-12-24 | Requirements | P03 | GPT-6.2 Sol | Light | requirements | none (ran before AGENTS.md) | row added retroactively in P03b; session ran before AGENTS.md finish protocol; P03 reviewed, needs edits | f5f7e71 |
| 2026-12-24 | Requirements | P03b | GPT-6 Luna | Light | small edits to existing files | AGENTS.md | Updated FR5 and FR8 requirements, backfilled P01–P03 evidence, and advanced progress; checks: none. | 82c05fa |
| 2026-12-24 | Architecture | P04 | GPT-6.2 Sol | Medium | high-impact design needing current docs | web search | Created docs/architecture.md with official documentation evidence; checks: none. | b4eb6c1 |
| 2026-12-24 | Decisions | P05 | GPT-6 Luna | High | structured extraction from architecture.md | AGENTS.md | Added ADRs, pointed Gmail sync to ADR-011, and updated task tracking; checks: none. | 7463cf5 |
| 2026-12-24 | Test plan | P06 | GPT-6.2 Sol | Light | needs judgment on thresholds | AGENTS.md | Created docs/tests.md and docs/evals.md, corrected P04 quota usage, recorded the P05 commit and updated progress through P06; checks: none. | 846aabf |
| 2026-12-24 | Setup | P07 | GPT-6.2 Sol | Light | routine scaffold | AGENTS.md update | Scaffolded PaisaLens with four Expo Router tabs, added project folders and commands, and revised the Gmail test. npm test passed (1 test), typecheck and lint passed with Expo telemetry disabled for lint. | abab9bd |
| 2026-12-24 | Setup | P07 | GPT-6.2 Sol | Light | routine scaffold | AGENTS.md update | Verified the P07 scaffold, enabled static web export, updated AGENTS.md and recorded the prior commit. npm test (1 test), typecheck and lint passed with telemetry disabled for lint. | abab9bd |
| 2026-12-24 | Implementation | P08 | GPT-6.2 Sol | Medium | core regex + money/date logic | AGENTS.md + tests | Added domain types, integer paise conversion, Sahyadri parsing with IST timestamps and source spans, and eight synthetic fixtures. All 26 tests and typecheck passed. Prev: P08 | e45ff0e |
| 2026-12-25 | Implementation | P09 | GPT-6 Luna | High | write a fully specified workflow file | Skills | Added the bank-format workflow; confirmed static web export and requested AGENTS wording already present; npm test (26 tests) and typecheck passed. Prev: P09 | 89c77b6 |
| 2026-12-25 | Implementation | P10 | GPT-6 Luna | High | repeatable extraction task guided by a skill | Skills ($add-bank-format) | Added the Ganga Bank parser, registered it, and added eight synthetic fixtures; parser tests load all email fixture folders. npm test (34 tests) and typecheck passed. Prev: P10 | f30dba0 |
| 2026-12-25 | Implementation | P11 | GPT-6 Luna | High | repeatable extraction task guided by a skill | Skills ($add-bank-format) | Added the Konark Bank parser, registered it, and added nine synthetic fixtures including OTP and statement-ready null cases. npm test (43 tests) and typecheck passed. Prev: .. | aa9747e |
| 2026-12-25 | Implementation | P12 | GPT-6.2 Sol | Medium | rule precedence and explanation logic | AGENTS.md + tests | Added 12 categories, 26 built-in rules, match explanations, merchant corrections and 20 fixture expectations. npm test passed (49 tests) and npm run typecheck passed. | pending |
