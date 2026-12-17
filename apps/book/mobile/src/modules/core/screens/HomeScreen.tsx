import { useState } from "react";
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Svg, { Defs, Path, Rect, Circle, G, LinearGradient, Stop, Text as SvgText } from "react-native-svg";
import {
  ArrowRight, BarChart3, Bell, BriefcaseBusiness, ChevronDown, CreditCard,
  FilePlus2, Gift, LayoutGrid, Menu, Package, Search, Sparkles, TrendingUp,
  UserRound, UserRoundCheck, Users, Wallet, CircleDollarSign, FileText,
  Boxes, ChartNoAxesCombined, CalendarDays, BadgeCheck, type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { daysRemaining, type ModuleKey } from "@/lib/access";
import { moduleHref } from "@/lib/navigation";
import { formatLabel, formatNumber } from "@/lib/format";
import { useTheme } from "@/theme/ThemeProvider";
import { EmptyState, ErrorState, Text } from "@/components/ui";
import { useOverview, useProfile, useSubscription } from "../api";
import { useShell } from "../components/NavigationShell";

type DashboardItem = {
  title: string;
  visuals: [LucideIcon, LucideIcon, LucideIcon, LucideIcon];
  tint: string;
  href: Parameters<ReturnType<typeof useRouter>["push"]>[0];
  module?: ModuleKey;
  metricIndex?: number;
};

const categoryItems: { title: string; icon: LucideIcon; module?: ModuleKey }[] = [
  { title: "All", icon: LayoutGrid },
  { title: "CRM", icon: Users, module: "crm" },
  { title: "Billing", icon: CreditCard, module: "billing" },
  { title: "Inventory", icon: Package, module: "erp" },
  { title: "HR", icon: UserRoundCheck, module: "hr" },
];

const dashboardItems: DashboardItem[] = [
  { title: "Leads & CRM", visuals: [Users, UserRound, ChartNoAxesCombined, BadgeCheck], tint: "#F8FBF9", href: "/(app)/crm", module: "crm", metricIndex: 0 },
  { title: "Billing", visuals: [FileText, CircleDollarSign, CreditCard, BarChart3], tint: "#E6FF57", href: "/(app)/billing", module: "billing", metricIndex: 0 },
  { title: "Inventory", visuals: [Package, Boxes, TrendingUp, BadgeCheck], tint: "#B8C3B7", href: "/(app)/erp", module: "erp", metricIndex: 1 },
  { title: "Team & HR", visuals: [UserRoundCheck, Users, CalendarDays, BadgeCheck], tint: "#F8FBF9", href: "/(app)/hr", module: "hr", metricIndex: 1 },
  { title: "Reports", visuals: [BarChart3, ChartNoAxesCombined, FileText, TrendingUp], tint: "#B8C3B7", href: "/(app)/billing/reports" },
  { title: "Plans", visuals: [Sparkles, Gift, BadgeCheck, CreditCard], tint: "#E6FF57", href: "/(app)/subscription" },
];

function DashboardCard({ item }: { item: DashboardItem }) {
  const org = useOrg();
  const router = useRouter();
  const { colors, mode } = useTheme();
  const query = useOverview(org.org.id, item.module ?? "billing", Boolean(item.module && org.hasModule(item.module)));
  const metric = query.data?.[item.metricIndex ?? 0] ?? query.data?.[0];
  const Icon = item.visuals[0];
  const light = mode === "light";
  const textColor = light ? "#17231B" : colors.text;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.title} onPress={() => router.push(item.href)}
      style={({ pressed }) => ({ width: "48.3%", minHeight: 138, backgroundColor: light ? item.tint : colors.surface2, borderRadius: 24, padding: 14, justifyContent: "space-between", transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ flexDirection: "row", alignItems: "center", minHeight: 35, gap: 8 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: light && item.tint === "#E6FF57" ? "#F8FBF9" : colors.accent, alignItems: "center", justifyContent: "center" }}><Icon color="#17231B" size={17} strokeWidth={1.8} /></View>
        <Text medium numberOfLines={2} style={{ flex: 1, fontSize: 11, lineHeight: 16, color: textColor }}>{item.title}</Text>
      </View>
      <View style={{ gap: 2, marginTop: 12 }}>
        <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: item.module ? 29 : 22, lineHeight: 35, letterSpacing: -1, color: textColor }}>{item.module ? (query.isPending ? "…" : query.isError ? "–" : metric ? formatNumber(metric.value) : "–") : item.title === "Reports" ? "Insights" : "UX+"}</Text>
        <Text numberOfLines={2} style={{ fontSize: 10, lineHeight: 14, minHeight: 28, color: light ? "#56655A" : colors.muted }}>{item.module ? (query.isError ? "Open to retry" : metric?.label ?? "Workspace overview") : item.title === "Reports" ? "Explore business reports" : "Explore plans & benefits"}</Text>
      </View>
    </Pressable>
  );
}

