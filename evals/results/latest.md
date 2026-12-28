# Parser and categoriser evaluation

## Development
Cases: 31, transactions: 26, non-transactions: 5

| Metric | Numerator / denominator | Score | Threshold | Result |
|---|---:|---:|---:|---|
| Transaction precision | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| Transaction recall | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| Amount in integer paise | 26/26 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Direction | 26/26 | 100.00% | 100% | PASS |
  Failing case IDs: none
| Payment type | 26/26 | 100.00% | 95% | PASS |
  Failing case IDs: none
| Reference number | 26/26 | 100.00% | 90% | PASS |
  Failing case IDs: none
| Bank | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| Masked account or card | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| Counterparty or UPI ID | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| IST timestamp | 26/26 | 100.00% | — | REPORT |
  Failing case IDs: none
| Category accuracy | 26/26 | 100.00% | 85% | PASS |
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
| Category accuracy | 9/9 | 100.00% | 85% | PASS |
  Failing case IDs: none
