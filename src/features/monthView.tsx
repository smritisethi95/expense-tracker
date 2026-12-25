import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { istMonth, shiftMonth } from "../domain/insights";
import { formatRupees } from "../domain/money";
import { useStore } from "./useStore";

export function rupees(paise: number) {
  return formatRupees(paise).replace(/\.00$/, "");
}

export function monthLabel(month: string) {
  return new Date(month + "-01T00:00:00Z").toLocaleDateString("en-GB", {
    month: "long", year: "numeric", timeZone: "UTC",
  });
}

export function useMonth() {
  const { snapshot } = useStore();
  const [selected, select] = useState<string>();
  const latest = snapshot?.transactions.reduce((last, txn) => {
    const period = istMonth(txn.occurredAt);
    return period > last ? period : last;
  }, "");
  const month = selected || latest || istMonth(new Date().toISOString());
  return { month, select };
}

export function MonthSwitcher({ month, select }: { month: string; select: (month: string) => void }) {
  return (
    <View style={ui.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous month"
        style={ui.arrow} onPress={() => select(shiftMonth(month, -1))}>
        <Text style={ui.heading}>‹</Text>
      </Pressable>
      <Text accessibilityRole="header" style={ui.heading}>{monthLabel(month)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next month"
        style={ui.arrow} onPress={() => select(shiftMonth(month, 1))}>
        <Text style={ui.heading}>›</Text>
      </Pressable>
    </View>
  );
}

export function Bar({ percent }: { percent: number }) {
  return (
    <View style={ui.track}>
      <View style={{ width: `${Math.min(100, percent)}%`, height: 8,
        backgroundColor: percent > 100 ? "#aa432f" : "#10665a" }} />
    </View>
  );
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fcfbf7" },
  content: { padding: 20, paddingBottom: 52, gap: 20, maxWidth: 720, width: "100%", alignSelf: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  arrow: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#e1efeb", alignItems: "center", justifyContent: "center" },
  heading: { fontWeight: "700", fontSize: 19, color: "#192e32" },
  label: { color: "#192e32", fontWeight: "600", fontSize: 16, flexShrink: 1 },
  muted: { color: "#54646b", lineHeight: 21 },
  track: { height: 8, borderRadius: 4, overflow: "hidden", backgroundColor: "#dce5e2" },
  item: { gap: 10, borderBottomWidth: 1, borderColor: "#d7dfdc", paddingBottom: 18 },
});
