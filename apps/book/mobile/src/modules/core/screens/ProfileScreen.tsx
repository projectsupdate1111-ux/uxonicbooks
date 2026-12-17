import { useState } from "react";
import Constants from "expo-constants";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  ArrowLeft, Bell, ChevronDown, ChevronRight, CreditCard, FileText,
  Headphones, LogOut, MoreVertical, ReceiptText, Settings, ShieldCheck,
  UserRound, Users, Wallet, type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { useTheme } from "@/theme/ThemeProvider";
import { friendlyError } from "@/lib/errors";
import { ErrorState, Skeleton, Text, useToast } from "@/components/ui";
import { useProfile, signOut } from "../api";
import { MyProfileSettings } from "./WorkspaceSettingsScreen";

export function ProfileScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const profile = useProfile(session?.user.id);
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const [showEdit, setShowEdit] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const metadata = session?.user.user_metadata;
  const name = profile.data?.full_name ||
    (typeof metadata?.full_name === "string" ? metadata.full_name : "Your profile");
  const contact = profile.data?.phone || profile.data?.email || session?.user.email || "";
  const plan = org.access.subscription.plan_name || "UXONIC Books";
  const go = (path: Parameters<typeof router.push>[0]) => router.push(path);
  const openWebsite = (url: string) => {
    void Linking.openURL(url).catch(() => toast("Unable to open website link"));
  };
  const logOut = () => {
    setLoggingOut(true);
    void signOut().catch((error) => {
      toast(friendlyError(error));
      setLoggingOut(false);
    });
  };
  const quickItems: { label: string; icon: LucideIcon; onPress: () => void }[] = [
    { label: "My\nProfile", icon: UserRound, onPress: () => setShowEdit((value) => !value) },
    { label: "Payment", icon: Wallet, onPress: () => go("/(app)/(tabs)/payments") },
    { label: "Invoice", icon: ReceiptText, onPress: () => go("/(app)/billing/invoices") },
    { label: "My\nPlan", icon: CreditCard, onPress: () => go("/(app)/subscription") },
  ];
  const menuItems: { label: string; icon: LucideIcon; onPress: () => void }[] = [
    { label: "Account settings", icon: Settings, onPress: () => go("/(app)/settings") },
    { label: "Team members", icon: Users, onPress: () => go("/(app)/members") },
    { label: "Billing history", icon: FileText, onPress: () => go("/(app)/subscription") },
    { label: "Notifications", icon: Bell, onPress: () => go("/(app)/notifications") },
    { label: "Help & support", icon: Headphones, onPress: () => go("/(app)/support") },
    { label: "Terms & Conditions", icon: FileText, onPress: () => openWebsite("https://www.uxonicdigital.com/terms/") },
    { label: "Privacy Policy", icon: ShieldCheck, onPress: () => openWebsite("https://www.uxonicdigital.com/privacy/") },
    { label: "Log out", icon: LogOut, onPress: logOut },
  ];

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 42 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: colors.surface2, minHeight: 164, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={{ width: 36, height: 36, justifyContent: "center" }}>
              <ArrowLeft color={colors.text} size={24} strokeWidth={2} />
            </Pressable>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Help" onPress={() => go("/(app)/support")} style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 6 }}>
                <Text medium style={{ color: colors.violet, fontSize: 13 }}>Help</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="More settings" onPress={() => go("/(app)/settings")} style={{ padding: 5 }}>
                <MoreVertical color={colors.text} size={22} />
              </Pressable>
            </View>
          </View>
          <View style={{ gap: 2 }}>
            <Text medium style={{ color: colors.text, fontSize: 23, lineHeight: 32 }} numberOfLines={1}>{name}</Text>
            <Text style={{ color: colors.body, fontSize: 14 }} numberOfLines={1}>{contact}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          {profile.isPending && <Skeleton />}
          {profile.isError && <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />}
          <Pressable accessibilityRole="button" accessibilityLabel="View subscription" onPress={() => go("/(app)/subscription")} style={({ pressed }) => ({ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 22, padding: 11, minHeight: 100, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
              <Text medium style={{ fontSize: 16, color: colors.text }}>UXONIC</Text>
              <View style={{ backgroundColor: colors.accent, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 2 }}><Text medium style={{ fontSize: 9, color: colors.onAccent }}>BOOKS</Text></View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text medium style={{ fontSize: 15, lineHeight: 19 }} numberOfLines={2}>{plan} for your business</Text>
                <Text tone="muted" style={{ fontSize: 11, marginTop: 2 }}>Manage your plan and benefits</Text>
              </View>
              <ChevronDown color={colors.muted} size={20} />
            </View>
          </Pressable>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {quickItems.map(({ label, icon: Icon, onPress }) => (
              <Pressable key={label} accessibilityRole="button" accessibilityLabel={label.replace("\n", " ")} onPress={onPress} style={({ pressed }) => ({ flex: 1, minWidth: 0, height: 82, borderRadius: 21, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 10, alignItems: "flex-start", justifyContent: "space-between", opacity: pressed ? 0.65 : 1 })}>
                <View style={{ height: 24, justifyContent: "flex-start" }}><Icon color={colors.text} size={22} strokeWidth={1.8} /></View>
                <View style={{ height: 30, justifyContent: "flex-end" }}>
                  <Text medium numberOfLines={2} style={{ color: colors.body, fontSize: 11, lineHeight: 15 }}>{label}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          {showEdit && <MyProfileSettings />}
          <View style={{ borderColor: colors.border, borderWidth: 1, borderRadius: 22, paddingHorizontal: 14, overflow: "hidden" }}>
            {menuItems.map(({ label, icon: Icon, onPress }, index) => (
              <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={label === "Log out" && loggingOut} onPress={onPress} style={({ pressed }) => ({ minHeight: 50, flexDirection: "row", alignItems: "center", gap: 15, borderBottomWidth: index === menuItems.length - 1 ? 0 : 1, borderBottomColor: colors.border, opacity: pressed || (label === "Log out" && loggingOut) ? 0.65 : 1 })}>
                <Icon color={colors.text} size={21} strokeWidth={1.8} />
                <Text style={{ flex: 1, color: colors.body, fontSize: 14 }} numberOfLines={1}>{label === "Log out" && loggingOut ? "Logging out..." : label}</Text>
                <ChevronRight color={colors.muted} size={18} />
              </Pressable>
            ))}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Delete account" onPress={() => go("/(app)/delete-account")} style={({ pressed }) => ({ alignSelf: "center", minHeight: 44, justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
            <Text medium style={{ color: colors.danger }}>Delete account</Text>
          </Pressable>
          <View style={{ alignItems: "center", gap: 3, paddingTop: 4 }}>
            <Text tone="muted" style={{ fontSize: 12 }}>App version {Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? "1.0.0"}</Text>
            <Text tone="muted" style={{ fontSize: 12 }}>UXONIC Books · Designed by UXONIC</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
