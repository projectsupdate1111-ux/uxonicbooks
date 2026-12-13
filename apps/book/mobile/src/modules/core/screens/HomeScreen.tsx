import { Image, Pressable, View } from "react-native";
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
        width: "48%",
        minHeight: 105,
        padding: 14,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 7,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon color={colors.text} size={20} strokeWidth={1.8} />
      <Text medium style={{ fontSize: 22, lineHeight: 27 }}>
        {query.isPending ? "..." : query.isError ? "!" : item ? formatNumber(item.value) : "-"}
      </Text>
      <Text size="caption" tone="muted" numberOfLines={1}>{item?.label ?? title}</Text>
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
  return (
    <Screen title="Home" hideTitle compact>
      <View style={{ minHeight: 190, justifyContent: "center", paddingVertical: 14, overflow: "hidden" }}>
        <View style={{ position: "absolute", right: 0, bottom: 3, width: 155, height: 145, flexDirection: "row", alignItems: "flex-end", gap: 4, opacity: 0.8 }}>
          {[34, 55, 78, 106, 136].map((height) => (
            <View key={height} style={{ width: 23, height, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: colors.ink }} />
          ))}
        </View>
        <View style={{ position: "absolute", right: -8, top: 0, opacity: 0.82 }}>
          <TrendingUp color={colors.accent} size={165} strokeWidth={3} />
        </View>
        <Text tone="body" style={{ fontSize: 16 }}>Hello, {name}</Text>
        <Text medium style={{ fontSize: 36, lineHeight: 39, letterSpacing: -1.5, marginTop: 7 }}>
          Let&apos;s grow{"\n"}your <Text medium style={{ fontSize: 36, lineHeight: 39, backgroundColor: colors.accent }}>business!</Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={org.org.name + " - Switch workspace"}
          onPress={() => router.push("/workspace")}
          style={({ pressed }) => ({ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", minHeight: 36, gap: 5, opacity: pressed ? 0.7 : 1 })}
        >
          <Text size="caption" tone="muted" numberOfLines={1}>{org.org.name}</Text>
          <ChevronDown color={colors.muted} size={14} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="View subscription"
        onPress={() => router.push("/(app)/subscription")}
        style={({ pressed }) => ({ minHeight: 116, backgroundColor: colors.ink, borderRadius: 17, padding: 16, flexDirection: "row", alignItems: "center", overflow: "hidden", opacity: pressed ? 0.85 : 1 })}
      >
        <Image source={require("../../../../assets/brand-ribbon.png")} resizeMode="cover" style={{ position: "absolute", right: -10, bottom: -25, width: 135, height: 125, opacity: 0.63 }} />
        <View style={{ flex: 1, gap: 5, zIndex: 1, paddingRight: 40 }}>
          <Text medium style={{ color: colors.accent, fontSize: 17, lineHeight: 20 }}>
            {current.status === "trialing" ? "Try 14-Day Free Trial" : org.access.subscription.plan_name}
          </Text>
          <Text size="caption" style={{ color: colors.onInk }}>
            {current.status === "trialing" ? `${days ?? 0} days left` : `Subscription - ${formatLabel(current.status)}`}
          </Text>
        </View>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center", zIndex: 2, alignSelf: "flex-end" }}>
          <ArrowRight color={colors.onAccent} size={19} />
        </View>
      </Pressable>
      {subscription.isError && <ErrorState error={subscription.error} onRetry={() => void subscription.refetch()} />}

      <View style={{ gap: 12 }}>
        <Text size="title" medium>Overview</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1, padding: 14, minHeight: 82, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <Text size="caption" tone="muted">Team Members</Text>
            <Text medium style={{ fontSize: 22 }}>{org.access.usage.seats}</Text>
          </View>
          <View style={{ flex: 1, padding: 14, minHeight: 82, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <Text size="caption" tone="muted">Your Role</Text>
            <Text medium style={{ fontSize: 18 }}>{formatLabel(org.access.role)}</Text>
          </View>
        </View>
        {enabledItems.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
            {enabledItems.map((item) => <OverviewMetric key={item.module} {...item} />)}
          </View>
        ) : (
          <EmptyState title="No apps in this plan" description="View your subscription to explore available modules." />
        )}
      </View>
      <View style={{ paddingTop: 26, paddingBottom: 26, gap: 7, overflow: "hidden" }}>
        <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ color: colors.text, opacity: 0.08, fontSize: 68, lineHeight: 84, letterSpacing: -4 }}>UXONIC</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Text style={{ color: colors.body, fontSize: 14 }}>Made with</Text><Heart color="#e53935" fill="#e53935" size={15} /><Text style={{ color: colors.body, fontSize: 14 }}>in Trichy, Tamil Nadu</Text></View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Manage your business. Grow smarter.</Text>
      </View>
    </Screen>
  );
}