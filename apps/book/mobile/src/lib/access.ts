export type ModuleKey = "crm" | "billing" | "erp" | "hr";
export type Access = {
  org_id: string;
  role: "admin" | "manager" | "employee";
  org_status: "active" | "suspended";
  writable: boolean;
  permissions: string[];
  modules: string[];
  features: Record<string, boolean>;
  usage: { seats: number };
  subscription: {
    status: string;
    plan_code: string;
    plan_name: string;
    trial_ends_at: string | null;
    current_period_end: string | null;
  };
};
export function accessHelpers(access: Access) {
  return {
    can: (permission: string) => access.permissions.includes(permission),
    canWrite: (permission: string) =>
      access.writable &&
      access.org_status === "active" &&
      access.permissions.includes(permission),
    hasModule: (key: string) => access.modules.includes(key),
    hasFeature: (key: string) => access.features[key] === true,
    writable: access.org_status === "active" && access.writable,
  };
}
export function assertWrite(
  access: Access,
  permission: string,
  module?: ModuleKey,
) {
  const helpers = accessHelpers(access);
  if (
    !helpers.writable ||
    !helpers.can(permission) ||
    (module && !helpers.hasModule(module))
  )
    throw new Error("write_not_allowed");
}
export const quickActions = [
  {
    key: "invoice",
    title: "New invoice",
    module: "billing",
    permission: "billing.documents.create",
  },
  {
    key: "instant",
    title: "Instant bill",
    module: "billing",
    permission: "billing.documents.create",
  },
  {
    key: "lead",
    title: "New lead",
    module: "crm",
    permission: "crm.records.create",
  },
  {
    key: "product",
    title: "Add product",
    module: "erp",
    permission: "erp.products.manage",
  },
  {
    key: "check-in",
    title: "Check in",
    module: "hr",
    permission: null,
  },
] as const;
export function allowedActions(access: Access, linkedEmployee = false) {
  const { can, hasModule } = accessHelpers(access);
  return quickActions.filter(
    (action) =>
      (action.permission ? can(action.permission) : linkedEmployee) &&
      hasModule(action.module),
  );
}
export function daysRemaining(value: string | null, now = Date.now()) {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp)
    ? Math.max(0, Math.ceil((timestamp - now) / 86400000))
    : null;
}
