import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { categories } from "../../domain/categories";
import type { Transaction } from "../../domain/transaction";
import { Amount, colors, styles } from "../../features/transactionUI";
import { useStore } from "../../features/useStore";
import { buildDemoEmails } from "../../sources/demo";

const labels = {
  amountPaise: "Amount", direction: "Direction", type: "Payment type", source: "Source",
  counterparty: "Counterparty", occurredAt: "Date and time", reference: "Reference",
};

function Evidence({ txn }: { txn: Transaction }) {
  const body = txn.dataset === "demo"
    ? buildDemoEmails().find((email) => email.id === txn.sourceId)?.body
    : undefined;
  return (
    <View style={detail.section}>
      <Text style={detail.heading}>Why this?</Text>
      {txn.spans.map(({ field, start, end, text }) => {
        const line = body?.slice(start, end) === text ? body : undefined;
        const before = line?.slice(0, start).split(/\r?\n/).pop();
        const after = line?.slice(end).split(/\r?\n/)[0];
        return (
          <View key={field} style={{ gap: 4 }}>
            <Text style={styles.label}>{labels[field]}</Text>
            <Text style={styles.muted}>
              {before}<Text style={detail.bold}>{text}</Text>{after}
            </Text>
          </View>
        );
      })}
      <Text style={styles.label}>Category explanation</Text>
      <Text style={detail.bold}>{txn.explanation}</Text>
    </View>
  );
}

function Editor({ txn }: { txn: Transaction }) {
  const { save, busy, error } = useStore();
  const [category, setCategory] = useState(txn.category);
  const [tags, setTags] = useState(txn.tags.join(", "));
  const [apply, setApply] = useState(false);
  const fields = [
    ["Date and time (IST)", txn.occurredAt.replace("T", " ").replace("+05:30", "")],
    ["Direction", txn.direction], ["Payment type", txn.type], ["Source", txn.source],
    ["Reference", txn.reference], ["Bank format", txn.formatId], ["Dataset", txn.dataset],
    ["Email ID", txn.sourceId], ["Transaction ID", txn.id],
    ["Category origin", txn.categoryOrigin], ["Rule ID", txn.ruleId],
  ];

  async function submit() {
    const values = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
    if (await save(txn, category, values, apply)) router.replace("/");
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.line}>
        <Text style={[styles.title, { flex: 1 }]}>{txn.counterparty || "Unknown counterparty"}</Text>
        <Amount txn={txn} />
      </View>
      <View style={detail.section}>
        {fields.map(([label, value]) => (
          <View key={label} style={styles.line}>
            <Text style={styles.muted}>{label}</Text>
            <Text selectable style={detail.value}>{value || "—"}</Text>
          </View>
        ))}
      </View>
      <View style={detail.section}>
        <Text style={detail.heading}>Category</Text>
        <View style={styles.wrap}>
          {categories.map((name) => (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={name}
              accessibilityState={{ selected: category === name }}
              onPress={() => setCategory(name)}
              style={[detail.option, category === name && detail.selected]}>
              <Text style={{ color: category === name ? "white" : colors.ink }}>{name}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={detail.heading}>Tags</Text>
        <TextInput accessibilityLabel="Tags, separated by commas" value={tags} onChangeText={setTags}
          placeholder="reading, gift" placeholderTextColor={colors.muted} style={detail.input} />
        <Text style={styles.muted}>Separate tags with commas.</Text>
        <View style={styles.line}>
          <Text style={detail.bold}>Apply to this merchant</Text>
          <Switch accessibilityLabel="Apply to this merchant" value={apply} onValueChange={setApply}
            disabled={!txn.counterparty.trim() || busy} />
        </View>
        {apply && <Text style={styles.muted}>Use {category} for past and future transactions with {txn.counterparty}.</Text>}
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Save changes" onPress={submit}
          disabled={busy} style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}>
          <Text style={styles.buttonText}>{busy ? "Saving…" : "Save changes"}</Text>
        </Pressable>
      </View>
      <Evidence txn={txn} />
    </ScrollView>
  );
}

export default function TransactionDetail() {
  const focused = useIsFocused();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snapshot, busy, error } = useStore();
  if (!focused) return null;
  const txn = snapshot?.transactions.find((row) => row.id === id);
  if (!txn) return <Text style={styles.content}>{busy ? "Loading…" : error || "Transaction unavailable"}</Text>;
  return <Editor key={txn.id} txn={txn} />;
}

const detail = StyleSheet.create({
  section: { paddingVertical: 20, marginTop: 16, borderTopWidth: 1, borderColor: colors.border, gap: 14 },
  heading: { fontSize: 18, color: colors.ink, fontWeight: "600" },
  bold: { fontWeight: "700", color: colors.ink },
  value: { flex: 1, textAlign: "right", color: colors.ink, fontWeight: "500" },
  option: { borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.green, borderColor: colors.green },
  input: { padding: 14, color: colors.ink, borderWidth: 1, borderColor: colors.border, borderRadius: 10 },
});
