import * as Application from "expo-application";
import { Platform } from "react-native";

const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const ANDROID_PACKAGE = "com.smriti.sethi95.paisalens";
let configured = false;

export function isGmailAvailable(): boolean {
  return Platform.OS === "android" && Application.applicationId === ANDROID_PACKAGE;
}

async function googleSignIn() {
  if (!isGmailAvailable()) {
    throw new Error("Gmail requires an Android app build");
  }
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  if (!webClientId || !androidClientId) throw new Error("Google OAuth client IDs are missing");
  const { GoogleSignin } = await import("@react-native-google-signin/google-signin");
  if (!configured) {
    // Android validates its client against the package and SHA-1; the SDK takes the Web client ID.
    GoogleSignin.configure({ webClientId, scopes: [GMAIL_SCOPE], offlineAccess: false });
    configured = true;
  }
  return GoogleSignin;
}

export async function connectGmail(): Promise<string | null> {
  const client = await googleSignIn();
  await client.hasPlayServices();
  const response = await client.signIn();
  return response.type === "success" ? response.data.user.email : null;
}

export async function getConnectedEmail(): Promise<string | null> {
  const client = await googleSignIn();
  const current = client.getCurrentUser();
  if (current) return current.user.email;
  if (!client.hasPreviousSignIn()) return null;
  const response = await client.signInSilently();
  return response.type === "success" ? response.data.user.email : null;
}

export async function getAccessToken(): Promise<string | null> {
  const client = await googleSignIn();
  if (!await getConnectedEmail()) return null;
  return (await client.getTokens()).accessToken;
}

export async function disconnectGmail(): Promise<void> {
  const client = await googleSignIn();
  await client.signOut();
}
