import { useEffect, useState } from "react";
import { Animated, Easing, Image, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Receipt,
  TrendingUp,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { daysRemaining, type ModuleKey } from "@/lib/access";
import { moduleHref } from "@/lib/navigation";
import { formatNumber, formatLabel } from "@/lib/format";
import { useTheme } from "@/theme/ThemeProvider";
import { EmptyState, ErrorState, Text } from "@/components/ui";
import { useOverview, useProfile, useSubscription } from "../api";
import { Screen } from "../components/Screen";

const moduleIcons: Record<ModuleKey, LucideIcon> = {
  crm: Users,
  billing: Receipt,
  erp: TrendingUp,
  hr: UserCheck,
};
const overviewItems: { module: ModuleKey; index: number; title: string }[] = [
  { module: "crm", index: 0, title: "Leads" },
  { module: "billing", index: 0, title: "Unpaid Invoices" },
  { module: "erp", index: 1, title: "Low Stock" },
  { module: "hr", index: 1, title: "Present Today" },
];

function OverviewMetric({ module, index, title }: { module: ModuleKey; index: number; title: string }) {
  const org = useOrg();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useOverview(org.org.id, module, org.hasModule(module));
  const item = query.data?.[index] ?? query.data?.[0];
  const Icon = moduleIcons[module];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={() => router.push(moduleHref(module))}
      style={({ pressed }) => ({
        width: "48.5%",
        minHeight: 115,
        padding: 15,
        borderRadius: 22,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.7 : 1,
        shadowColor: colors.ink,
        shadowOpacity: 0.04,
        shadowRadius: 7,
        elevation: 2,
      })}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ width: 33, height: 33, borderRadius: 11, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
          <Icon color={colors.text} size={18} strokeWidth={1.8} />
        </View>
        <ArrowRight color={colors.muted} size={15} />
      </View>
      <Text medium style={{ fontSize: 23, lineHeight: 28, marginTop: 6 }}>
        {query.isPending ? "..." : query.isError ? "!" : item ? formatNumber(item.value) : "-"}
      </Text>
      <Text size="caption" tone="muted" numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

export function HomeScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const profile = useProfile(session?.user.id);
  const subscription = useSubscription(org.org.id);
  const router = useRouter();
  const { colors } = useTheme();
  const name = profile.data?.full_name ||
    (typeof session?.user.user_metadata.full_name === "string"
      ? session.user.user_metadata.full_name
      : "there");
  const current = subscription.data ?? org.access.subscription;
  const days = daysRemaining(current.status === "trialing" ? current.trial_ends_at : current.current_period_end);
  const enabledItems = overviewItems.filter((item) => org.hasModule(item.module));
  const firstName = name.trim().split(/\s+/)[0];
  const [ribbonMotion] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const motion = Animated.loop(
      Animated.sequence([
        Animated.timing(ribbonMotion, {
          toValue: 1,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ribbonMotion, {
          toValue: 0,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    motion.start();
    return () => motion.stop();
  }, [ribbonMotion]);
  return (
    <Screen title="Home" hideTitle compact>
      <View style={{ minHeight: 224, borderRadius: 27, backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, padding: 20, overflow: "hidden", justifyContent: "center" }}>
        <View pointerEvents="none" style={{ position: "absolute", width: 216, height: 216, right: -83, top: -108, borderRadius: 108, borderWidth: 2, borderColor: colors.accent }} />
        <View pointerEvents="none" style={{ position: "absolute", width: 164, height: 164, right: -57, top: -80, borderRadius: 82, borderWidth: 1, borderColor: colors.accent }} />
        <Animated.Image
          pointerEvents="none"
          source={require("../../../../assets/brand-ribbon.png")}
          resizeMode="contain"
          style={{
            position: "absolute",
            right: -38,
            bottom: -43,
            width: 180,
            height: 176,
            opacity: 0.85,
            transform: [{
              translateY: ribbonMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }),
            }],
          }}
        />
        <View style={{ alignSelf: "flex-start", borderRadius: 99, paddingHorizontal: 11, paddingVertical: 5, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 14 }}>
          <Text medium style={{ fontSize: 11, letterSpacing: 1 }}>YOUR WORKSPACE</Text>
        </View>
        <Text tone="body" style={{ fontSize: 16 }}>Hello, {firstName}</Text>
        <Text medium style={{ fontSize: 31, lineHeight: 35, letterSpacing: -1.2, marginTop: 7, maxWidth: "77%" }}>
          Let&apos;s grow{"\n"}your <Text medium style={{ fontSize: 31, lineHeight: 35, backgroundColor: colors.accent }}>business!</Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={org.org.name + " - Switch workspace"}
          onPress={() => router.push("/workspace")}
          style={({ pressed }) => ({ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, marginTop: 16, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 })}
        >
          <Text size="caption" medium numberOfLines={1} style={{ maxWidth: 170 }}>{org.org.name}</Text>
          <ChevronDown color={colors.text} size={14} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View subscription"
        onPress={() => router.push("/(app)/subscription")}
        style={({ pressed }) => ({ minHeight: 132, backgroundColor: colors.ink, borderRadius: 23, padding: 19, flexDirection: "row", alignItems: "center", overflow: "hidden", opacity: pressed ? 0.85 : 1 })}
      >
        <Image source={require("../../../../assets/brand-ribbon.png")} resizeMode="cover" style={{ position: "absolute", right: -12, bottom: -38, width: 159, height: 155, opacity: 0.66 }} />
        <View style={{ flex: 1, gap: 5, zIndex: 1, paddingRight: 40 }}>
          <Text medium style={{ color: colors.accent, fontSize: 19, lineHeight: 23 }}>
            {current.status === "trialing" ? "Try 14-Day Free Trial" : org.access.subscription.plan_name}
          </Text>
          <Text size="caption" style={{ color: colors.onInk }}>
            {current.status === "trialing" ? `${days ?? 0} days left` : `Subscription - ${formatLabel(current.status)}`}
          </Text>
          <Text size="caption" style={{ color: colors.onInk, opacity: 0.7, marginTop: 4 }}>Explore your plans</Text>
        </View>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", zIndex: 2, alignSelf: "flex-end" }}>
          <ArrowRight color={colors.onAccent} size={21} />
        </View>
      </Pressable>
      {subscription.isError && <ErrorState error={subscription.error} onRetry={() => void subscription.refetch()} />}

      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text medium style={{ fontSize: 20 }}>At a glance</Text>
        </View>
        {enabledItems.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
            {enabledItems.map((item) => <OverviewMetric key={item.module} {...item} />)}
          </View>
        ) : (
          <EmptyState title="No apps in this plan" description="View your subscription to explore available modules." />
        )}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
        <View style={{ width: "48.5%", minWidth: 0, padding: 16, minHeight: 82, borderRadius: 20, backgroundColor: colors.surface2 }}>
          <Text size="caption" tone="muted" numberOfLines={1}>Team Members</Text>
          <Text medium style={{ fontSize: 21 }}>{org.access.usage.seats}</Text>
        </View>
        <View style={{ width: "48.5%", minWidth: 0, padding: 16, minHeight: 82, borderRadius: 20, backgroundColor: colors.surface2 }}>
          <Text size="caption" tone="muted" numberOfLines={1}>Your Role</Text>
          <Text medium numberOfLines={1} style={{ fontSize: 18 }}>{formatLabel(org.access.role)}</Text>
        </View>
      </View>
      <View style={{ paddingTop: 26, paddingBottom: 26, gap: 7, overflow: "hidden" }}>
        <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.text, opacity: 0.08, fontSize: 68, lineHeight: 84, letterSpacing: -4 }}>UXONIC</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={{ color: colors.body, fontSize: 14 }}>Made with</Text><Heart color="#e53935" fill="#e53935" size={15} /><Text style={{ color: colors.body, fontSize: 14 }}>in Trichy, Tamil Nadu</Text></View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Manage your business. Grow smarter.</Text>
      </View>
    </Screen>
  );
}
