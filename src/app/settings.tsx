import Constants from "expo-constants";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useStore } from "../features/useStore";

export default function Settings() {
  const { clearAll, busy, error } = useStore();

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
  buttonText: { color: "white", fontWeight: "700" },
  error: { color: "#a33f26" },
});
