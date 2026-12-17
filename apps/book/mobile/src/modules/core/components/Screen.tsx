import { useState, type PropsWithChildren } from "react";
import {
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
  hideHeader = false,
  backgroundColor,
}: PropsWithChildren<{
  title: string;
  back?: boolean;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  hideTitle?: boolean;
  compact?: boolean;
  dashboardHeader?: boolean;
  hideHeader?: boolean;
  backgroundColor?: string;
}>) {
  const { colors, editorial } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const shell = useShell();
  const workspace = useWorkspacesContext();
  const [busy, setBusy] = useState(false);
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
      {dashboardHeader && editorial ? (
        <View style={{ gap: 18, paddingTop: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><ChevronLeft color={colors.text} size={21} /></Pressable>
              <Text medium style={{ fontSize: 13, color: colors.body }}>{title} workspace</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push("/(app)/notifications")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Bell color={colors.text} size={19} /></Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push("/(app)/profile")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><UserRound color={colors.onAccent} size={18} /></Pressable>
            </View>
          </View>
          <View><Text medium style={{ fontSize: 35, lineHeight: 39, letterSpacing: -1.5 }}>Your</Text><Text medium style={{ fontSize: 35, lineHeight: 39, letterSpacing: -1.5 }}>Dashboard</Text></View>
        </View>
      ) : dashboardHeader ? (
        <View style={{ minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", overflow: "hidden" }}>
          {!editorial && <View pointerEvents="none" style={{ position: "absolute", width: 150, height: 150, right: -35, top: -105, borderRadius: 75, borderWidth: 2, borderColor: colors.accent, opacity: 0.5 }} />}
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0, gap: 5 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
              <ChevronLeft color={colors.text} size={22} />
            </Pressable>
            <Text accessibilityRole="header" medium numberOfLines={1} style={{ fontSize: editorial ? 23 : 21, lineHeight: 29, flexShrink: 1 }}>{title}</Text>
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
              borderRadius: editorial ? 22 : 20,
              backgroundColor: colors.surface,
              borderWidth: editorial ? 0 : 1,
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
      style={{ flex: 1, backgroundColor: backgroundColor ?? colors.bg }}
    >
      {!backgroundColor && !editorial && <View pointerEvents="none" style={{ position: "absolute", top: -75, right: -55, width: 230, height: 230, borderRadius: 115, backgroundColor: colors.accent, opacity: 0.12 }} />}
      {!backgroundColor && !editorial && <View pointerEvents="none" style={{ position: "absolute", top: -92, right: -80, width: 265, height: 265, borderRadius: 133, borderWidth: 2, borderColor: colors.accent, opacity: 0.38 }} />}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: editorial ? 20 : compact ? 20 : 24, paddingBottom: 40, gap: editorial ? 18 : compact ? 16 : 24 }}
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
            {!hideHeader && header}
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>
            {!hideHeader && <View style={{ padding: 16 }}>{header}</View>}
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
