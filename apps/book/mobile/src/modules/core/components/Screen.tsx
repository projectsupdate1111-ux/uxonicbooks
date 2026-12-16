import { useEffect, useState, type PropsWithChildren } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { Bell, ChevronLeft, Menu, UserRound } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { useWorkspacesContext } from "@/lib/org";
import { queryClient } from "@/lib/query";
import { Button, Card, Text } from "@/components/ui";
import { useShell } from "./NavigationShell";
import { BrandLogo } from "./BrandLogo";
export function Screen({
  title,
  children,
  back = false,
  scroll = true,
  refreshing = false,
  onRefresh,
  hideTitle = false,
  compact = false,
  dashboardHeader = false,
}: PropsWithChildren<{
  title: string;
  back?: boolean;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  hideTitle?: boolean;
  compact?: boolean;
  dashboardHeader?: boolean;
}>) {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const shell = useShell();
  const workspace = useWorkspacesContext();
  const [busy, setBusy] = useState(false);
  const [entrance] = useState(() => new Animated.Value(0));
  const pattern = [...title].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 3;
  useEffect(() => {
    const motion = Animated.timing(entrance, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    motion.start();
    return () => motion.stop();
  }, [entrance]);
  const entranceStyle = {
    opacity: entrance,
    transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
  };
  const refresh =
    onRefresh ??
    (shell
      ? () => {
          setBusy(true);
          void queryClient.invalidateQueries().finally(() => setBusy(false));
        }
      : undefined);
  const header = (
    <View style={{ gap: 14 }}>
      {dashboardHeader ? (
        <View style={{ minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", overflow: "hidden" }}>
          <View pointerEvents="none" style={{ position: "absolute", width: 150, height: 150, right: -35, top: -105, borderRadius: 75, borderWidth: 2, borderColor: colors.accent, opacity: 0.5 }} />
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0, gap: 5 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
              <ChevronLeft color={colors.text} size={22} />
            </Pressable>
            <Text accessibilityRole="header" medium numberOfLines={1} style={{ fontSize: 21, lineHeight: 28, flexShrink: 1 }}>{title}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push("/(app)/notifications")} style={{ width: 38, height: 38, alignItems: "center", justifyContent: "center" }}><Bell color={colors.text} size={20} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push("/(app)/profile")} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><UserRound color={colors.onAccent} size={19} /></Pressable>
          </View>
        </View>
      ) : back ? (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: 44,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace("/(app)/(tabs)/home")
            }
            style={({ pressed }) => ({
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <ChevronLeft color={colors.text} size={20} />
          </Pressable>
          <Text
            accessibilityRole="header"
            size="title"
            medium
            numberOfLines={1}
            style={{ flex: 1, textAlign: "center", marginHorizontal: 8 }}
          >
            {title}
          </Text>
          <View style={{ width: 40 }} />
        </View>
      ) : (
        <>
          {shell && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open menu"
                onPress={shell.openDrawer}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Menu color={colors.text} size={22} />
              </Pressable>
              <BrandLogo />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Notifications"
                  onPress={() => router.push("/(app)/notifications")}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bell color={colors.text} size={21} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Profile"
                  onPress={() => router.push("/(app)/profile")}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: colors.surface2,
                    borderWidth: 1.5,
                    borderColor: colors.accent,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <UserRound color={colors.text} size={17} />
                </Pressable>
              </View>
            </View>
          )}
          {!hideTitle && (
            <Text accessibilityRole="header" size="heading" medium>
              {title}
            </Text>
          )}
        </>
      )}
      {shell && workspace.access.data && !workspace.access.data.writable && (
        <Card>
          <Text medium>Workspace is read-only</Text>
          {pathname !== "/subscription" && (
            <Button
              title="Renew your plan"
              onPress={() => router.push("/(app)/subscription")}
            />
          )}
        </Card>
      )}
    </View>
  );
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <View pointerEvents="none" style={{ position: "absolute", top: -75, right: -55, width: 230, height: 230, borderRadius: 115, backgroundColor: colors.accent, opacity: 0.1 }} />
      {pattern === 0 ? (
        <View pointerEvents="none" style={{ position: "absolute", top: -106, right: -76, width: 270, height: 270, borderRadius: 135, borderWidth: 2, borderColor: colors.accent, opacity: 0.45 }} />
      ) : pattern === 1 ? (
        <View pointerEvents="none" style={{ position: "absolute", top: 25, right: 20, flexDirection: "row", gap: 8, transform: [{ rotate: "-25deg" }], opacity: 0.28 }}>
          {[70, 105, 82, 120].map((height) => <View key={height} style={{ width: 12, height, borderRadius: 8, backgroundColor: colors.accent }} />)}
        </View>
      ) : (
        <View pointerEvents="none" style={{ position: "absolute", top: 20, right: 17, width: 108, flexDirection: "row", flexWrap: "wrap", gap: 12, opacity: 0.42 }}>
          {Array.from({ length: 16 }, (_, index) => <View key={index} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />)}
        </View>
      )}
      <View pointerEvents="none" style={{ position: "absolute", bottom: 38, left: -125, width: 250, height: 250, borderRadius: 125, borderWidth: 2, borderColor: colors.accent, opacity: 0.24 }} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: compact ? 20 : 24, paddingBottom: 40 }}
            refreshControl={
              refresh ? (
                <RefreshControl
                  refreshing={refreshing || busy}
                  onRefresh={refresh}
                  tintColor={colors.text}
                />
              ) : undefined
            }
          >
            <Animated.View style={[{ gap: compact ? 16 : 24 }, entranceStyle]}>
              {header}
              {children}
            </Animated.View>
          </ScrollView>
        ) : (
          <Animated.View style={[{ flex: 1 }, entranceStyle]}>
            <View style={{ padding: 16 }}>{header}</View>
            {children}
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
