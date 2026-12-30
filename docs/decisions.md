# PaisaLens architecture decisions

## ADR-001 · Expo managed workflow and Expo Router
Context: The app targets Android and web and needs a small setup that supports native modules and web navigation.
Decision: Use Expo's managed workflow with Expo Router for file-based routes.
Consequences: Share the application structure across Android and web, with platform-specific source selection at the app boundary.

## ADR-002 · AsyncStorage behind TransactionStore
Context: The MVP needs persistent local data on Android and web, while storage details should not shape domain features.
Decision: Put AsyncStorage behind a TransactionStore interface and keep SQLite as a possible later implementation.
Consequences: Features use stable store operations and can migrate persistence behind the interface.

## ADR-003 · Android and web first
Context: Delivery time and quota are limited, and there is no paid Apple developer account.
Decision: Build Android and web first and defer iOS.
Consequences: Avoid iOS-specific code now and revisit iOS when time and account access allow it.

## ADR-004 · Rule-based parsing
Context: Transaction alerts contain sensitive data, and extracted fields must be deterministic and explainable.
Decision: Use rule-based parsing without an LLM.
Consequences: Parsing stays private, deterministic and testable, with no runtime model cost.

## ADR-005 · No backend
Context: Email content and extracted transactions should stay on the device. Google requires a security assessment when restricted-scope data is stored on servers.
Decision: Do not add an application backend or analytics; call Google OAuth and Gmail directly from the app.
Consequences: Store and process imported data locally and keep Gmail API responses off application servers.

## ADR-006 · Integer paise
Context: Currency calculations must avoid rounding errors and match Indian transaction amounts.
Decision: Store monetary values as integer paise, where 100 paise equals one rupee.
Consequences: Parse ₹125.50 as 12550 and format rupees only at display boundaries.

## ADR-007 · Demo mode as the judge path
Context: A fresh install must show an insight quickly without depending on a Gmail account or network consent.
Decision: Make bundled synthetic emails the primary evaluation path in demo mode.
Consequences: Demo import remains immediately usable and supports the acceptance criteria independently of OAuth.

## ADR-008 · Web is demo only
Context: Gmail OAuth is scoped to native Android and the web target must remain a static export.
Decision: Support demo mode only on web.
Consequences: Web can show insights and budgets from fixtures without Gmail credentials or a backend.

## ADR-009 · Gmail consent screen stays in Testing
Context: The OAuth app is intended for a small tester group during development.
Decision: Keep the external Google consent screen in Testing status.
Consequences: The app is limited to 100 test users and Gmail-scope refresh tokens expire after seven days, so users may need to reconnect.

## ADR-010 · Codex usage policy
Context: Quota is limited and tasks vary between specified edits, feature work and security review.
Decision: Use GPT-6 Luna for specified or repetitive edits, GPT-6.2 Sol Light or Medium for features, and GPT-6.3 Astra Light once for the security review via the CLI. Use no Fast mode, cloud tasks or subagents. Start a new chat per task.
Consequences: Keep task work focused and reserve the one Astra session for the security review.

## ADR-011 · Gmail OAuth via native Google Sign-In library
Context: Google's [installed-app guidance](https://developers.google.com/identity/protocols/oauth2/native-app) says Android custom URI schemes are unsupported. Expo recommends [react-native-nitro-google-signin or @react-native-google-signin/google-signin in a development build](https://docs.expo.dev/guides/google-authentication/).
Decision: Request only gmail.readonly through one of these libraries; do not implement custom-scheme PKCE or store refresh tokens in the app. Choose and verify the exact library in P18.
Consequences: Expo Go stays demo-only. Show “Reconnect Gmail” on an authorization error.

## ADR-012 · Free native Google Sign-In for Android Gmail access
Context: Expo supports both native sign-in libraries in development builds. The current Nitro compatibility table lists React Native through 0.87, while PaisaLens uses 0.88.2. The public Original module of `@react-native-google-signin/google-signin` is free and provides a config plugin, scope requests, and Android access tokens without a client secret. Its Android SDK is deprecated.
Decision: Use the public Original Google Sign-In module for the Android Gmail connection. Configure only `https://www.googleapis.com/auth/gmail.readonly`, use a Web OAuth client ID in the app, and register the Android package and SHA-1 in Google Cloud. Keep tokens in native SDK memory and never log them.
Consequences: Gmail requires a rebuilt Android app and Google Cloud test-user setup. Expo Go and web continue in demo mode. Revisit the library if the legacy Android SDK stops working or Nitro adds documented React Native 0.88 compatibility.
Sources: https://docs.expo.dev/guides/google-authentication/ · https://react-native-google-signin.github.io/docs/install · https://react-native-google-signin.github.io/docs/setting-up/expo · https://react-native-google-signin.github.io/docs/original · https://react-native-nitro-google-sign-in.github.io/docs/getting-started/compatibility/
