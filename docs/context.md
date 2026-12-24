# PaisaLens requirements

PaisaLens helps people in India see spending across bank accounts and trace each
transaction and category back to the email and rule that produced it.

## Functional requirements

### FR1 · Demo import (MVP)
Import bundled synthetic bank emails without a Gmail account.

**Acceptance criterion** — On a fresh install, a user can choose demo mode and
see a spending insight from the bundled emails in under 60 seconds.

### FR2 · Parse transaction fields (MVP)
Extract the amount in integer paise, direction (debit or credit), payment type
(UPI, NEFT, IMPS, CARD or OTHER), source bank, masked account or card,
counterparty or UPI ID, date and time in IST, and reference number.

**Acceptance criterion** — For a set of alerts covering all five payment types,
each populated field matches the expected value and “Why this?” shows its
source text. An amount of ₹125.50 is stored as 12550 paise.

### FR3 · Ignore non-transaction emails (MVP)
Skip emails that do not report a transaction.

**Acceptance criterion** — Importing one debit alert, one promotional email and
one one-time password email creates exactly one record for the debit.

### FR4 · Explain automatic categories (MVP)
Assign categories using on-device rules and show why each rule matched.

**Acceptance criterion** — Given a rule mapping Example Cafe to Dining, importing
an Example Cafe debit assigns Dining and “Why this?” displays the matching rule.

### FR5 · Correct categories and add tags (MVP)
Let users change a category, add tags and save a rule with “Apply to this merchant”.

**Acceptance criterion** — An Example Books debit is auto-categorised Other. The user changes it to Books, adds the tags 'reading' and 'gift', and selects 'Apply to this merchant'. Reopening the record shows Books and both tags; an older Example Books debit and a newly imported one both become Books.

### FR6 · Spending insights (MVP)
Show spending by category, rank merchants by spending and compare the selected
month with the previous month using IST calendar boundaries.

**Acceptance criterion** — Given ₹300 in June spending and July debits of ₹250
and ₹150 at Example Cafe (Dining) and ₹100 at Example Books (Books), July shows
Dining ₹400 and Books ₹100, ranks Example Cafe first and shows ₹500 spent,
up ₹200 from June.

### FR7 · Monthly category budgets (MVP)
Let users set a spending limit per category per month and track progress.

**Acceptance criterion** — In demo mode, setting a July Dining budget of ₹1,000
with ₹400 in July Dining debits shows 40% used and ₹600 remaining, excluding
June Dining debits and July spending in other categories.

### FR8 · Gmail sync (MVP on native only)
Use only the `gmail.readonly` scope to import alerts from the last 90 days and
deduplicate transactions across syncs.
If the refresh token is rejected (invalid_grant), show 'Reconnect Gmail' and keep existing transactions.

**Acceptance criterion** — With eligible alerts aged 1, 89 and 91 days, syncing
twice on Android requests only Gmail read-only access and leaves exactly two
transactions, one each for the 1-day-old and 89-day-old alerts.

## Optional features

- Budget alerts
- CSV export
- Custom categories
- Background sync
- Charting library

## Non-functional requirements

- **Privacy** — Parse and store emails and transactions only on the device.
  Limit network calls to Google OAuth and the Gmail API. Use no backend or analytics.
- **Offline use** — After sync, users can review and edit transactions, view
  insights and manage budgets in airplane mode.
- **Performance target** — Parse 500 emails in under 5 seconds on a mid-range phone.
- **Accessibility** — Label controls for screen readers, support scaled text and
  keyboard navigation on web, and use text alongside colour for budget status.

## Constraints and assumptions

- The developer has 10 days, a Codex Plus quota and a Mac, and is new to React Native.
- Target Android and web first. Defer iOS. Keep the Gmail OAuth app in Testing status.
- Users have bank transaction alerts enabled by email. SMS-only users must turn
  on email alerts with their banks.
- Reading SMS, tracking investments and supporting multiple users are out of scope.

## Glossary

- **UPI** — Unified Payments Interface, an instant payment system in India.
- **VPA** — Virtual Payment Address, the UPI ID used to send or receive payments.
- **NEFT** — National Electronic Funds Transfer, a bank transfer system that settles in batches.
- **IMPS** — Immediate Payment Service, an instant interbank transfer service.
- **Paise** — Units of Indian currency. One rupee equals 100 paise.
