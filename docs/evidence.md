# PaisaLens evidence

## P04 · Day 1 · Architecture · 2026-12-24

[Architecture decisions](architecture.md) draw on the [problem statement](problem-statement.md), [requirements](context.md) and the official documentation below. The research covered platform support and design constraints. No builds, OAuth exchanges or performance checks were run.

| Decision | Evidence |
| --- | --- |
| Use Expo SDK 58 and file-based routing for Android and web. | Expo lists SDK 58 and recommends Expo Router `~58.1.2`. [SDK reference](https://docs.expo.dev/versions/latest/) · [Router reference](https://docs.expo.dev/versions/latest/sdk/router/) |
| Persist transactions locally and keep credentials separate. | AsyncStorage supports Android, web and Expo Go and stores data unencrypted. SecureStore uses Android Keystore to encrypt stored values. [AsyncStorage](https://docs.expo.dev/versions/latest/sdk/async-storage/) · [SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/) |
| Use an Android development build for Gmail research. | Expo recommends native Google authentication libraries. Expo Go lacks custom OAuth redirect configuration. Android clients require a package name and signing certificate SHA-1. [Expo Google authentication](https://docs.expo.dev/guides/google-authentication/) · [Expo OAuth](https://docs.expo.dev/guides/authentication/) · [Google client setup](https://support.google.com/googleapi/answer/6158849?hl=en) |
| Request only `gmail.readonly` and import the last 90 days. | Gmail supports a search query and pagination on list, then retrieval by immutable message ID. Use epoch seconds for the cutoff. [Scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) · [Filtering](https://developers.google.com/workspace/gmail/api/guides/filtering) · [List](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list) · [Get](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/get) · [Message ID](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages) |
| Preserve imported transactions when consent expires. | External apps in Testing receive seven-day refresh tokens with Gmail read access. A rejected refresh can return `invalid_grant`. [Google token expiration](https://developers.google.com/identity/protocols/oauth2#expiration) |
| Distribute an Android APK and a static web demo. | EAS Build internal distribution defaults to an APK on Android. EAS Hosting accepts a static Expo web export. [Internal distribution](https://docs.expo.dev/build/internal-distribution/) · [Hosting](https://docs.expo.dev/eas/hosting/get-started/) |

### Open question · Android OAuth

Google documents S256 PKCE for installed apps and directs Android developers to native authorization. Its installed-app guide says Android custom schemes are unsupported. Its client settings describe an opt-in custom scheme and warn about impersonation. [Installed-app OAuth](https://developers.google.com/identity/protocols/oauth2/native-app) · [Android client settings](https://support.google.com/googleapi/answer/6158849?hl=en)

The proposed flow still needs a signed Android demonstration of consent, callback, on-device code exchange and refresh with only `gmail.readonly`, PKCE, no backend and no client secret. Record the outcome for both the development build and internal APK before marking Gmail ready.
