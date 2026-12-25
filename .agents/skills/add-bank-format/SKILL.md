---
name: add-bank-format
description: "Use when adding a new fictional bank email format to the parser. Skip for categoriser, UI or storage work."
---

# Add a bank email format

1. Gather the bank name, a sender address on `example.com`, and a short description of the alert style.
2. Create `src/domain/parser/formats/<bank>.ts` and export `parse<Bank>(raw): ParsedTxn | null`.
   Follow `sahyadri.ts`: check the sender before parsing, convert amounts to integer paise with `toPaise`,
   validate and return IST ISO time with `+05:30`, capture a `FieldSpan` for every non-empty field,
   and set `formatId` to `"<bank>"`.
3. Add the parser to the `formats` array in `src/domain/parser/index.ts`. Do not change other formats.
4. Add at least 8 synthetic cases under `fixtures/emails/<bank>/*.json`. Cover UPI, NEFT, IMPS,
   CARD, debit and credit, one non-transaction email with expected `null`, masked accounts such as
   `XX1234`, `example.com` addresses, and fake names.
5. If `parser.test.ts` currently loads only one fixture folder, update it to load every folder under
   `fixtures/emails`.
6. Never read `evals/holdout/`. Never edit existing fixtures.
7. Run `npm test` and `npm run typecheck`. Stop when both pass.
8. Follow the `AGENTS.md` finish protocol.
