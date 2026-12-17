import { useMutation, useQuery } from "@tanstack/react-query";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import Constants, { AppOwnership } from "expo-constants";
import { Linking, Platform } from "react-native";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { queryClient } from "@/lib/query";
import { AUTH_CALLBACK_URL, callbackCode, oncePerCode } from "@/lib/callback";
import { assertWrite, type Access, type ModuleKey } from "@/lib/access";
import {
  accessSchema,
  workspaceSchema,
  roleSchema,
  profileSchema,
  subscriptionSchema,
  notificationSchema,
  deletionSchema,
  type Workspace,
} from "./contracts";
WebBrowser.maybeCompleteAuthSession();
function client() {
  if (!supabase) throw new Error("not_configured");
  return supabase;
}
function unwrap<T extends { data: unknown; error: unknown }>({
  data,
  error,
}: T): T["data"] {
  if (error) throw error;
  return data;
}
export function observeAuth(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange(callback);
  return () => data.subscription.unsubscribe();
}
export async function initialSession() {
  if (!supabase) return null;
  return unwrap(await supabase.auth.getSession()).session;
}
export async function signOut() {
  const result = await client().auth.signOut({ scope: "local" });
  if (result.error) throw result.error;
  queryClient.clear();
}
export const exchangeAuthCode = oncePerCode(async (code: string) => {
  const data = unwrap(await client().auth.exchangeCodeForSession(code));
  return data;
});
export function useEmailSignIn() {
  return useMutation({
    mutationFn: async (value: { email: string; password: string }) =>
      unwrap(await client().auth.signInWithPassword(value)),
  });
}
export function useSignUp() {
  return useMutation({
    mutationFn: async (value: {
      email: string;
      password: string;
      fullName: string;
    }) =>
      unwrap(
        await client().auth.signUp({
          email: value.email,
          password: value.password,
          options: {
            emailRedirectTo: AUTH_CALLBACK_URL,
            data: { full_name: value.fullName },
          },
        }),
      ),
  });
}
export function useResendConfirmation() {
  return useMutation({
    mutationFn: async (email: string) =>
      unwrap(await client().auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: AUTH_CALLBACK_URL },
      })),
  });
}export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) =>
      unwrap(
        await client().auth.resetPasswordForEmail(email, {
          redirectTo: AUTH_CALLBACK_URL,
        }),
      ),
  });
}
export function useResetPassword() {
  return useMutation({
    mutationFn: async (password: string) =>
      unwrap(await client().auth.updateUser({ password })),
  });
}
export function useGoogleSignIn() {
  return useMutation({
    mutationFn: async () => {
      if (Constants.appOwnership === AppOwnership.Expo || Constants.expoGoConfig != null)
        throw new Error("google_expo_go_unsupported");
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim();
      if (Platform.OS === "android" && process.env.EXPO_PUBLIC_GOOGLE_NATIVE_ENABLED === "true") {
        if (!webClientId) throw new Error("google_native_not_configured");
        const { GoogleSignin, isSuccessResponse } = await import("@react-native-google-signin/google-signin");
        GoogleSignin.configure({ webClientId });
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        await GoogleSignin.signOut();
        const response = await GoogleSignin.signIn();
        if (!isSuccessResponse(response)) throw new Error("google_signin_cancelled");
        if (!response.data.idToken) throw new Error("google_id_token_missing");
        const result = unwrap(await client().auth.signInWithIdToken({
          provider: "google",
          token: response.data.idToken,
        }));
        if (!result.session) throw new Error("auth_session_missing");
        return "success";
      }
      const data = unwrap(
        await client().auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: AUTH_CALLBACK_URL, skipBrowserRedirect: true },
        }),
      );
      if (!data.url) throw new Error("invalid_auth_link");
      const requestedRedirect = new URL(data.url).searchParams.get("redirect_to");
      console.info("UXONIC Google redirect target:", requestedRedirect);
      if (requestedRedirect !== AUTH_CALLBACK_URL)
        throw new Error("oauth_redirect_mismatch");
      let delivered: Promise<unknown> | null = null;
      let receivedLink: (() => void) | undefined;
      const linkReceived = new Promise<void>((resolve) => { receivedLink = resolve; });
      const listener = Linking.addEventListener("url", ({ url }) => {
        if (url.startsWith(AUTH_CALLBACK_URL)) {
          try {
            delivered = exchangeAuthCode(callbackCode(url));
            // The browser result also handles errors from the same exchange.
            void delivered.catch(() => {});
          } catch {
            delivered = Promise.reject(new Error("invalid_auth_link"));
            void delivered.catch(() => {});
          }
          receivedLink?.();
        }
      });
      try {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          AUTH_CALLBACK_URL,
          Platform.OS === "android" ? { createTask: false } : undefined,
        );
        if (result.type === "success")
          delivered = exchangeAuthCode(callbackCode(result.url));
        if (result.type !== "success" && !delivered) {
          // Android may close Chrome before the deep-link event reaches JS.
          await Promise.race([
            linkReceived,
            new Promise<void>((resolve) => setTimeout(resolve, 5000)),
          ]);
        }
        if (delivered) await delivered;
        else throw new Error("oauth_callback_missing");
        return "success";
      } finally {
        listener.remove();
      }
    },
  });
}
export function useWorkspaces(userId: string | undefined) {
  return useQuery({
    queryKey: ["workspaces", userId],
    enabled: !!userId,
    queryFn: async (): Promise<Workspace[]> => {
      const data = unwrap(
        await client()
          .from("memberships")
          .select("role, organizations!inner(id, name, slug, logo_path)")
          .eq("user_id", userId!)
          .eq("status", "active")
          .order("created_at"),
      );
      return z
        .array(z.object({ role: roleSchema, organizations: workspaceSchema }))
        .parse(data)
        .map((row) => ({ ...row.organizations, role: row.role }));
    },
  });
}
export async function fetchAccess(orgId: string): Promise<Access> {
  return accessSchema.parse(
    unwrap(await client().rpc("org_access", { p_org: orgId })),
  );
}
export function useAccess(
  userId: string | undefined,
  orgId: string | undefined,
) {
  return useQuery({
    queryKey: ["access", userId, orgId],
    enabled: !!userId && !!orgId,
    queryFn: () => fetchAccess(orgId!),
    staleTime: 0,
    refetchInterval: 60_000,
  });
}
export function useCreateWorkspace() {
  return useMutation({
    mutationFn: async (value: {
      name: string;
      phone: string;
      stateCode: string;
      gstin: string;
    }) => {
      const session = await initialSession();
      if (!session) throw new Error("forbidden");
      return z
        .object({ id: z.string(), slug: z.string(), plan: z.string() })
        .parse(
          unwrap(
            await client().rpc("create_organization", {
              p_name: value.name,
              p_phone: value.phone || null,
              p_state_code: value.stateCode,
              p_gstin: value.gstin || null,
              p_timezone: "Asia/Kolkata",
              p_plan: null,
            }),
          ),
        );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["workspaces"] }),
  });
}
export function useSetBusinessType(orgId: string) {
  return useMutation({
    mutationFn: async (type: string) => {
      assertWrite(await fetchAccess(orgId), "org.settings.manage");
      unwrap(
        await client().rpc("set_business_type", { p_org: orgId, p_type: type }),
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["access"] }),
  });
}
export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () =>
      profileSchema
        .nullable()
        .parse(
          unwrap(
            await client()
              .from("profiles")
              .select("full_name, phone, email, avatar_url")
              .eq("id", userId!)
              .maybeSingle(),
          ),
        ),
  });
}
export function useSubscription(orgId: string) {
  return useQuery({
    queryKey: ["subscription", orgId],
    queryFn: async () =>
      subscriptionSchema
        .nullable()
        .parse(
          unwrap(
            await client()
              .from("subscriptions")
              .select("status, plan_code, trial_ends_at, current_period_end")
              .eq("org_id", orgId)
              .maybeSingle(),
          ),
        ),
  });
}
export function useOverview(
  orgId: string,
  module: ModuleKey,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["overview", orgId, module],
    enabled,
    queryFn: async (): Promise<{ label: string; value: number }[]> => {
      const data: unknown = unwrap(
        await client().rpc(module + "_overview", { p_org: orgId }),
      );
      if (module === "crm") {
        const v = z
          .object({ total_leads: z.number(), customers: z.number() })
          .parse(data);
        return [
          { label: "Leads", value: v.total_leads },
          { label: "Customers", value: v.customers },
        ];
      }
      if (module === "billing") {
        const v = z
          .object({ unpaid_count: z.number(), quotes_open: z.number() })
          .parse(data);
        return [
          { label: "Unpaid invoices", value: v.unpaid_count },
          { label: "Open quotes", value: v.quotes_open },
        ];
      }
      if (module === "erp") {
        const v = z
          .object({ products: z.number(), low_stock_count: z.number() })
          .parse(data);
        return [
          { label: "Products", value: v.products },
          { label: "Low stock", value: v.low_stock_count },
        ];
      }
      const v = z
        .object({
          team: z
            .object({ headcount: z.number(), present: z.number() })
            .nullable(),
          me: z
            .object({
              employee_id: z.string(),
              attendance: z
                .object({ check_in: z.string().nullable() })
                .nullable(),
            })
            .nullable(),
        })
        .parse(data);
      return v.team
        ? [
            { label: "Team members", value: v.team.headcount },
            { label: "Present today", value: v.team.present },
          ]
        : v.me
          ? [
              {
                label: "Checked in today",
                value: v.me.attendance?.check_in ? 1 : 0,
              },
            ]
          : [];
    },
  });
}
export function useProfileStats(userId: string, orgId: string) {
  return useQuery({
    queryKey: ["profile-stats", userId, orgId],
    queryFn: async () => {
      const notifications = await client()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("org_id", orgId)
        .eq("user_id", userId)
        .is("read_at", null);
      if (notifications.error) throw notifications.error;
      const tickets = await client()
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .eq("org_id", orgId)
        .eq("created_by", userId)
        .neq("status", "closed");
      if (tickets.error) throw tickets.error;
      return { unread: notifications.count ?? 0, tickets: tickets.count ?? 0 };
    },
  });
}
export function useNotifications(userId: string, orgId: string, page: number) {
  return useQuery({
    queryKey: ["notifications", userId, orgId, page],
    queryFn: async () =>
      notificationSchema.array().parse(
        unwrap(
          await client()
            .from("notifications")
            .select("id, title, body, read_at, created_at")
            .eq("org_id", orgId)
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .range(page * 20, page * 20 + 19),
        ),
      ),
  });
}
export function useMembers(orgId: string, enabled: boolean, page: number) {
  return useQuery({
    queryKey: ["members", orgId, page],
    enabled,
    queryFn: async () =>
      z
        .array(
          z.object({
            user_id: z.string(),
            role: roleSchema,
            status: z.string(),
            profile: z
              .object({
                full_name: z.string().nullable(),
                email: z.string().nullable(),
              })
              .nullable(),
          }),
        )
        .parse(
          unwrap(
            await client()
              .from("memberships")
              .select(
                "user_id, role, status, profile:profiles!memberships_profile_fk(full_name, email)",
              )
              .eq("org_id", orgId)
              .order("created_at")
              .range(page * 20, page * 20 + 19),
          ),
        ),
  });
}
export function useDeletionPreview(userId: string | undefined) {
  return useQuery({
    queryKey: ["deletion-preview", userId],
    enabled: !!userId,
    staleTime: 0,
    queryFn: async () =>
      deletionSchema.parse(
        unwrap(await client().rpc("my_account_deletion_preview")),
      ),
  });
}
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async (confirmation: string) => {
      if (confirmation !== "DELETE") throw new Error("forbidden");
      const preview = deletionSchema.parse(
        unwrap(await client().rpc("my_account_deletion_preview")),
      );
      if (preview.some((item) => item.action === "blocked"))
        throw new Error("transfer_admin_first");
      unwrap(
        await client().rpc("delete_my_account", { p_confirm: confirmation }),
      );
      await signOut();
      queryClient.clear();
    },
  });
}

export function useEmployeeLink(orgId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["employee-link", orgId],
    enabled,
    queryFn: async () => {
      const result = z
        .object({ me: z.object({ employee_id: z.string() }).nullable() })
        .parse(unwrap(await client().rpc("hr_overview", { p_org: orgId })));
      return result.me !== null;
    },
  });
}

// Phase 3: subscription plans, billing-checkout edge function, billing history,
// support tickets and messages.

