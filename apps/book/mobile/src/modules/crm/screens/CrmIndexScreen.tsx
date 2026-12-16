import { View } from "react-native";
import { useRouter } from "expo-router";
import { UsersRound, GitBranch, ContactRound, ListTodo, Building2, ChartNoAxesColumn, SlidersHorizontal } from "lucide-react-native";
import { Screen } from "@/modules/core/components/Screen";
import { DashboardHero, DashboardEmpty, MetricStrip, SectionHeading, QuickGrid, DashboardList, DashboardRow, compactMoney } from "@/modules/core/components/ModuleDashboard";
import { QueryState } from "@/components/ui/QueryState";
import { Text } from "@/components/ui";
import { useOrg } from "@/lib/org";
import { formatLabel } from "@/lib/format";
import { useCrmOverview, useCrmRecords } from "../api";

export function CrmIndexScreen() {
  const { org } = useOrg();
  const router = useRouter();
  const overview = useCrmOverview(org.id);
  const leads = useCrmRecords(org.id, "leads", 0, "");
  const list = (kind: string) => router.push({ pathname: "/(app)/crm/list", params: { kind } });
  return <Screen title="CRM" dashboardHeader compact>
    <View style={{ gap: 14 }}>
      <DashboardHero module="CRM" title="Make every lead count." description="Stay close to customers and keep deals moving." Icon={UsersRound} />
      <QueryState query={overview}>{(x) => <MetricStrip items={[
        { label: "Leads", value: String(x.total_leads), Icon: UsersRound, onPress: () => list("leads") },
        { label: "Open deals", value: String(x.active_deals), Icon: GitBranch, onPress: () => list("deals") },
        { label: "Customers", value: String(x.customers), Icon: ContactRound, onPress: () => list("contacts") },
      ]} />}</QueryState>
      <View><SectionHeading title="Recent Leads" onPress={() => list("leads")} /><DashboardList>
        {leads.data?.rows.slice(0, 3).map((lead) => <DashboardRow key={lead.id} title={lead.name} subtitle={lead.company_name || lead.phone || "Lead"} right={formatLabel(lead.status)} Icon={UsersRound} onPress={() => router.push({ pathname: "/(app)/crm/detail", params: { kind: "leads", id: lead.id } })} />)}
        {leads.data?.rows.length === 0 && <DashboardEmpty message="Your latest leads will appear here." Icon={UsersRound} />}
        {leads.isError && <Text>Could not load leads</Text>}
      </DashboardList></View>
      <QueryState query={overview}>{(x) => <View><SectionHeading title="Pipeline Overview" action="See details" onPress={() => list("deals")} /><DashboardList><DashboardRow title={`${x.active_deals} open deals`} subtitle="Current pipeline value" right={compactMoney(x.pipeline_value)} Icon={GitBranch} onPress={() => list("deals")} /></DashboardList></View>}</QueryState>
      <QuickGrid items={[
        { title: "Leads", Icon: UsersRound, onPress: () => list("leads") },
        { title: "Pipeline", Icon: GitBranch, onPress: () => list("deals") },
        { title: "Contacts", Icon: ContactRound, onPress: () => list("contacts") },
        { title: "Companies", Icon: Building2, onPress: () => list("companies") },
        { title: "Tasks", Icon: ListTodo, onPress: () => list("tasks") },
        { title: "Reports", Icon: ChartNoAxesColumn, onPress: () => router.push("/(app)/crm/reports" as "/(app)/crm") },
        { title: "Settings", Icon: SlidersHorizontal, onPress: () => router.push("/(app)/crm/settings" as "/(app)/crm") },
      ]} />
    </View>
  </Screen>;
}
