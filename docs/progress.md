# PaisaLens progress

## Day 1 · P04 · Architecture · 2026-12-24

**Design documented. Android Gmail authorization remains open.**

- Created [architecture.md](architecture.md) covering the import pipeline, folder layout, data model, offline storage, deduplication, Gmail sync, platform support and risks.
- Recorded [official sources and unresolved OAuth constraints](evidence.md). Web and Expo Go are demo-only. Android development builds and internal APKs target demo and Gmail. iOS is deferred.
- Checks were out of scope for P04. Build, deployment and device behavior remain unverified.

### Next step

Validate Google consent, callback, PKCE exchange and token refresh on signed Android builds using only `gmail.readonly`, with no backend or client secret. Confirm that `invalid_grant` prompts reconnection and preserves existing transactions.
