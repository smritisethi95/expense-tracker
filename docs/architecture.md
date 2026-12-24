# PaisaLens architecture

PaisaLens imports bank alerts on the device. Only Google OAuth and Gmail API requests cross the network during Gmail sync. There is no application backend or analytics. Review, edits, insights and budgets work offline.

## Import pipeline

```mermaid
flowchart LR
  subgraph Source
    D[DemoSource]
    G[GmailSource]
  end
  D --> P[Parser]
  G --> P
  P --> C[Categoriser]
  C --> T[TransactionStore]
  T --> S[Screens]
```

Both sources yield a stable source ID, received time and decoded alert text. DemoSource reads bundled synthetic emails immediately, targeting the first insight in under 60 seconds. The parser skips promotions and OTPs, extracts fields with evidence, then discards the full body. The categoriser records the winning rule or defaults to Other.

## Layout

Use [Expo SDK 58](https://docs.expo.dev/versions/latest/) and [Expo Router](https://docs.expo.dev/versions/latest/sdk/router/) (recommended version `~58.1.2`) for file-based Android and web navigation.

| Path | Responsibility |
| --- | --- |
| `src/app/` | Thin Router routes and platform-specific source selection |
| `src/domain/` | Models, parser, categoriser, IST month boundaries and spending calculations |
| `src/data/` | TransactionStore, AsyncStorage persistence and sync checkpoint |
| `src/features/` | Import, transaction list, “Why this?”, corrections, tags, insights and budgets |
| `src/sources/` | Source contract, DemoSource and Android-only GmailSource with OAuth and token storage |
| `fixtures/` | Synthetic demo alerts, promotions and OTPs |
| `evals/` | Separate holdout alerts, expected fields, accuracy and parsing-time measurements |

## Local data model

All monetary amounts are integer paise (₹125.50 = 12550). Direction carries the sign. Use Asia/Kolkata for display and month boundaries.

| Record | Fields and meaning |
| --- | --- |
| Transaction | Local ID, source, Gmail messageId or fixture ID, amountPaise, direction (debit/credit), payment type (UPI/NEFT/IMPS/CARD/OTHER), bank, masked account or card, counterparty or UPI ID, timestamp with IST offset, reference number, field spans, category, category origin (rule/manual/default), matched rule snapshot and tag IDs. Missing optional fields stay empty. |
| FieldSpan | Field name, exact source excerpt and start-inclusive/end-exclusive UTF-16 offsets in the decoded text. Keep one or more spans per extracted field so “Why this?” works offline. |
| Rule | ID, normalised merchant or UPI ID, category, origin (built-in/user) and revision. Save the matched value and category with the transaction for explanation. |
| Budget | IST month (`YYYY-MM`), category and limitPaise. One limit per month and category. |
| Tag | ID and user-visible label. A transaction can have multiple tags. |

Insights sum debits by category and merchant, compare consecutive IST months and use the same debit totals for budget progress.

## TransactionStore

Use separate demo and Gmail datasets. [@react-native-async-storage/async-storage](https://docs.expo.dev/versions/latest/sdk/async-storage/) provides persistent, unencrypted key-value storage on Android and web and is included in Expo Go. Serialise writes and persist a versioned snapshot per dataset for the MVP.

| Operation | Contract |
| --- | --- |
| Read snapshot | Return transactions, rules, budgets, tags and last successful sync time. |
| Import batch | Insert unseen transactions and return inserted/skipped counts. Preserve edits on duplicates. |
| Correct transaction | Save category and tags. “Apply to this merchant” also saves a user rule, updates older matches and takes precedence over built-in rules on future imports. |
| Save budget | Replace the limit for the selected IST month and category. |
| Save last sync | Persist the sync start time only after every page and write succeeds. |

Use Gmail `messageId` (the [immutable message ID](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages)) as the primary dedupe key. Fall back to the normalised reference number when the ID is missing. Index both to match a previous reference-only record. Distinct known message IDs stay distinct. Use fixture IDs for demo imports. Skip and report records without a usable key.

## Android Gmail sync

1. Enable Gmail API, keep the external consent screen in Testing and add testers. Register an Android OAuth client for each package name and signing certificate SHA-1 pair. [Google client setup](https://support.google.com/googleapi/answer/6158849?hl=en) · [Gmail authorization](https://developers.google.com/workspace/gmail/api/auth/scopes)
2. Resolve the OAuth constraint before building sync. Expo recommends a native Google library in a development build. Google directs mobile apps to Android authorization. The allowed docs do not establish a recommended Android flow combining explicit PKCE, on-device refresh tokens, no backend and no client secret. [Expo Google authentication](https://docs.expo.dev/guides/google-authentication/) · [Google installed apps](https://developers.google.com/identity/protocols/oauth2/native-app)
3. For the required PKCE flow, first verify a supported Android callback and token exchange on a signed build. Request only [`https://www.googleapis.com/auth/gmail.readonly`](https://developers.google.com/workspace/gmail/api/auth/scopes). Open system-browser consent with fresh state, S256 challenge and offline access. Validate state and exchange the code with its verifier and client ID on-device, without a secret. [Expo AuthSession](https://docs.expo.dev/guides/authentication/) · [Google PKCE and token exchange](https://developers.google.com/identity/protocols/oauth2/native-app)
4. Save access and refresh tokens separately in [expo-secure-store](https://docs.expo.dev/versions/latest/sdk/securestore/), which encrypts Android values using Keystore. Refresh expired access before sync. Preserve the previous refresh token if the response omits a replacement. On `invalid_grant`, clear rejected credentials, show **Reconnect Gmail** and retain transactions and checkpoint. External Testing refresh tokens expire after seven days with this scope. [Google token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)
5. Capture sync start. First import covers the last 90 days. Later runs start at the later of the 90-day cutoff and last successful sync minus a short overlap. Page through [users.messages.list](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) with `q=after:<epoch-seconds>` and every `nextPageToken`. [Gmail time filtering](https://developers.google.com/workspace/gmail/api/guides/filtering)
6. Fetch each ID with [users.messages.get](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/get) in full format. Check [internalDate](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages) against the exact 90-day cutoff. Decode, parse, categorise and store batches locally. Save the captured start time after the final successful write.

## Platforms and distribution

| Target | Modes and delivery |
| --- | --- |
| Web | Demo only. Set `web.output` to `static`, export with `npx expo export --platform web` and deploy `dist/` with `eas deploy` to [EAS Hosting](https://docs.expo.dev/eas/hosting/get-started/). |
| Android development build or installed APK | Demo and Gmail, subject to OAuth validation. [EAS Build internal distribution](https://docs.expo.dev/build/internal-distribution/) defaults to a signed APK with `distribution: internal`. |
| Android Expo Go | Demo only. [Expo Go cannot customise the OAuth redirect scheme](https://docs.expo.dev/guides/authentication/). |
| iOS | Deferred. No iOS-specific code now. |

## Risks and mitigations

- **Redirect rejection or impersonation.** [Google's Android client settings](https://support.google.com/googleapi/answer/6158849?hl=en) describe a disabled-by-default custom scheme, while [installed-app guidance](https://developers.google.com/identity/protocols/oauth2/native-app) says Android custom schemes are unsupported. Verify consent, callback, exchange and refresh on both signed builds before enabling Gmail. If blocked, revisit the OAuth requirements.
- **Local disclosure.** [AsyncStorage is unencrypted](https://docs.expo.dev/versions/latest/sdk/async-storage/). Keep only masked identifiers and minimal evidence excerpts, exclude sensitive data from logs and keep tokens in SecureStore.
- **Interrupted sync.** Retry transient failures with backoff and replay from the saved checkpoint. Deduplication protects corrections and tags.
- **Incorrect extraction.** Measure each field against held-out alerts and show the exact evidence behind every populated field.
- **Slow imports.** Parse in batches and measure 500 emails against the five-second target on a mid-range Android device, excluding network time.
