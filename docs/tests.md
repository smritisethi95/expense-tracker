# PaisaLens test plan

Use Jest for unit tests and run the manual checklist on both targets before
each release. Automated E2E tests are out of scope.

## Unit tests

Place each `*.test.ts` beside its source file, for example `money.test.ts`
beside `money.ts`. Aim for at least 80% coverage across `src/domain`.

| Area | Cases to cover |
| --- | --- |
| Money | Convert ₹125.50 to 12550 paise, format it back and sum integer paise exactly. |
| Parser | Cover all five payment types, both directions, missing optional fields and exact evidence spans. Skip OTPs and promotions. |
| Categoriser | Check merchant and UPI ID matches, user rule precedence, the winning rule and the Other fallback. |
| Insights | Sum debits by category, rank merchants and compare months across midnight IST. |
| Budgets | Replace a monthly limit and check used percentage and remaining paise. Exclude other months and categories. |
| Dedupe | Replay fixture and message IDs, match reference-only records, retain distinct known IDs and report missing keys. |
| Store | Reload saved edits and tags, apply merchant rules to old and new records, isolate datasets and preserve the checkpoint after a failed sync. |

## Commands

Run from the project root.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Jest unit tests. |
| `npm run typecheck` | Check TypeScript types. |
| `npm run lint` | Check lint rules. |

## Manual release checklist

Mark each applicable cell after verifying the result in the web build or installed APK.

| Action and expected result | Web | Android APK |
| --- | --- | --- |
| Start fresh and import the demo without signing in. See an insight in under 60 seconds. | ☐ | ☐ |
| Open “Why this?” and verify the source text for each field and the matching category rule. | ☐ | ☐ |
| Change a category, add two tags and apply the merchant rule. Reopen and verify the edits and the category on older and newly imported matches. | ☐ | ☐ |
| Check category totals, merchant ranking and the previous-month difference against demo debits. | ☐ | ☐ |
| Set a ₹1,000 monthly budget for ₹400 of category spending. Verify 40% used and ₹600 remaining. | ☐ | ☐ |
| Check screen reader labels, scaled text and readable budget status without colour. | ☐ | ☐ |
| Navigate by keyboard and verify only demo import is available. | ☐ | N/A |
| Grant Gmail read-only access. Sync alerts aged 1, 89 and 91 days twice. Only the two newest appear, each once. | N/A | ☐ |
| Simulate a Gmail authorization error. Verify “Reconnect Gmail” appears and existing records persist. | N/A | ☐ |
| In airplane mode, review and edit synced records, view insights and update a budget. | N/A | ☐ |
| Parse 500 local emails in under 5 seconds on a mid-range phone, excluding network time. | N/A | ☐ |
