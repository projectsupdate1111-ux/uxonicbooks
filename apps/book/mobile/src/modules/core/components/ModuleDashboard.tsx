import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { ArrowRight, type LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { Text } from "@/components/ui";

export function DashboardHero({ module, title, description, Icon }: { module: string; title: string; description: string; Icon: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <View style={{ minHeight: 132, padding: 19, borderRadius: 23, backgroundColor: colors.ink, overflow: "hidden", justifyContent: "center" }}>
      <View pointerEvents="none" style={{ position: "absolute", right: -31, top: -59, width: 175, height: 175, borderRadius: 88, borderWidth: 2, borderColor: colors.accent, opacity: 0.75 }} />
      <View pointerEvents="none" style={{ position: "absolute", right: -9, top: -38, width: 132, height: 132, borderRadius: 66, borderWidth: 1, borderColor: colors.accent, opacity: 0.5 }} />
      <View pointerEvents="none" style={{ position: "absolute", right: 13, bottom: -17, width: 73, height: 73, borderRadius: 22, backgroundColor: colors.accent, transform: [{ rotate: "-12deg" }], alignItems: "center", justifyContent: "center" }}>
        <Icon color={colors.onAccent} size={35} strokeWidth={1.7} />
      </View>
      <Text medium style={{ color: colors.accent, fontSize: 11, letterSpacing: 1.5 }}>{module.toUpperCase()} / WORKSPACE</Text>
      <Text medium style={{ color: colors.onInk, fontSize: 22, lineHeight: 27, marginTop: 8, maxWidth: "76%" }}>{title}</Text>
      <Text numberOfLines={2} style={{ color: colors.onInk, opacity: 0.7, fontSize: 11, lineHeight: 16, marginTop: 5, maxWidth: "70%" }}>{description}</Text>
    </View>
  );
}

export function DashboardEmpty({ message, Icon }: { message: string; Icon: LucideIcon }) {
  const { colors } = useTheme();
  return (
    <View style={{ minHeight: 85, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 10 }}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
        <Icon color={colors.text} size={20} strokeWidth={1.7} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text medium style={{ fontSize: 13 }}>Nothing here yet</Text>
        <Text size="caption" tone="muted">{message}</Text>
      </View>
    </View>
  );
}

export function MetricStrip({ items }: { items: { label: string; value: string; Icon: LucideIcon; onPress?: () => void }[] }) {
  const { colors } = useTheme();
  return <View style={{ flexDirection: "row", gap: 7, width: "100%" }}>
    {items.map(({ label, value, Icon, onPress }) => <Pressable key={label} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${label}: ${value}`} onPress={onPress} disabled={!onPress} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 114, alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 3, paddingVertical: 10, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, shadowColor: colors.ink, shadowOpacity: 0.05, shadowRadius: 7, shadowOffset: { width: 0, height: 3 }, elevation: 2, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><Icon color={colors.onAccent} size={18} strokeWidth={1.8} /></View>
      <Text medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 17, lineHeight: 22, textAlign: "center" }}>{value}</Text>
      <Text numberOfLines={2} style={{ fontSize: 10, lineHeight: 13, textAlign: "center", color: colors.body }}>{label}</Text>
      <View style={{ width: 25, height: 3, borderRadius: 2, backgroundColor: colors.accent, marginTop: 4 }} />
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
    {items.map(({ title, Icon, onPress }) => <Pressable key={title} accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ width: "48%", minHeight: 92, flexGrow: 1, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: "space-between", padding: 12, opacity: pressed ? 0.7 : 1 })}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}><Icon color={colors.text} size={18} strokeWidth={1.8} /></View><ArrowRight color={colors.muted} size={14} /></View><Text medium numberOfLines={2} style={{ fontSize: 12, lineHeight: 16 }}>{title}</Text></Pressable>)}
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
  const rupee = String.fromCharCode(0x20b9);
  if (amount >= 10_000_000) return rupee + (amount / 10_000_000).toFixed(1) + "Cr";
  if (amount >= 100_000) return rupee + (amount / 100_000).toFixed(1) + "L";
  if (amount >= 1_000) return rupee + (amount / 1_000).toFixed(1) + "K";
  return rupee + Math.round(amount);
}
