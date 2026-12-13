import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ArrowRight, type LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { Text } from "@/components/ui";

export function MetricStrip({ items }: { items: { label: string; value: string; Icon: LucideIcon; onPress?: () => void }[] }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: "row", gap: 7, width: "100%" }}>
    {items.map(({ label, value, Icon, onPress }) => <Pressable key={label} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${label}: ${value}`} onPress={onPress} disabled={!onPress} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 101, alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 3, paddingVertical: 10, borderRadius: 17, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, shadowColor: colors.ink, shadowOpacity: 0.05, shadowRadius: 7, shadowOffset: { width: 0, height: 3 }, elevation: 2, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><Icon color={colors.onAccent} size={18} strokeWidth={1.8} /></View>
      <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 17, lineHeight: 22, textAlign: "center" }}>{value}</Text>
      <Text numberOfLines={2} style={{ fontSize: 10, lineHeight: 13, textAlign: "center", color: colors.body }}>{label}</Text>
    </Pressable>)}
  </View>;
}

export function SectionHeading({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 26 }}>
    <Text medium style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{title}</Text>
    {onPress && <Pressable accessibilityRole="button" accessibilityLabel={action ?? "See all"} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36 }}><Text style={{ fontSize: 11, color: colors.body }}>{action ?? "See all"}</Text><ArrowRight color={colors.body} size={13} /></Pressable>}
  </View>;
}

export function ActionPill({ title, Icon, onPress, disabled = false }: { title: string; Icon: LucideIcon; onPress: () => void; disabled?: boolean }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ minHeight: 46, borderRadius: 24, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, backgroundColor: colors.accent, paddingHorizontal: 14, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 })}><Icon color={colors.onAccent} size={17} /><Text medium style={{ color: colors.onAccent, fontSize: 13 }}>{title}</Text><ArrowRight color={colors.onAccent} size={16} /></Pressable>;
}

export function QuickGrid({ items }: { items: { title: string; Icon: LucideIcon; onPress: () => void }[] }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
    {items.map(({ title, Icon, onPress }) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ width: "31%", minHeight: 69, flexGrow: 1, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", gap: 5, padding: 6, opacity: pressed ? 0.7 : 1 })}><View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}><Icon color={colors.text} size={17} strokeWidth={1.8} /></View><Text numberOfLines={2} style={{ fontSize: 10, lineHeight: 13, textAlign: "center" }}>{title}</Text></Pressable>)}
  </View>;
}

export function DashboardList({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ padding: 10, gap: 3, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>{children}</View>;
}

export function DashboardRow({ title, subtitle, right, onPress, Icon }: { title: string; subtitle?: string; right?: string; onPress: () => void; Icon: LucideIcon }) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", minHeight: 55, gap: 9, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 11, backgroundColor: pressed ? colors.surface2 : colors.surface })}>
    <View style={{ width: 33, height: 33, borderRadius: 17, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}><Icon color={colors.text} size={16} /></View>
    <View style={{ flex: 1, minWidth: 0 }}><Text medium numberOfLines={1} style={{ fontSize: 12, lineHeight: 17 }}>{title}</Text>{subtitle && <Text numberOfLines={1} style={{ fontSize: 10, lineHeight: 14, color: colors.muted }}>{subtitle}</Text>}</View>
    {right && <Text medium numberOfLines={1} style={{ fontSize: 11, color: colors.body, textAlign: "right" }}>{right}</Text>}
  </Pressable>;
}

export function compactMoney(amount: number) {
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(1)}Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(1)}K`;
  return `₹${Math.round(amount)}`;
}
