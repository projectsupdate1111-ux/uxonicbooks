import { Tabs } from "expo-router";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Home, BookOpen, ShoppingCart, Settings } from "lucide-react-native";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

const items = [
  { name: "home", title: "Home", icon: Home },
  { name: "apps", title: "Books", icon: BookOpen },
  { name: "orders", title: "Orders", icon: ShoppingCart },
  { name: "settings", title: "Settings", icon: Settings },
] as const;

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, emitter, navigateToTab }) => (
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: colors.bg }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "stretch",
              marginHorizontal: 10,
              marginTop: 5,
              marginBottom: 4,
              padding: 4,
              minHeight: 67,
              borderRadius: 36,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: colors.ink,
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.08,
              shadowRadius: 10,
              elevation: 6,
            }}
          >
            {items.map((item) => {
              const route = state.routes.find((value) => value.name === item.name);
              const focused = state.routes[state.index]?.name === item.name;
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.name}
                  accessibilityRole="tab"
                  accessibilityLabel={item.title}
                  accessibilityState={{ selected: focused }}
                  onPress={() => {
                    if (!route) return;
                    const event = emitter.emit({
                      type: "tabPress",
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!event.defaultPrevented) navigateToTab(route.key);
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    minHeight: 58,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 3,
                    borderRadius: 31,
                    backgroundColor: focused ? colors.surface2 : "transparent",
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Icon
                    color={focused ? colors.text : colors.body}
                    size={25}
                    strokeWidth={focused ? 2.2 : 1.8}
                  />
                  <Text
                    size="caption"
                    medium={focused}
                    numberOfLines={1}
                    style={{ color: focused ? colors.text : colors.body, fontSize: 11 }}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="apps" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="payments" options={{ href: null }} />
    </Tabs>
  );
}