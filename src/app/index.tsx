import { router } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { formatRupees } from "../domain/money";
import type { Transaction } from "../domain/transaction";
import { useStore } from "../features/useStore";
import { Amount, colors, styles } from "../features/transactionUI";

const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", day: "2-digit", month: "short",
});

function TransactionRow({ item }: { item: Transaction }) {
  const day = date.format(new Date(item.occurredAt));
  const party = item.counterparty || item.source;
  const tags = item.tags.map((tag) => "#" + tag).join("  ");
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={[day, party, item.direction, formatRupees(item.amountPaise), item.category, tags].filter(Boolean).join(", ")}
      onPress={() => router.push(`./transaction/${encodeURIComponent(item.id)}`)}
      style={({ pressed }) => [list.row, pressed && styles.pressed]}>
      <Text style={list.date}>{day}</Text>
      <View style={list.details}>
        <View style={styles.line}>
          <Text style={list.party}>{party}</Text>
          <Amount txn={item} />
        </View>
        <View style={styles.wrap}>
          <Text style={list.chip}>{item.category}</Text>
          {!!tags && <Text style={styles.muted}>{tags}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

export default function Transactions() {
  const { snapshot, dataset, setDataset, counts, loadDemo, busy, error } = useStore();
  const rows = useMemo(() => [...(snapshot?.transactions ?? [])].sort(
    (a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt)
  ), [snapshot]);

  if (busy && !rows.length) return <ActivityIndicator style={list.center} color={colors.green} />;
  const chooser = (
    <View style={styles.wrap}>
      {(["gmail", "demo"] as const).map((name) => (
        <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Show ${name} transactions`}
          accessibilityState={{ selected: dataset === name }} onPress={() => setDataset(name)}
          style={[list.choice, dataset === name && list.choiceSelected]}>
          <Text style={dataset === name ? list.choiceTextSelected : styles.muted}>
            {name === "gmail" ? "Gmail" : "Demo"} ({counts[name]})
          </Text>
        </Pressable>
      ))}
    </View>
  );
  if (!rows.length) {
    return (
      <View style={list.center}>
        {chooser}
        <Text style={styles.title}>No transactions yet</Text>
        <Text style={list.hint}>{dataset === "gmail" ? "No matching bank alerts imported yet. Check your sender mapping and sync status in Settings." : "Explore two months of sample bank alerts. Your edits stay on this device."}</Text>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {dataset === "demo" && <Pressable accessibilityLabel="Load demo data" accessibilityRole="button" onPress={loadDemo}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <Text style={styles.buttonText}>Load demo data</Text>
        </Pressable>}
      </View>
    );
  }
  return (
    <FlatList data={rows} renderItem={({ item }) => <TransactionRow item={item} />} keyExtractor={(item) => item.id}
      style={styles.screen} contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={{ gap: 12 }}>{chooser}<Text style={styles.label}>{dataset.toUpperCase()}  /  {rows.length} TRANSACTIONS</Text></View>} />
  );
}

const list = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 18, backgroundColor: colors.paper },
  hint: { color: colors.muted, textAlign: "center", maxWidth: 300, lineHeight: 22 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 18, borderBottomWidth: 1, borderColor: colors.border },
  date: { color: colors.muted, width: 50, fontSize: 13, lineHeight: 22 },
  party: { flex: 1, fontWeight: "600", fontSize: 16, color: colors.ink },
  details: { flex: 1, gap: 8 },
  chip: { backgroundColor: "#e1efeb", color: "#155448", paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, fontSize: 13 },
  choice: { paddingVertical: 9, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 18 },
  choiceSelected: { backgroundColor: colors.green },
  choiceTextSelected: { color: "white", fontWeight: "700" },
});
