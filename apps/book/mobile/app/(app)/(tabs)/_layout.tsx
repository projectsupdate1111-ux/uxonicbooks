import { useEffect, useState } from "react";
import { Tabs } from "expo-router";
import { Animated, Easing, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Home, LayoutGrid } from "lucide-react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

const items = [
  { name: "home", title: "Home", icon: Home },
  { name: "apps", title: "Books", icon: LayoutGrid },
] as const;

function PlansTag({ focused }: { focused: boolean }) {
  const [motion] = useState(() => new Animated.Value(0));
  const [shine] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(motion, { toValue: 1, duration: 2100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(motion, { toValue: 0, duration: 2100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const shineAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(shine, { toValue: 1, duration: 1850, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(1750),
        Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    floatAnimation.start();
    shineAnimation.start();
    return () => {
      floatAnimation.stop();
      shineAnimation.stop();
    };
  }, [motion, shine]);
  return (
    <Animated.View style={{ width: 62, height: 62, alignItems: "center", shadowColor: "#B9DD00", shadowOpacity: focused ? 0.52 : 0.32, shadowRadius: focused ? 12 : 8, shadowOffset: { width: 0, height: 2 }, elevation: focused ? 7 : 4, transform: [{ rotate: motion.interpolate({ inputRange: [0, 1], outputRange: ["-2.5deg", "2.5deg"] }) }, { translateY: motion.interpolate({ inputRange: [0, 1], outputRange: [-2, 2] }) }, { scale: motion.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) }] }}>
      <Svg width={58} height={60} viewBox="0 0 58 60">
        <Path d="M8 6 H50 V56 L29 49 L8 56 Z" fill="#E6FF57" />
      </Svg>
      <View style={{ position: "absolute", top: 2, width: 52, height: 5, backgroundColor: "#8F9292", borderRadius: 3 }} />
      <View pointerEvents="none" style={{ position: "absolute", top: 12, left: 9, width: 40, height: 35, overflow: "hidden" }}>
        <Animated.View style={{ width: 12, height: 48, backgroundColor: "#FFFFFF88", transform: [{ rotate: "20deg" }, { translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-20, 58] }) }] }} />
      </View>
      <View style={{ position: "absolute", top: 18, alignItems: "center" }}>
        <Text medium style={{ color: "#111114", fontSize: 17, lineHeight: 20, letterSpacing: -1 }}>UX+</Text>
        <Text medium style={{ color: "#111114", fontSize: 8, lineHeight: 10, letterSpacing: 1 }}>PLANS</Text>
      </View>
    </Animated.View>
  );
}

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, emitter, navigateToTab }) => (
        <SafeAreaView edges={["bottom"]} style={{ backgroundColor: colors.surface }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              minHeight: 64,
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderColor: colors.border,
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
                    minHeight: 64,
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                    opacity: pressed ? 0.72 : 1,
                  })}
                >
                  <Icon
                    color={focused ? colors.violet : colors.body}
                    size={24}
                    strokeWidth={focused ? 2.2 : 1.8}
                  />
                  <Text
                    size="caption"
                    medium={focused}
                    numberOfLines={1}
                    style={{ color: focused ? colors.text : colors.muted, fontSize: 11 }}
                  >
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
            {(() => {
              const route = state.routes.find((value) => value.name === "plans");
              const focused = state.routes[state.index]?.name === "plans";
              return (
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel="UXONIC Plus plans"
                  accessibilityState={{ selected: focused }}
                  onPress={() => {
                    if (!route) return;
                    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                    if (!event.defaultPrevented) navigateToTab(route.key);
                  }}
                  style={({ pressed }) => ({ flex: 1, minHeight: 64, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.75 : 1 })}
                >
                  <PlansTag focused={focused} />
                </Pressable>
              );
            })()}
          </View>
        </SafeAreaView>
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="apps" />
      <Tabs.Screen name="orders" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="payments" options={{ href: null }} />
      <Tabs.Screen name="plans" />
    </Tabs>
  );
}
