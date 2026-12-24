# PaisaLens parser evaluations

## Datasets

- Use `fixtures/emails` for development. Include about 30 synthetic emails
  across three fictional banks, covering debits, credits, all five payment
  types and non-transaction messages such as promotions and OTPs.
- Write 12 fresh emails for `evals/holdout` after writing the initial rules.
  Include transactions and non-transactions. Never use holdout emails while
  writing or tuning rules. Keep them out of demo imports and unit tests.

## Scoring

Report each dataset separately. Show the numerator, denominator and percentage
for every metric. Compare unrounded scores against the thresholds.

- **Transaction precision** is the share of emails classified as transactions
  that are genuine transaction alerts.
- **Transaction recall** is the share of genuine transaction alerts detected.
- **Per-field exact match** is the share of expected transactions whose
  extracted value equals the label. Score each field independently, including
  bank, masked account or card, counterparty or UPI ID and IST timestamp.
  An absent optional value matches only an empty prediction.
- **Category accuracy** is the share of expected transactions assigned the
  labelled category by the default rules, including Other.

A missed transaction counts as a miss for every field and category.
Report an undefined score as N/A and flag it for review.

| Metric | Minimum |
| --- | ---: |
| Amount in integer paise | 100% |
| Direction | 100% |
| Payment type | 95% |
| Reference number | 90% |
| Category accuracy | 85% |

## Runner and release decision

Run `npm run eval` from the project root. The runner writes scores, case
counts and failures by case ID to `evals/results/latest.md`.

**A parser change ships only if no metric drops.** Compare each score with
the last accepted parser on the same cases, including precision, recall
and fields without a fixed minimum. Both sets must meet every minimum.
If cases change, rerun the baseline on the updated sets before comparing.

## Add a case

1. Give a synthetic email a unique ID and record its received time and
   decoded text in `fixtures/emails`. Keep new rule examples in this set.
2. Label it as a transaction or non-transaction. For a transaction, record
   the expected fields, including integer paise, IST timestamp, empty optional
   values and expected category. Derive labels directly from the example.
3. Run `npm run eval` and check that the case contributes to the expected
   counts in the report. Review any mismatch against the label.
