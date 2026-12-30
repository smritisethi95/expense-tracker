# Gmail setup for Android testers

1. In Google Cloud, create a project and enable the Gmail API.
2. Configure the OAuth consent screen as External and leave publishing status in Testing.
3. In Google Auth Platform > Audience, confirm External and Testing. Under Test users, add the exact Google account used on the phone. Request only `https://www.googleapis.com/auth/gmail.readonly`.
4. In the project root, run `eas credentials --platform android` and obtain the SHA-1 for the key signing the preview APK. Match it against the certificate of the installed APK.
5. Create an Android OAuth client for `com.smriti.sethi95.paisalens` and that SHA-1. Add another Android client for each other signing key, including Play App Signing if used.
6. Create a Web OAuth client in the same Google Cloud project. The library uses its client ID for `GoogleSignin.configure`; no client secret goes in the app.
7. Copy `.env.example` to `.env`. Put the Web client ID in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and the Android client ID in `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`.
8. Build a new Android development build or APK after adding the config plugin. Test sign-in with a listed test user.

The Android client ID is registered for package and SHA-1 validation. Native sign-in receives the Web client ID. Expo Go and web use demo mode.

If sign-in fails, check that the Android client has the APK's exact package and SHA-1 and that the Web client ID belongs to the same Google Cloud project.

Sources: [Expo Google authentication](https://docs.expo.dev/guides/google-authentication/), [Google Sign-In Expo setup](https://react-native-google-signin.github.io/docs/setting-up/expo), [Google client setup](https://react-native-google-signin.github.io/docs/setting-up/get-config-file?firebase-or-not=cloud-console).
