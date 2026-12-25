# Parser and categoriser evaluation

## Development
Cases: 25, transactions: 20, non-transactions: 5

| Metric | Numerator / denominator | Score | Threshold | Result |
|---|---:|---:|---:|---|
| Transaction precision | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| Transaction recall | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| Amount in integer paise | 20/20 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Direction | 20/20 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Payment type | 20/20 | 100.00% | 95% | PASS |
  Failing case IDs: none
| Reference number | 20/20 | 100.00% | 90% | PASS |
  Failing case IDs: none
| Bank | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| Masked account or card | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| Counterparty or UPI ID | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| IST timestamp | 20/20 | 100.00% | — | REPORT |
  Failing case IDs: none
| Category accuracy | 20/20 | 100.00% | 85% | PASS |
  Failing case IDs: none

## Holdout
Cases: 12, transactions: 9, non-transactions: 3

| Metric | Numerator / denominator | Score | Threshold | Result |
|---|---:|---:|---:|---|
| Transaction precision | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| Transaction recall | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| Amount in integer paise | 9/9 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Direction | 9/9 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Payment type | 9/9 | 100.00% | 95% | PASS |
  Failing case IDs: none
| Reference number | 9/9 | 100.00% | 90% | PASS |
  Failing case IDs: none
| Bank | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| Masked account or card | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| Counterparty or UPI ID | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| IST timestamp | 9/9 | 100.00% | — | REPORT |
  Failing case IDs: none
| Category accuracy | 4/9 | 44.44% | 85% | FAIL |
  Failing case IDs: holdout-ganga-1, holdout-ganga-3, holdout-konark-2, holdout-konark-3, holdout-sahyadri-1
