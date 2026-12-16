import { View } from "react-native";
import { useRouter } from "expo-router";
import { BadgeIndianRupee, CircleCheck, Clock3, Zap, FileText, Receipt, CreditCard, ChartNoAxesColumn } from "lucide-react-native";
import { Text } from "@/components/ui";
import { Screen } from "@/modules/core/components/Screen";
import { QueryState } from "@/components/ui/QueryState";
import { DashboardHero, DashboardEmpty, MetricStrip, SectionHeading, ActionPill, QuickGrid, DashboardList, DashboardRow, compactMoney } from "@/modules/core/components/ModuleDashboard";
import { useOrg } from "@/lib/org";
import { useBillingOverview, useDocuments } from "@/modules/billing/api";

export default function Billing() {
  const { org } = useOrg();
  const router = useRouter();
  const overview = useBillingOverview(org.id);
  const invoices = useDocuments(org.id, "invoice", 0, "", "");
  const go = (path: "invoices" | "quotes" | "instant-bill" | "payments" | "reports") => router.push(("/(app)/billing/" + path) as "/(app)/billing/invoices");
  return <Screen title="Billing" dashboardHeader compact><View style={{ gap: 14 }}>
    <DashboardHero module="Billing" title="Every bill, in control." description="Track invoices, payments and cash flow in one place." Icon={Receipt} />
    <QueryState query={overview}>{(x) => <MetricStrip items={[
      { label: "Total Revenue", value: compactMoney(x.revenue_month), Icon: BadgeIndianRupee, onPress: () => go("reports") },
      { label: "Paid", value: compactMoney(x.collected_month), Icon: CircleCheck, onPress: () => go("payments") },
      { label: "Outstanding", value: compactMoney(x.outstanding), Icon: Clock3, onPress: () => go("invoices") },
    ]} />}</QueryState>
    <ActionPill title="Instant Bill" Icon={Zap} onPress={() => go("instant-bill")} />
    <View><SectionHeading title="Recent Invoices" onPress={() => go("invoices")} /><DashboardList>
      {invoices.data?.rows.slice(0, 3).map((invoice) => <DashboardRow key={invoice.id} title={invoice.number ?? "Invoice"} subtitle={typeof invoice.bill_to === "object" && invoice.bill_to && "name" in invoice.bill_to ? String(invoice.bill_to.name) : "Invoice"} right={compactMoney(invoice.total)} Icon={FileText} onPress={() => router.push({ pathname: "/(app)/billing/invoice/[id]", params: { id: invoice.id } })} />)}
      {invoices.data?.rows.length === 0 && <DashboardEmpty message="Recent invoices will appear here." Icon={FileText} />}
      {invoices.isError && <Text>Could not load invoices</Text>}
    </DashboardList></View>
    <QuickGrid items={[
      { title: "Invoices", Icon: FileText, onPress: () => go("invoices") },
      { title: "Quotations", Icon: Receipt, onPress: () => go("quotes") },
      { title: "Payments & Expenses", Icon: CreditCard, onPress: () => go("payments") },
      { title: "Billing Reports", Icon: ChartNoAxesColumn, onPress: () => go("reports") },
    ]} />
  </View></Screen>;
}
