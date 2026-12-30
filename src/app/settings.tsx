import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useStore } from "../features/useStore";
import { connectGmail, disconnectGmail, getConnectedEmail, isGmailAvailable } from "../sources/gmail/auth";

const gmailAvailable = isGmailAvailable();

function gmailErrorMessage(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : "Gmail sign-in failed";
  const code = cause && typeof cause === "object" && "code" in cause ? cause.code : null;
  return typeof code === "string" || typeof code === "number" ? `${message} (code ${code})` : message;
}

export default function Settings() {
  const { clearAll, busy, error } = useStore();
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);

  useEffect(() => {
    if (!gmailAvailable) return;
    let active = true;
    getConnectedEmail()
      .then((email) => { if (active) setAccountEmail(email); })
      .catch((cause: unknown) => {
        if (active) setGmailError(gmailErrorMessage(cause));
      });
    return () => { active = false; };
  }, []);

  async function handleGmail() {
    setGmailBusy(true);
    setGmailError(null);
    try {
      if (accountEmail) {
        await disconnectGmail();
        setAccountEmail(null);
      } else {
        setAccountEmail(await connectGmail());
      }
    } catch (cause) {
      setGmailError(gmailErrorMessage(cause));
    } finally {
      setGmailBusy(false);
    }
  }

  function confirmDelete() {
    if (Platform.OS === "web") {
      if (window.confirm("Delete all demo and Gmail data from this device?")) void clearAll();
      return;
    }
    Alert.alert("Delete all data?", "This removes demo and Gmail data from this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { void clearAll(); } },
    ]);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.heading}>Gmail</Text>
      {gmailAvailable ? (
        <>
          {accountEmail && <Text style={styles.detail}>{accountEmail}</Text>}
          <Pressable accessibilityRole="button" accessibilityLabel={accountEmail ? "Disconnect Gmail" : "Connect Gmail"}
            disabled={gmailBusy} onPress={() => { void handleGmail(); }} style={styles.gmailButton}>
            <Text style={styles.buttonText}>{accountEmail ? "Disconnect" : "Connect Gmail"}</Text>
          </Pressable>
          {!!gmailError && <Text accessibilityRole="alert" style={styles.error}>{gmailError}</Text>}
        </>
      ) : (
        <Text style={styles.detail}>{Platform.OS === "android" && Constants.expoGoConfig == null && Constants.appOwnership !== "expo"
          ? "Gmail sign-in is missing from this Android build. Install a newly built APK."
          : "Gmail needs the Android app build; demo mode works here."}</Text>
      )}
      <Text style={styles.heading}>About</Text>
      <Text style={styles.detail}>PaisaLens v{Constants.expoConfig?.version ?? "0.1.0"}</Text>
      <Text style={styles.detail}>Demo data is synthetic. Your data stays on this device.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Delete all data"
        disabled={busy} onPress={confirmDelete} style={styles.button}>
        <Text style={styles.buttonText}>Delete all data</Text>
      </Pressable>
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, gap: 16, backgroundColor: "#fcfbf7" },
  heading: { fontSize: 22, fontWeight: "700", color: "#192e32" },
  detail: { fontSize: 16, color: "#354d52", lineHeight: 23 },
  button: { alignSelf: "flex-start", backgroundColor: "#a33f26", borderRadius: 10, padding: 14, marginTop: 20 },
  gmailButton: { alignSelf: "flex-start", backgroundColor: "#192e32", borderRadius: 10, padding: 14 },
  buttonText: { color: "white", fontWeight: "700" },
  error: { color: "#a33f26" },
});
