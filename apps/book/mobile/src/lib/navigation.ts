import type { Href } from "expo-router";
import type { ModuleKey } from "./access";

export function moduleHref(module: ModuleKey, action?: string): Href {
  if (module === "billing") {
    if (action === "New invoice")
      return { pathname: "/(app)/billing/new", params: { kind: "invoice" } };
    if (action === "Instant bill") return "/(app)/billing/instant-bill";
    return "/(app)/billing";
  }
  if (module === "crm") {
    if (action === "New lead")
      return { pathname: "/(app)/crm/edit", params: { kind: "leads" } };
    return "/(app)/crm";
  }
  if (module === "erp") {
    if (action === "Add product") return "/(app)/erp/product-edit";
    return "/(app)/erp";
  }
  return "/(app)/hr";
}
