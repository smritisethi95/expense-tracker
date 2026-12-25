import { ScrollView, Text, View } from "react-native";
import { monthSummary, shiftMonth } from "../domain/insights";
import { Bar, monthLabel, MonthSwitcher, rupees, ui, useMonth } from "../features/monthView";
import { useStore } from "../features/useStore";

export default function Insights() {
  const { snapshot, error } = useStore();
  const { month, select } = useMonth();
  if (!snapshot) return <Text style={ui.content}>{error || "Loading…"}</Text>;

  const { byCategory, topMerchants, totalPaise, changePaise } =
    monthSummary(snapshot.transactions, month);
  const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const previous = monthLabel(shiftMonth(month, -1)).split(" ")[0];
  const change = changePaise === 0
    ? "unchanged"
    : `${changePaise > 0 ? "up" : "down"} ${rupees(Math.abs(changePaise))}`;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={ui.content}>
      <MonthSwitcher month={month} select={select} />
      <View style={{ backgroundColor: "#104d46", padding: 22, gap: 8, borderRadius: 18 }}>
        <Text style={{ color: "white", fontWeight: "700", fontSize: 27 }}>
          {rupees(totalPaise)} spent, <Text style={{ fontSize: 17, fontWeight: "500", color: "#d4f4ea" }}>
            {change} from {previous}
          </Text>
        </Text>
      </View>
      <Text style={ui.heading}>By category</Text>
      {!categories.length && <Text style={ui.muted}>No debits this month.</Text>}
      {categories.map(([category, paise]) => (
        <View key={category} style={{ gap: 8 }}>
          <View style={ui.row}>
            <Text style={ui.label}>{category}</Text>
            <Text style={ui.label}>{rupees(paise)}</Text>
          </View>
          <Bar percent={100 * paise / totalPaise} />
        </View>
      ))}
      <Text style={ui.heading}>Top merchants</Text>
      {!topMerchants.length && <Text style={ui.muted}>No merchant spending this month.</Text>}
      {topMerchants.map(({ merchant, amountPaise }) => (
        <View key={merchant} style={[ui.row, ui.item]}>
          <Text style={ui.label}>{merchant}</Text>
          <Text style={ui.label}>{rupees(amountPaise)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