function GoldBackdrop({ dark, welcome = false }: { dark: boolean; welcome?: boolean }) {
  return (
    <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none" style={{ position: "absolute", top: 0, left: 0 }}>
      <Defs><LinearGradient id={welcome ? "welcomeGold" : "headerGold"} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={dark ? "#36301C" : "#FFE486"} />
        <Stop offset="0.5" stopColor={dark ? "#403923" : "#FFF2BD"} />
        <Stop offset="1" stopColor={dark ? "#302B1C" : "#FFE69B"} />
      </LinearGradient></Defs>
      <Rect width="400" height="220" fill={welcome ? "url(#welcomeGold)" : "url(#headerGold)"} />
      {[{ x: 15, y: 28 }, { x: 176, y: 11 }, { x: 340, y: 31 }, { x: 69, y: 187 }, { x: 284, y: 178 }].map(({ x, y }, i) => (
        <G key={i} opacity={dark ? 0.06 : 0.21}>
          {Array.from({ length: 8 }, (_, petal) => <Path key={petal} d={"M" + x + " " + (y - 5) + " q-5 -9 0 -16 q5 7 0 16"} fill="#FFFFFF" rotation={petal * 45} origin={x + ", " + y} />)}
          <Circle cx={x} cy={y} r={2} fill="#FFFFFF" />
        </G>
      ))}
    </Svg>
  );
}

