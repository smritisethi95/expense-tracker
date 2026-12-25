import { StyleSheet, Text } from "react-native";
import { formatRupees } from "../domain/money";
import type { Transaction } from "../domain/transaction";

export const colors = {
  paper: "#fcfbf7", ink: "#192e32", muted: "#54646b", green: "#10665a", border: "#d7dfdc",
};

export function Amount({ txn }: { txn: Transaction }) {
  const credit = txn.direction === "CREDIT";
  return (
    <Text style={{ fontWeight: "700", fontSize: 16, fontVariant: ["tabular-nums"], color: credit ? colors.green : "#a33f26" }}>
      {credit ? "+" : "-"}{formatRupees(txn.amountPaise)}
    </Text>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, paddingBottom: 48, width: "100%", maxWidth: 720, alignSelf: "center" },
  title: { color: colors.ink, fontSize: 24, fontWeight: "700" },
  label: { color: colors.muted, letterSpacing: 1, fontSize: 12, fontWeight: "600" },
  muted: { color: colors.muted, lineHeight: 21, flexShrink: 1 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  button: { backgroundColor: colors.green, borderRadius: 12, padding: 15, alignItems: "center" },
  buttonText: { color: "white", fontWeight: "600", fontSize: 16 },
  pressed: { opacity: 0.65 },
  error: { color: "#a33f26" },
});
