import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowUpRight, Bell, CalendarDays, ChevronRight, ContactRound, GitBranch, ListTodo, Plus, Search } from "lucide-react-native";
import { Screen } from "@/modules/core/components/Screen";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { formatLabel } from "@/lib/format";
import { useCrmOverview, useCrmRecords } from "../api";

const lime = "#E6FF57";
const sage = "#B8C3B7";

function money(value: number) {
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function CrmIndexScreen() {
  const { org, canWrite } = useOrg();
  const { session } = useAuth();
  const { colors, mode } = useTheme();
  const router = useRouter();
  const today = new Date();
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const calendarDays = Array.from({ length: Math.ceil((monthStart.getDay() + daysInMonth) / 7) * 7 }, (_, index) => index - monthStart.getDay() + 1);
  const overview = useCrmOverview(org.id);
  const tasks = useCrmRecords(org.id, "tasks", 0, "");
  const doneTasks = useCrmRecords(org.id, "tasks", 0, "", "done");
  const leads = useCrmRecords(org.id, "leads", 0, "");
  const light = mode === "light";
  const page = light ? "#EAF0EC" : colors.bg;
  const card = light ? "#F8FBF9" : colors.surface;
  const border = light ? "#D6E0D8" : colors.border;
  const secondary = light ? "#68746B" : colors.muted;
  const rawName = session?.user.user_metadata?.full_name;
  const firstName = typeof rawName === "string" && rawName.trim() ? (rawName.trim().split(" ")[0] ?? "there") : "there";
  const stats = overview.data;
  const openTasks = tasks.data?.rows.filter((task) => task.status !== "done") ?? [];
  const completed = doneTasks.data?.total ?? 0;
  const stages = stats?.by_stage ?? [];
  const dueDays = new Set((tasks.data?.rows ?? []).filter((task) => task.due_at).map((task) => {
    const due = new Date(task.due_at!);
    return due.getFullYear() === today.getFullYear() && due.getMonth() === today.getMonth() ? due.getDate() : -1;
  }));
  const selectedTasks = (tasks.data?.rows ?? []).filter((task) => {
    if (!task.due_at) return false;
    const due = new Date(task.due_at);
    return due.getFullYear() === today.getFullYear() && due.getMonth() === today.getMonth() && due.getDate() === selectedDay;
  });
  const stageValue = stages.reduce((sum, stage) => sum + stage.value, 0);
  const go = (kind: "leads" | "deals" | "contacts" | "tasks") => router.push({ pathname: "/(app)/crm/list", params: { kind } });
  const create = (kind: "leads" | "tasks") => router.push({ pathname: "/(app)/crm/edit", params: { kind } });
  const heading = (title: string, kind: "leads" | "deals" | "tasks") => (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Text medium style={{ fontSize: 19, lineHeight: 26, letterSpacing: -0.6 }}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`See all ${title}`} onPress={() => go(kind)} style={{ padding: 8 }}>
        <Text style={{ color: secondary, fontSize: 12 }}>See all</Text>
      </Pressable>
    </View>
  );

  return <Screen title="CRM" hideHeader backgroundColor={page} compact>
    <View style={{ gap: 20, marginHorizontal: -2 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: lime, alignItems: "center", justifyContent: "center" }}>
            <Text medium style={{ color: "#1F2C20", fontSize: 17 }}>{firstName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text medium style={{ fontSize: 14 }}>Hi, {firstName}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 7 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Search CRM" onPress={() => go("leads")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: card, alignItems: "center", justifyContent: "center" }}><Search size={19} color={colors.text} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => router.push("/(app)/notifications")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: card, alignItems: "center", justifyContent: "center" }}><Bell size={19} color={colors.text} /></Pressable>
        </View>
      </View>

      <View>
        <Text medium style={{ fontSize: 35, lineHeight: 39, letterSpacing: -1.5 }}>Your</Text>
        <Text medium style={{ fontSize: 35, lineHeight: 39, letterSpacing: -1.5 }}>Dashboard</Text>
        <Text style={{ fontSize: 12, color: secondary, marginTop: 5 }}>{org.name} · Customer relationships</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 18 }}>
        {[
          { value: stats?.my_open_tasks ?? 0, label: "Tasks", kind: "tasks" as const },
          { value: stats?.new_leads_month ?? 0, label: "New Leads", kind: "leads" as const },
          { value: stats?.active_deals ?? 0, label: "Open Deals", kind: "deals" as const },
          { value: stats?.customers ?? 0, label: "Customers", kind: "contacts" as const },
        ].map((item) => <Pressable key={item.label} accessibilityRole="button" onPress={() => go(item.kind)} style={{ minHeight: 48, borderRadius: 24, backgroundColor: card, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 9 }}>
          <Text style={{ fontSize: 21, lineHeight: 28 }}>{String(item.value).padStart(2, "0")}</Text><Text style={{ fontSize: 11 }}>{item.label}</Text>
        </Pressable>)}
      </ScrollView>

      <View style={{ backgroundColor: card, borderRadius: 28, padding: 20, minHeight: 239, justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text medium style={{ fontSize: 15 }}>Pipeline Summary</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open pipeline" onPress={() => go("deals")} style={{ padding: 5 }}><ArrowUpRight size={19} color={colors.text} /></Pressable>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
          <View>
            <Text medium style={{ fontSize: 39, lineHeight: 46, letterSpacing: -1.5 }}>{money(stats?.pipeline_value ?? 0)}</Text>
            <Text style={{ fontSize: 11, color: secondary }}>Current pipeline value</Text>
          </View>
          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 10, color: secondary }}>●  {stats?.active_deals ?? 0} open deals</Text>
            <Text style={{ fontSize: 10, color: secondary }}>●  {stats?.converted_month ?? 0} converted</Text>
            <Text style={{ fontSize: 10, color: secondary }}>●  {stats?.followups_due ?? 0} follow-ups</Text>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <View style={{ height: 43, flexDirection: "row", gap: 3, overflow: "hidden" }}>
            {(stages.length ? stages : [{ stage: "Pipeline", value: 1 }]).slice(0, 5).map((stage, index) =>
              <View key={stage.stage} style={{ flex: stageValue ? Math.max(stage.value, stageValue * 0.07) : 1, backgroundColor: [sage, lime, "#CDD8CC", "#F4D05F", "#A7B7A7"][index] }} />)}
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 10, color: secondary }}>Leads → Deals</Text><Text style={{ fontSize: 10, color: secondary }}>{stats?.active_deals ?? 0} active</Text>
          </View>
        </View>
      </View>

      <View style={{ backgroundColor: page, borderWidth: 1, borderColor: border, borderRadius: 28, padding: 17, gap: 15 }}>
        {heading("Monthly Tasks", "tasks")}
        <View style={{ flexDirection: "row", gap: 8 }}>
          {[
            { value: stats?.my_open_tasks ?? 0, label: "Open tasks", bg: card, ink: colors.text },
            { value: stats?.overdue_tasks ?? 0, label: "Overdue", bg: card, ink: colors.text },
            { value: completed, label: "Completed", bg: lime, ink: "#1E291B" },
          ].map((item) => <Pressable key={item.label} accessibilityRole="button" onPress={() => go("tasks")} style={{ flex: 1, minHeight: 91, borderRadius: 20, backgroundColor: item.bg, padding: 13, justifyContent: "space-between" }}>
            <Text style={{ color: item.ink, fontSize: 30, lineHeight: 36 }}>{item.value}</Text><Text style={{ color: item.ink, fontSize: 10 }}>{item.label}</Text>
          </Pressable>)}
        </View>
      </View>

      <View style={{ backgroundColor: page, borderWidth: 1, borderColor: border, borderRadius: 28, padding: 17, gap: 10 }}>
        {heading("Recent Activity", "tasks")}
        {openTasks.slice(0, 3).map((task, index) => {
          const highlight = index === 1;
          const ink = highlight ? "#1E291B" : colors.text;
          const due = task.due_at ? new Date(task.due_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "No due date";
          return <Pressable key={task.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/(app)/crm/detail", params: { kind: "tasks", id: task.id } })} style={{ minHeight: 139, borderRadius: 26, padding: 18, justifyContent: "space-between", backgroundColor: highlight ? lime : index === 2 ? sage : card }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <Plus size={22} color={ink} strokeWidth={1.3} />
              <View style={{ alignItems: "flex-end" }}><Text style={{ color: ink, fontSize: 10 }}>Due {due}</Text><Text medium style={{ color: ink, fontSize: 11 }}>{formatLabel(task.status)}</Text></View>
            </View>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
              <View style={{ flex: 1 }}><Text style={{ color: ink, opacity: 0.65, fontSize: 11 }}>{formatLabel(task.priority)} priority</Text><Text medium numberOfLines={2} style={{ color: ink, fontSize: 18, lineHeight: 23 }}>{task.title}</Text></View>
              <ArrowUpRight size={19} color={ink} />
            </View>
          </Pressable>;
        })}
        {openTasks.length === 0 && <View style={{ backgroundColor: card, borderRadius: 23, padding: 20, gap: 7 }}><ListTodo size={24} color={secondary} /><Text medium>No open tasks yet</Text><Text style={{ color: secondary, fontSize: 12 }}>Create a task to track your next step.</Text></View>}
        <Pressable accessibilityRole="button" disabled={!canWrite("crm.records.create")} onPress={() => create("tasks")} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 10, opacity: canWrite("crm.records.create") ? 1 : 0.5 }}><Plus size={16} color={colors.text} /><Text medium style={{ fontSize: 12 }}>New task</Text></Pressable>
      </View>

      <View style={{ backgroundColor: page, borderWidth: 1, borderColor: border, borderRadius: 28, padding: 17, gap: 10 }}>
        {heading("New Leads", "leads")}
        {(leads.data?.rows ?? []).slice(0, 3).map((lead) => <Pressable key={lead.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/(app)/crm/detail", params: { kind: "leads", id: lead.id } })} style={{ backgroundColor: card, borderRadius: 18, padding: 12, flexDirection: "row", alignItems: "center", gap: 11 }}>
          <View style={{ width: 37, height: 37, borderRadius: 19, backgroundColor: lime, alignItems: "center", justifyContent: "center" }}><Text medium style={{ color: "#1E291B" }}>{lead.name.charAt(0).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}><Text medium numberOfLines={1} style={{ fontSize: 13 }}>{lead.name}</Text><Text numberOfLines={1} style={{ color: secondary, fontSize: 11 }}>{lead.company_name || lead.email || "New lead"}</Text></View>
          <ChevronRight size={17} color={secondary} />
        </Pressable>)}
        {leads.data?.rows.length === 0 && <Text style={{ color: secondary, fontSize: 12 }}>No leads yet</Text>}
        <Pressable accessibilityRole="button" disabled={!canWrite("crm.records.create")} onPress={() => create("leads")} style={{ backgroundColor: lime, borderRadius: 17, minHeight: 43, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 6, opacity: canWrite("crm.records.create") ? 1 : 0.5 }}><Plus size={17} color="#1E291B" /><Text medium style={{ color: "#1E291B", fontSize: 12 }}>Add a lead</Text></Pressable>
      </View>

      <View style={{ backgroundColor: page, borderWidth: 1, borderColor: border, borderRadius: 28, padding: 17, gap: 14 }}>
        {heading("Calendar", "tasks")}
        <View style={{ backgroundColor: card, borderRadius: 24, padding: 14, gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text medium style={{ fontSize: 14 }}>{today.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</Text><CalendarDays size={17} color={colors.text} /></View>
          <View style={{ flexDirection: "row" }}>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <Text key={day} style={{ width: "14.285%", textAlign: "center", fontSize: 10, color: secondary }}>{day}</Text>)}</View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{calendarDays.map((day, index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={day > 0 && day <= daysInMonth ? `Select ${day}` : "Empty calendar day"} disabled={day < 1 || day > daysInMonth} onPress={() => setSelectedDay(day)} style={{ width: "14.285%", height: 39, alignItems: "center", justifyContent: "center" }}><View style={{ width: 33, height: 33, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: day === selectedDay ? lime : dueDays.has(day) ? sage : "transparent" }}><Text style={{ fontSize: 12, color: day > 0 && day <= daysInMonth ? colors.text : "transparent" }}>{day > 0 && day <= daysInMonth ? day : ""}</Text></View></Pressable>)}</View>
        </View>
        <Text style={{ color: secondary, fontSize: 11 }}>{selectedTasks.length ? `${selectedTasks.length} task${selectedTasks.length === 1 ? "" : "s"} due on ${selectedDay}` : `No tasks due on ${selectedDay}`}</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 8, paddingBottom: 6 }}>
        {[
          { label: "Contacts", Icon: ContactRound, kind: "contacts" as const },
          { label: "Deals", Icon: GitBranch, kind: "deals" as const },
          { label: "Calendar", Icon: CalendarDays, kind: "tasks" as const },
        ].map(({ label, Icon, kind }) => <Pressable key={label} accessibilityRole="button" onPress={() => go(kind)} style={{ flex: 1, backgroundColor: card, borderRadius: 19, minHeight: 74, justifyContent: "center", alignItems: "center", gap: 7 }}><Icon size={18} color={colors.text} /><Text medium style={{ fontSize: 11 }}>{label}</Text></Pressable>)}
      </View>
    </View>
  </Screen>;
}