export function HomeScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const profile = useProfile(session?.user.id);
  const subscription = useSubscription(org.org.id);
  const router = useRouter();
  const shell = useShell();
  const { width } = useWindowDimensions();
  const offerWidth = Math.min(300, width * 0.61);
  const { colors, mode } = useTheme();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const name = profile.data?.full_name ||
    (typeof session?.user.user_metadata.full_name === "string" ? session.user.user_metadata.full_name : "there");
  const current = subscription.data ?? org.access.subscription;
  const days = daysRemaining(current.status === "trialing" ? current.trial_ends_at : current.current_period_end);
  const visibleItems = dashboardItems.filter((item) =>
    (!item.module || org.hasModule(item.module)) &&
    (category === "All" || item.module === categoryItems.find((entry) => entry.title === category)?.module) &&
    item.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const heroBg = mode === "dark" ? "#333018" : "#FFE89A";
  const topBg = mode === "dark" ? "#1D2928" : "#E4F5F3";
  const offersBg = mode === "dark" ? "#5E4614" : "#FFDA52";

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: topBg }}>
      <ScrollView style={{ backgroundColor: colors.surface }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 34 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: topBg, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 17, alignItems: "center", gap: 4 }}>
          <Text medium style={{ color: mode === "dark" ? colors.accent : "#007D72", fontSize: 14 }}>Your business, all in one place ✦</Text>
          <Text tone="muted" style={{ fontSize: 12, textAlign: "center" }}>Stay on top of every part of your workspace</Text>
        </View>
        <View style={{ backgroundColor: heroBg, paddingHorizontal: 12, paddingTop: 9, paddingBottom: 0, gap: 9 }}>
          <GoldBackdrop dark={mode === "dark"} />
          <Svg pointerEvents="none" width="100%" height={5} viewBox="0 0 400 5" preserveAspectRatio="none" style={{ position: "absolute", top: -5, left: 0 }}><Path d={"M0 5 " + Array.from({ length: 40 }, (_, i) => `L${i * 10 + 5} 1 L${i * 10 + 10} 5`).join(" ") + " Z"} fill={heroBg} /></Svg>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>

            <View style={{ flex: 1 }}>
              <Text tone="body" style={{ fontSize: 12 }}>UXONIC Books</Text>
              <Text medium numberOfLines={1} style={{ fontSize: 28, lineHeight: 36, letterSpacing: -0.8 }} adjustsFontSizeToFit minimumFontScale={0.75}>{name}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push("/(app)/notifications")} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderRadius: 18 }}><Bell color={colors.text} size={19} /></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push("/(app)/profile")} style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, borderRadius: 18 }}><UserRound color={colors.text} size={20} /></Pressable>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Switch workspace" onPress={() => router.push("/workspace")} style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Text medium numberOfLines={1} style={{ fontSize: 14, maxWidth: width - 65 }}>{org.org.name}</Text><ChevronDown color={colors.text} size={15} />
          </Pressable>
          <View style={{ height: 48, borderRadius: 13, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, borderWidth: 1, borderColor: "#FFFFFF99", shadowColor: "#8A6617", shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}>
            <Search color={colors.body} size={21} />
            <TextInput accessibilityLabel="Search dashboard" placeholder="Search apps and tools" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} style={{ flex: 1, color: colors.text, fontSize: 15 }} />
            <Pressable accessibilityRole="button" accessibilityLabel="Open menu" onPress={shell?.openDrawer} style={{ width: 32, height: 30, borderLeftWidth: 1, borderLeftColor: colors.border, alignItems: "flex-end", justifyContent: "center" }}><Menu color={colors.body} size={20} /></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: width - 24, justifyContent: "space-between", gap: 12, paddingTop: 9 }}>
            {categoryItems.filter((item) => !item.module || org.hasModule(item.module)).map(({ title, icon: Icon }) => (
              <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={() => setCategory(title)} style={{ alignItems: "center", minWidth: 52, gap: 4, borderBottomWidth: 3, borderColor: category === title ? colors.text : "transparent", paddingBottom: 9 }}>
                <Icon color={colors.text} size={22} strokeWidth={category === title ? 2.2 : 1.7} />
                <Text medium={category === title} style={{ fontSize: 11 }}>{title}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View style={{ backgroundColor: mode === "dark" ? "#3C3320" : "#FFF5D2", paddingTop: 8, alignItems: "center", overflow: "hidden", borderTopWidth: 1, borderTopColor: "#D5BC7470" }}>
          <GoldBackdrop dark={mode === "dark"} welcome />
          <Sparkles color={mode === "dark" ? "#8E762F" : "#DCC27A"} size={63} style={{ position: "absolute", left: -27, top: 20 }} />
          <Sparkles color={mode === "dark" ? "#8E762F" : "#DCC27A"} size={63} style={{ position: "absolute", right: -27, top: 20 }} />
          <Svg width={Math.min(width - 40, 300)} height={90} viewBox="0 0 300 90" accessibilityLabel="Welcome">
            {Array.from("WELCOME").map((letter, index) => {
              const x = 45 + index * 35;
              const y = 43 + Math.pow(index - 3, 2) * 1.8;
              return <SvgText key={index} x={x} y={y} textAnchor="middle" rotation={(index - 3) * 7} origin={x + ", " + y} fill={mode === "dark" ? "#F1D69E" : "#916B38"} fontSize={30} fontFamily="serif" fontWeight="bold">{letter}</SvgText>;
            })}
          </Svg>
          <View style={{ alignSelf: "stretch", backgroundColor: offersBg, paddingTop: 12, paddingBottom: 12, gap: 5 }}>
            <View style={{ alignSelf: "center", backgroundColor: offersBg, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 23, paddingVertical: 5, marginTop: -25 }}>
              <Text medium style={{ color: colors.text, fontSize: 11, letterSpacing: 1 }}>FOR YOUR BUSINESS</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="View plans" onPress={() => router.push("/(app)/subscription")} style={({ pressed }) => ({ width: offerWidth, minHeight: 60, borderRadius: 15, backgroundColor: colors.surface, padding: 11, flexDirection: "row", gap: 10, alignItems: "center", opacity: pressed ? 0.75 : 1 })}>
                <View style={{ width: 37, height: 37, borderRadius: 12, backgroundColor: "#EFF8CD", alignItems: "center", justifyContent: "center" }}><Gift color="#23321B" size={25} /></View>
                <View style={{ flex: 1, gap: 2 }}><Text medium numberOfLines={1} style={{ fontSize: 13 }}>{current.status === "trialing" ? "Your free trial" : org.access.subscription.plan_name}</Text><Text tone="muted" style={{ fontSize: 10 }}>{current.status === "trialing" ? (days ?? 0) + " days remaining" : "View plan and benefits"}</Text></View><ArrowRight color={colors.body} size={17} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Create invoice" onPress={() => router.push(moduleHref("billing", "New invoice"))} style={({ pressed }) => ({ width: offerWidth, minHeight: 60, borderRadius: 15, backgroundColor: colors.surface, padding: 11, flexDirection: "row", gap: 10, alignItems: "center", opacity: pressed ? 0.75 : 1 })}>
                <View style={{ width: 37, height: 37, borderRadius: 12, backgroundColor: "#FFE9D6", alignItems: "center", justifyContent: "center" }}><FilePlus2 color="#6C3C17" size={25} /></View>
                <View style={{ flex: 1, gap: 2 }}><Text medium style={{ fontSize: 13 }}>Create an invoice</Text><Text tone="muted" style={{ fontSize: 10 }}>Bill faster with UXONIC Books</Text></View><ArrowRight color={colors.body} size={17} />
              </Pressable>
            </ScrollView>
          </View>
        </View>
        {subscription.isError && <View style={{ margin: 16 }}><ErrorState error={subscription.error} onRetry={() => void subscription.refetch()} /></View>}
        {!org.writable && <Pressable onPress={() => router.push("/(app)/subscription")} style={{ margin: 16, padding: 12, borderRadius: 14, backgroundColor: colors.surface2 }}><Text medium>Workspace is read-only · Renew your plan</Text></Pressable>}
        <View style={{ marginTop: 20, marginHorizontal: 12, paddingHorizontal: 16, paddingTop: 18, paddingBottom: 18, gap: 17, backgroundColor: mode === "dark" ? colors.surface : "#EAF0EC", borderRadius: 28, borderWidth: mode === "dark" ? 1 : 0, borderColor: colors.border }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", marginRight: 10 }}><ChartNoAxesCombined color="#17231B" size={21} /></View><View style={{ flex: 1, gap: 3 }}><Text medium style={{ fontSize: 20, letterSpacing: -0.6 }}>Business overview</Text><Text style={{ fontSize: 11, color: mode === "dark" ? colors.muted : "#68746B" }}>Your workspace, at a glance</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="View all apps" onPress={() => router.push("/(app)/(tabs)/apps")} style={{ width: 36, height: 44, alignItems: "center", justifyContent: "center" }}><ArrowRight color={colors.text} size={25} /></Pressable>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 }}>
            {visibleItems.map((item) => <DashboardCard key={item.title} item={item} />)}
          </View>
          {visibleItems.length === 0 && <EmptyState title="No matching apps" description="Try another search or category." />}
          <View style={{ flexDirection: "row", gap: 10, paddingTop: 6 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push("/(app)/members")} style={{ flex: 1, padding: 15, minHeight: 112, borderRadius: 22, backgroundColor: mode === "dark" ? colors.surface2 : "#F8FBF9", gap: 5, justifyContent: "space-between" }}><BriefcaseBusiness color={colors.text} size={20} /><Text style={{ fontSize: 11, color: mode === "dark" ? colors.muted : "#68746B" }}>Team members</Text><Text medium style={{ fontSize: 21 }}>{formatNumber(org.access.usage.seats)}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push("/(app)/profile")} style={{ flex: 1, padding: 15, minHeight: 112, borderRadius: 22, backgroundColor: mode === "dark" ? colors.surface2 : "#B8C3B7", gap: 5, justifyContent: "space-between" }}><Wallet color={colors.text} size={20} /><Text style={{ fontSize: 11, color: mode === "dark" ? colors.muted : "#4F5D53" }}>Your role</Text><Text medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19 }}>{formatLabel(org.access.role)}</Text></Pressable>
          </View>
        </View>
        <View style={{ marginTop: 34, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 16, gap: 7 }}>
          <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: Math.min(width * 0.24, 110), lineHeight: Math.min(width * 0.29, 128), letterSpacing: -4, color: colors.text, opacity: 0.1 }}>Uxonic</Text>
          <Text medium style={{ fontSize: 14, color: colors.muted }}>Made with ❤️ in Trichy, Tamil Nadu</Text>
          <Text style={{ fontSize: 12, lineHeight: 18, color: colors.muted }}>Manage your business. Grow smarter.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
