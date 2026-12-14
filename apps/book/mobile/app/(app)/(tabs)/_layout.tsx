import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Animated, Pressable, View, type LayoutChangeEvent } from "react-native";
import { Tabs } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Home, BookOpen, BadgePercent, Settings } from "lucide-react-native";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

const items = [
  { name: "home", title: "Home", icon: Home },
  { name: "apps", title: "Books", icon: BookOpen },
  { name: "orders", title: "Plans", icon: BadgePercent },
  { name: "settings", title: "Settings", icon: Settings },
] as const;

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

function AnimatedTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { colors } = useTheme();
  const [barWidth, setBarWidth] = useState(0);
  const activeName = state.routes[state.index]?.name;
  const activeIndex = Math.max(0, items.findIndex((item) => item.name === activeName));
  const [position] = useState(() => new Animated.Value(0));
  const [iconScales] = useState(() => items.map(() => new Animated.Value(1)));
  const didMeasure = useRef(false);
  const slotWidth = barWidth > 0 ? (barWidth - 8) / items.length : 0;

  useEffect(() => {
    if (!slotWidth) return;
    const toValue = activeIndex * slotWidth;
    if (!didMeasure.current) {
      position.setValue(toValue);
      didMeasure.current = true;
    } else {
      Animated.spring(position, {
        toValue,
        damping: 17,
        stiffness: 210,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
    }
    const scale = iconScales[activeIndex]!;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.18, duration: 130, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, damping: 13, stiffness: 240, useNativeDriver: true }),
    ]).start();
    return () => {
      position.stopAnimation();
      scale.stopAnimation();
      scale.setValue(1);
    };
  }, [activeIndex, slotWidth, position, iconScales]);

  const onLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (Math.abs(width - barWidth) > 1) setBarWidth(width);
  };

  return (
    <SafeAreaView edges={["bottom"]} style={{ backgroundColor: colors.bg }}>
      <View
        onLayout={onLayout}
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
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 4,
              top: 4,
              bottom: 4,
              width: slotWidth,
              borderRadius: 31,
              backgroundColor: colors.accent,
              transform: [{ translateX: position }],
            }}
          />
        )}
        {items.map((item, index) => {
          const route = state.routes.find((value) => value.name === item.name);
          const focused = activeIndex === index;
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
                opacity: pressed ? 0.72 : 1,
              })}
            >
              {item.name === "orders" ? (
                <Animated.View
                  style={{
                    alignItems: "center",
                    marginTop: 0,
                    transform: [{ scale: iconScales[index]! }],
                  }}
                >
                  <View
                    style={{
                      width: 60,
                      height: 6,
                      borderBottomLeftRadius: 6,
                      borderBottomRightRadius: 6,
                      backgroundColor: "#9F9F9F",
                      borderTopWidth: 2,
                      borderTopColor: "#D6D6D6",
                    }}
                  />
                  <View
                    style={{
                      width: 50,
                      height: 48,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: colors.accent,
                      shadowColor: colors.ink,
                      shadowOpacity: focused ? 0.22 : 0.1,
                      shadowRadius: 4,
                      elevation: focused ? 5 : 2,
                    }}
                  >
                    <Text
                      medium
                      style={{
                        color: colors.onAccent,
                        fontFamily: "serif",
                        fontSize: 14,
                        letterSpacing: -1,
                        transform: [{ scaleX: 0.78 }],
                        marginBottom: 2,
                      }}
                    >
                      PLANS
                    </Text>
                    <View
                      style={{
                        position: "absolute",
                        bottom: 0,
                        width: 0,
                        height: 0,
                        borderLeftWidth: 25,
                        borderRightWidth: 25,
                        borderBottomWidth: 7,
                        borderLeftColor: "transparent",
                        borderRightColor: "transparent",
                        borderBottomColor: colors.surface,
                      }}
                    />
                  </View>
                </Animated.View>
              ) : (
                <>
                  <Animated.View style={{ transform: [{ scale: iconScales[index]! }] }}>
                    <Icon
                      color={focused ? colors.onAccent : colors.body}
                      size={25}
                      strokeWidth={focused ? 2.2 : 1.8}
                    />
                  </Animated.View>
                  <Text
                    size="caption"
                    medium={focused}
                    numberOfLines={1}
                    style={{ color: focused ? colors.onAccent : colors.body, fontSize: 11 }}
                  >
                    {item.title}
                  </Text>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: "fade" }}
      tabBar={(props) => <AnimatedTabBar {...props} />}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="apps" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="payments" options={{ href: null }} />
    </Tabs>
  );
}
