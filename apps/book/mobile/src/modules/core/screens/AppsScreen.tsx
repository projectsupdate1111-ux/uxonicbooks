import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import {
  ChevronRight,
  Package,
  Receipt,
  Search,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { useOrg } from "@/lib/org";
import type { ModuleKey } from "@/lib/access";
import { moduleHref } from "@/lib/navigation";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
import { radius } from "@/theme/radius";
import { Card, Chips, EmptyState, Text } from "@/components/ui";
import { Screen } from "../components/Screen";
const modules: {
  key: ModuleKey;
  title: string;
  description: string;
  icon: LucideIcon;
  accentTile?: boolean;
}[] = [
  {
    key: "crm",
    title: "CRM",
    description: "Leads, contacts, companies, pipeline and tasks",
    icon: Users,
  },
  {
    key: "billing",
    title: "Billing",
    description: "Invoices, quotations, payments and expenses",
    icon: Receipt,
    accentTile: true,
  },
  {
    key: "erp",
    title: "ERP",
    description: "Products, inventory, suppliers and purchase orders",
    icon: Package,
  },
  {
    key: "hr",
    title: "HR",
    description: "Employees, attendance, leave and payslips",
    icon: UserCheck,
    accentTile: true,
  },
];
export function AppsScreen() {
  const org = useOrg();
  const router = useRouter();
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const allowed = modules.filter((item) => org.hasModule(item.key));
  const filtered = allowed.filter(
    (item) =>
      (filter === "all" || item.key === filter) &&
      (item.title + item.description)
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <Screen title="Books">
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          minHeight: 48,
          paddingHorizontal: 16,
          borderRadius: radius.pill,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Search color={colors.muted} size={18} />
        <TextInput
          accessibilityLabel="Search apps"
          placeholder="Search your apps…"
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          value={search}
          onChangeText={setSearch}
          style={{
            flex: 1,
            color: colors.text,
            fontFamily: typography.regular,
            fontSize: 15,
            paddingVertical: 10,
          }}
        />
      </View>
      <Chips
        items={[
          { label: "All", value: "all" },
          ...allowed.map((item) => ({ label: item.title, value: item.key })),
        ]}
        value={filter}
        onChange={setFilter}
      />
      {filtered.map((item) => {
        const Icon = item.icon;
        const tileBg = item.accentTile ? colors.accent : colors.ink;
        const tileFg = item.accentTile ? colors.onAccent : colors.accent;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(moduleHref(item.key))}
            style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
          >
            <Card
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                padding: 14,
              }}
            >
              <View
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  backgroundColor: tileBg,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon color={tileFg} size={24} strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text medium>{item.title}</Text>
                <Text size="small" tone="body" numberOfLines={2}>
                  {item.description}
                </Text>
              </View>
              <ChevronRight color={colors.muted} size={20} />
            </Card>
          </Pressable>
        );
      })}
      {!filtered.length && (
        <EmptyState
          title="No matching apps"
          description="Try a different search or check your workspace plan."
        />
      )}
    </Screen>
  );
}
