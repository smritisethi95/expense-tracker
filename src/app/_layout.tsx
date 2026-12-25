import { Tabs, router } from "expo-router";
import { Pressable, Text } from "react-native";
import { StoreProvider } from "../features/useStore";

export default function RootLayout() {
  return (
    <StoreProvider>
    <Tabs screenOptions={{ tabBarIconStyle: { display: "none" } }}>
      <Tabs.Screen name="index" options={{ title: "Transactions" }} />
      <Tabs.Screen name="insights" options={{ title: "Insights" }} />
      <Tabs.Screen name="budgets" options={{ title: "Budgets" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
      <Tabs.Screen name="transaction/[id]" options={{
        href: null,
        title: "Transaction details",
        headerLeft: () => (
          <Pressable accessibilityRole="button" accessibilityLabel="Back to transactions"
            onPress={() => router.replace("/")} style={{ padding: 12 }}>
            <Text style={{ color: "#11685d" }}>‹ Back</Text>
          </Pressable>
        ),
      }} />
    </Tabs>
    </StoreProvider>
  );
}
