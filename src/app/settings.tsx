import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { asyncStorageStore } from "../data/asyncStorageStore";
import type { Snapshot } from "../data/store";
import type { BankFormat } from "../domain/parser";
import { useStore } from "../features/useStore";
import { connectGmail, disconnectGmail, getConnectedEmail, isGmailAvailable } from "../sources/gmail/auth";
import { syncGmail } from "../sources/gmail/sync";

function gmailErrorMessage(cause: unknown): string {
  const message = cause instanceof Error ? cause.message : "Gmail sign-in failed";
  const code = cause && typeof cause === "object" && "code" in cause ? cause.code : null;
  return typeof code === "string" || typeof code === "number" ? `${message} (code ${code})` : message;
}

export default function Settings() {
  const gmailAvailable = isGmailAvailable();
  const { clearAll, refresh, setDataset, busy, error } = useStore();
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [gmailBusy, setGmailBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [needsReconnect, setNeedsReconnect] = useState(false);
  const [gmailSnapshot, setGmailSnapshot] = useState<Snapshot | null>(null);
  const [syncMessage, setSyncMessage] = useState("");
  const [mappingMessage, setMappingMessage] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [senderBank, setSenderBank] = useState<BankFormat | null>(null);

  async function refreshGmail() {
    setGmailSnapshot(await asyncStorageStore.readSnapshot("gmail"));
  }

  useEffect(() => {
    asyncStorageStore.readSnapshot("gmail")
      .then(setGmailSnapshot)
      .catch(() => setGmailError("Could not load Gmail settings"));
    if (!gmailAvailable) return;
    let active = true;
    getConnectedEmail()
      .then((email) => { if (active) setAccountEmail(email); })
      .catch((cause: unknown) => {
        if (active) setGmailError(gmailErrorMessage(cause));
      });
    return () => { active = false; };
  }, [gmailAvailable]);

  async function handleGmail() {
    setGmailBusy(true);
    setGmailError(null);
    try {
      if (needsReconnect) {
        await disconnectGmail();
        setAccountEmail(await connectGmail());
        setNeedsReconnect(false);
      } else if (accountEmail) {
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

  async function handleSync(rescanLast90Days = false) {
    setGmailBusy(true);
    setSyncing(true);
    setSyncMessage("Syncing Gmail…");
    setGmailError(null);
    try {
      const result = await syncGmail(asyncStorageStore, (scanned) => {
        setSyncMessage(`Scanning Gmail… ${scanned} messages checked`);
      }, rescanLast90Days);
      await refreshGmail();
      await refresh();
      if (result.inserted > 0) setDataset("gmail");
      if (result.status === "Reconnect Gmail") {
        setNeedsReconnect(true);
        setSyncMessage(`Reconnect Gmail. ${result.inserted} bank alerts imported before sync stopped.`);
      } else if (result.checked === 0) {
        setSyncMessage("No emails from the configured senders found in the last 90 days. Check the From address in Gmail.");
      } else if (result.matched === 0) {
        setSyncMessage(`Checked ${result.checked} emails; none matched a supported bank alert or Apple tax invoice.`);
      } else {
        setSyncMessage(`Checked ${result.checked}, matched ${result.matched}; inserted ${result.inserted}, skipped ${result.skipped}. View Transactions → Gmail.`);
      }
    } catch (cause) {
      setSyncMessage("");
      setGmailError(gmailErrorMessage(cause));
      try {
        const partial = await asyncStorageStore.readSnapshot("gmail");
        setGmailSnapshot(partial);
        await refresh();
        if (partial.transactions.length) setDataset("gmail");
      } catch {
        // Keep the original sync error visible if the local snapshot also fails.
      }
    } finally {
      setSyncing(false);
      setGmailBusy(false);
    }
  }

  async function saveMapping() {
    if (!senderBank) {
      setMappingMessage("Choose a bank format before saving the sender mapping.");
      return;
    }
    setGmailBusy(true);
    setMappingMessage("Saving mapping…");
    try {
      await asyncStorageStore.saveSenderMapping("gmail", { address: senderAddress, format: senderBank });
      setSenderAddress("");
      await refreshGmail();
      setMappingMessage("Mapping saved. Next sync rescans the last 90 days.");
    } catch (cause) {
      setMappingMessage(gmailErrorMessage(cause));
    } finally {
      setGmailBusy(false);
    }
  }

  async function removeMapping(address: string) {
    setGmailBusy(true);
    setGmailError(null);
    try {
      await asyncStorageStore.removeSenderMapping("gmail", address);
      await refreshGmail();
      setMappingMessage("Mapping removed.");
    } catch (cause) {
      setMappingMessage(gmailErrorMessage(cause));
    } finally {
      setGmailBusy(false);
    }
  }

  async function deleteAll() {
    if (await clearAll()) {
      await refreshGmail();
      setSyncMessage("");
      setMappingMessage("");
    }
  }

  function confirmDelete() {
    if (Platform.OS === "web") {
      if (window.confirm("Delete all demo and Gmail data from this device?")) void deleteAll();
      return;
    }
    Alert.alert("Delete all data?", "This removes demo and Gmail data from this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { void deleteAll(); } },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.heading}>Gmail</Text>
      {gmailAvailable ? (
        <>
          {accountEmail && <Text style={styles.detail}>{accountEmail}</Text>}
          <Pressable accessibilityRole="button" accessibilityLabel={needsReconnect ? "Reconnect Gmail" : accountEmail ? "Disconnect Gmail" : "Connect Gmail"}
            disabled={gmailBusy} onPress={() => { void handleGmail(); }} style={styles.gmailButton}>
            <Text style={styles.buttonText}>{needsReconnect ? "Reconnect Gmail" : accountEmail ? "Disconnect" : "Connect Gmail"}</Text>
          </Pressable>
          <Text style={styles.detail}>Last sync: {gmailSnapshot?.lastSync
            ? new Date(gmailSnapshot.lastSync).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
            : "Never"}</Text>
          <Text style={styles.detail}>Stored Gmail transactions: {gmailSnapshot?.transactions.length ?? 0}</Text>
          <Text style={styles.detail}>Supported email formats: Apple tax invoices and synthetic Sahyadri, Ganga, and Konark bank alerts. Other real bank formats are not supported yet.</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Sync Gmail now"
            disabled={gmailBusy || !accountEmail || needsReconnect} onPress={() => { void handleSync(); }}
            style={[styles.gmailButton, (gmailBusy || !accountEmail || needsReconnect) && styles.disabledButton]}>
            <Text style={styles.buttonText}>{syncing ? "Syncing…" : "Sync now"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Rescan Gmail from the last 90 days"
            disabled={gmailBusy || !accountEmail || needsReconnect} onPress={() => { void handleSync(true); }}
            style={[styles.gmailButton, (gmailBusy || !accountEmail || needsReconnect) && styles.disabledButton]}>
            <Text style={styles.buttonText}>Rescan last 90 days</Text>
          </Pressable>
          {!accountEmail && <Text style={styles.detail}>Connect Gmail to enable sync.</Text>}
          {!!syncMessage && <Text accessibilityLiveRegion="polite" style={styles.detail}>{syncMessage}</Text>}
          {!!gmailError && <Text accessibilityRole="alert" style={styles.error}>{gmailError}</Text>}
          <Text style={styles.subheading}>Sender mapping</Text>
          <Text style={styles.detail}>Map the exact From address of a synthetic Sahyadri, Ganga, or Konark alert. Apple tax invoices work without a mapping.</Text>
          <TextInput accessibilityLabel="Sender email address" autoCapitalize="none" keyboardType="email-address"
            value={senderAddress} onChangeText={(value) => { setSenderAddress(value); setMappingMessage(""); }}
            placeholder="sender@example.com" style={styles.input} />
          <View style={styles.bankChoices}>
            {(["sahyadri", "ganga", "konark"] as const).map((bank) => (
              <Pressable key={bank} accessibilityRole="button" accessibilityLabel={`Select ${bank} format`}
                accessibilityState={{ selected: senderBank === bank }} onPress={() => setSenderBank(bank)}
                style={[styles.bankChoice, senderBank === bank && styles.bankChoiceSelected]}>
                <Text style={styles.detail}>{bank[0].toUpperCase() + bank.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Save sender mapping"
            disabled={gmailBusy} onPress={() => { void saveMapping(); }}
            style={[styles.gmailButton, gmailBusy && styles.disabledButton]}>
            <Text style={styles.buttonText}>{gmailBusy && mappingMessage === "Saving mapping…" ? "Saving…" : "Save mapping"}</Text>
          </Pressable>
          {!!mappingMessage && <Text accessibilityLiveRegion="polite" style={styles.detail}>{mappingMessage}</Text>}
          {gmailSnapshot?.senderMappings.map((mapping) => (
            <View key={mapping.address} style={styles.mappingRow}>
              <Text style={styles.detail}>{mapping.address} → {mapping.format}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove mapping for ${mapping.address}`}
                disabled={gmailBusy} onPress={() => { void removeMapping(mapping.address); }}>
                <Text style={styles.removeText}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </>
      ) : (
        <Text style={styles.detail}>Gmail needs the Android app build; demo mode works here.</Text>
      )}
      <Text style={styles.heading}>About</Text>
      <Text style={styles.detail}>PaisaLens v{Constants.expoConfig?.version ?? "0.1.0"}</Text>
      <Text style={styles.detail}>Demo data is synthetic. Your data stays on this device.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Delete all data"
        disabled={busy} onPress={confirmDelete} style={styles.button}>
        <Text style={styles.buttonText}>Delete all data</Text>
      </Pressable>
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, padding: 24, gap: 16, backgroundColor: "#fcfbf7" },
  heading: { fontSize: 22, fontWeight: "700", color: "#192e32" },
  subheading: { fontSize: 18, fontWeight: "700", color: "#192e32" },
  detail: { fontSize: 16, color: "#354d52", lineHeight: 23 },
  button: { alignSelf: "flex-start", backgroundColor: "#a33f26", borderRadius: 10, padding: 14, marginTop: 20 },
  gmailButton: { alignSelf: "flex-start", backgroundColor: "#192e32", borderRadius: 10, padding: 14 },
  disabledButton: { opacity: 0.45 },
  input: { borderWidth: 1, borderColor: "#819398", borderRadius: 8, padding: 12, fontSize: 16 },
  bankChoices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bankChoice: { borderWidth: 1, borderColor: "#819398", borderRadius: 8, padding: 8 },
  bankChoiceSelected: { backgroundColor: "#dcebe6" },
  mappingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  removeText: { color: "#a33f26", fontWeight: "700" },
  buttonText: { color: "white", fontWeight: "700" },
  error: { color: "#a33f26" },
});
