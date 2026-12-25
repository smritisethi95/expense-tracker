import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { budgetProgress } from "../domain/budgets";
import { toPaise } from "../domain/money";
import { Bar, MonthSwitcher, rupees, ui, useMonth } from "../features/monthView";
import { useStore } from "../features/useStore";

type Progress = ReturnType<typeof budgetProgress>[number];

function BudgetRow({ row, month }: { row: Progress; month: string }) {
  const { busy, saveBudget } = useStore();
  const { category, limitPaise, spentPaise, percentUsed, remainingPaise } = row;
  const [input, setInput] = useState(limitPaise ? String(limitPaise / 100) : "");
  const [invalid, setInvalid] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit() {
    const paise = toPaise("INR " + input.trim());
    if (paise === null || paise <= 0) {
      setInvalid(true);
      return;
    }
    setSaved(await saveBudget({ month, category, limitPaise: paise }));
  }

  const balance = remainingPaise < 0
    ? `${rupees(-remainingPaise)} over budget`
    : `${rupees(remainingPaise)} left`;
  return (
    <View style={ui.item}>
      <View style={ui.row}>
        <Text style={ui.label}>{category}</Text>
        <Text style={ui.muted}>{rupees(spentPaise)} spent</Text>
      </View>
      <View style={ui.row}>
        <View style={[ui.row, local.inputBox]}>
          <Text style={ui.label}>₹</Text>
          <TextInput accessibilityLabel={`${category} monthly limit in rupees`}
            keyboardType="decimal-pad" value={input} placeholder="Set limit"
            placeholderTextColor="#54646b" style={local.input}
            onChangeText={(value) => {
              setInput(value);
              setInvalid(false);
              setSaved(false);
            }}
            editable={!busy} onSubmitEditing={submit} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Save ${category} budget`}
          onPress={submit} disabled={busy}
          style={({ pressed }) => [local.button, (pressed || busy) && { opacity: 0.6 }]}>
          <Text style={local.action}>{saved ? "Saved" : "Save"}</Text>
        </Pressable>
      </View>
      {invalid && <Text accessibilityRole="alert" style={local.error}>Enter a positive amount with up to two decimal places.</Text>}
      <Bar percent={percentUsed} />
      <Text accessibilityLiveRegion="polite" style={remainingPaise < 0 && limitPaise ? local.error : ui.muted}>
        {limitPaise ? `${percentUsed}% used, ${balance}` : "No limit set"}
      </Text>
    </View>
  );
}

export default function Budgets() {
  const { snapshot, error } = useStore();
  const { month, select } = useMonth();
  if (!snapshot) return <Text style={ui.content}>{error || "Loading…"}</Text>;
  const rows = budgetProgress(snapshot.transactions, snapshot.budgets, month);
  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}
      keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <MonthSwitcher month={month} select={select} />
      {!!error && <Text accessibilityRole="alert" style={local.error}>{error}</Text>}
      {rows.map((row) => (
        <BudgetRow key={month + row.category} row={row} month={month} />
      ))}
    </ScrollView>
  );
}

const local = StyleSheet.create({
  inputBox: { flex: 1, paddingHorizontal: 12, borderWidth: 1, borderRadius: 10, borderColor: "#a5b7b2" },
  input: { flex: 1, minHeight: 46, fontSize: 16, color: "#192e32" },
  button: { padding: 14, borderRadius: 10, minWidth: 86, backgroundColor: "#10665a", alignItems: "center" },
  action: { fontWeight: "600", color: "white" },
  error: { color: "#a33f26" },
});
