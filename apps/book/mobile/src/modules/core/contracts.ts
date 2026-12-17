import { z } from "zod";
export const roleSchema = z.enum(["admin", "manager", "employee"]);
export const subscriptionSchema = z.object({
  status: z.string(),
  plan_code: z.string(),
  trial_ends_at: z.string().nullable(),
  current_period_end: z.string().nullable(),
});
export const accessSchema = z.object({
  org_id: z.string(),
  role: roleSchema,
  org_status: z.enum(["active", "suspended"]),
  writable: z.boolean(),
  permissions: z.array(z.string()),
  modules: z.array(z.string()),
  features: z.record(z.string(), z.boolean()),
  usage: z.object({ seats: z.number() }),
  subscription: subscriptionSchema.extend({ plan_name: z.string() }),
});
export const workspaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  logo_path: z.string().nullable(),
});
export type Workspace = z.infer<typeof workspaceSchema> & {
  role: z.infer<typeof roleSchema>;
};
export const profileSchema = z.object({
  full_name: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  avatar_url: z.string().nullable(),
});
export const notificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string().nullable(),
  read_at: z.string().nullable(),
  created_at: z.string(),
});
export const deletionSchema = z.array(
  z.object({
    org_id: z.string(),
    name: z.string(),
    slug: z.string(),
    action: z.enum(["delete", "leave", "blocked"]),
  }),
);
export const businessTypes = [
  ["clothing", "Clothing & Footwear"],
  ["supermarket", "Supermarket & Kirana"],
  ["pharmacy", "Pharmacy & Medical"],
  ["electronics", "Electronics & Mobiles"],
  ["hardware", "Hardware & Building"],
  ["services", "Services"],
  ["general", "Other / General store"],
] as const;
