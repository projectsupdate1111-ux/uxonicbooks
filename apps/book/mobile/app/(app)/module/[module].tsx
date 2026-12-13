import { Redirect, useLocalSearchParams } from "expo-router";
import { useOrg } from "@/lib/org";
import { EmptyState } from "@/components/ui";
import { Screen } from "@/modules/core/components/Screen";
export default function ModuleRoute() {
  const { module, action } = useLocalSearchParams<{
    module: string;
    action?: string;
  }>();
  const { hasModule } = useOrg();
  if (!hasModule(module) || !["billing", "crm", "erp", "hr"].includes(module))
    return (
      <Screen title="App unavailable" back>
        <EmptyState
          title="This app is not in your plan"
          description="Ask your workspace administrator about upgrading."
        />
      </Screen>
    );
  if (module === "billing") {
    if (["New invoice", "new-invoice", "invoice"].includes(action || ""))
      return (
        <Redirect
          href={{ pathname: "/(app)/billing/new", params: { kind: "invoice" } }}
        />
      );
    if (["Instant bill", "instant-bill", "instant"].includes(action || ""))
      return <Redirect href="/(app)/billing/instant-bill" />;
    return <Redirect href="/(app)/billing" />;
  }
  if (module === "crm")
    return (
      <Redirect
        href={
          ["New lead", "lead"].includes(action || "")
            ? { pathname: "/(app)/crm/edit", params: { kind: "leads" } }
            : "/(app)/crm"
        }
      />
    );
  if (module === "erp")
    return (
      <Redirect
        href={
          ["Add product", "product"].includes(action || "")
            ? "/(app)/erp/product-edit"
            : "/(app)/erp"
        }
      />
    );
  return <Redirect href="/(app)/hr" />;
}
