import AsyncStorage from "@react-native-async-storage/async-storage";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  db,
  read,
  result,
  page,
  PAGE_SIZE,
  currentUserId,
  refreshModule,
} from "@/lib/data";
import { fetchAccess } from "../api";
import {
  checkoutStatusSchema,
  checkoutOrderSchema,
  paymentProofSchema,
  type PaymentProof,
} from "./contracts";
import { openCheckout } from "./razorpay";
import { queryClient } from "@/lib/query";
export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: async () =>
      read(
        await db()
          .from("plans")
          .select("*")
          .eq("is_active", true)
          .order("sort_order"),
      ),
  });
}
async function checkout(body: Record<string, unknown>) {
  const { data, error } = await db().functions.invoke("billing-checkout", {
    body,
  });
  if (error instanceof FunctionsHttpError) {
    const details: unknown = await error.context.json().catch(() => null);
    throw new Error(
      details && typeof details === "object" && "error" in details
        ? String(details.error)
        : "payment_failed",
    );
  }
  if (error) throw error;
  return data as unknown;
}
export function useCheckoutStatus(enabled: boolean) {
  return useQuery({
    queryKey: ["checkout-status"],
    enabled,
    queryFn: async () =>
      checkoutStatusSchema.parse(await checkout({ action: "status" })),
  });
}
async function assertBilling(orgId: string) {
  const access = await fetchAccess(orgId);
  if (
    access.org_status !== "active" ||
    !access.permissions.includes("org.billing.manage")
  )
    throw new Error("forbidden");
}
const pendingKey = (userId: string, orgId: string) =>
  "uxonic.checkout." + userId + "." + orgId;
export function usePendingPayment(userId: string, orgId: string) {
  return useQuery({
    queryKey: ["pending-payment", userId, orgId],
    queryFn: async () => {
      const saved = await AsyncStorage.getItem(pendingKey(userId, orgId));
      return saved ? paymentProofSchema.parse(JSON.parse(saved)) : null;
    },
  });
}
async function verify(orgId: string, userId: string, proof: PaymentProof) {
  await assertBilling(orgId);
  await checkout({ action: "verify", ...proof });
  await AsyncStorage.removeItem(pendingKey(userId, orgId));
  await refreshModule(orgId);
}
export function usePayForPlan(orgId: string) {
  return useMutation({
    mutationFn: async ({
      plan,
      cycle,
    }: {
      plan: string;
      cycle: "monthly" | "yearly";
    }) => {
      await assertBilling(orgId);
      const userId = await currentUserId();
      if (await AsyncStorage.getItem(pendingKey(userId, orgId)))
        throw new Error("payment_verification_pending");
      const status = checkoutStatusSchema.parse(
        await checkout({ action: "status" }),
      );
      if (!status.enabled) throw new Error("payments_not_enabled");
      const order = checkoutOrderSchema.parse(
        await checkout({ action: "create", org_id: orgId, plan, cycle }),
      );
      const proof = await openCheckout(order);
      await AsyncStorage.setItem(
        pendingKey(userId, orgId),
        JSON.stringify(proof),
      );
      await queryClient.invalidateQueries({
        queryKey: ["pending-payment", userId, orgId],
      });
      try {
        await verify(orgId, userId, proof);
      } catch {
        throw new Error("payment_verification_pending");
      }
    },
  });
}
export function useRetryPayment(orgId: string) {
  return useMutation({
    mutationFn: async () => {
      const userId = await currentUserId();
      const saved = await AsyncStorage.getItem(pendingKey(userId, orgId));
      if (!saved) return;
      await verify(orgId, userId, paymentProofSchema.parse(JSON.parse(saved)));
    },
  });
}
export function useBillingHistory(
  orgId: string,
  enabled: boolean,
  index: number,
) {
  return useQuery({
    queryKey: ["billing-history", orgId, index],
    enabled,
    queryFn: async () =>
      page(
        await db()
          .from("subscription_payments")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .order("created_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function useTickets(orgId: string, index: number, status: string) {
  return useQuery({
    queryKey: ["tickets", orgId, index, status],
    queryFn: async () => {
      let query = db()
        .from("support_tickets")
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      if (status)
        query = query.eq("status", status as "open" | "pending" | "closed");
      return page(
        await query
          .order("last_message_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useTicket(orgId: string, id: string) {
  return useQuery({
    queryKey: ["ticket", orgId, id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from("support_tickets")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id)
          .maybeSingle(),
      ),
  });
}
export function useTicketMessages(orgId: string, id: string, index: number) {
  return useQuery({
    queryKey: ["ticket-messages", orgId, id, index],
    enabled: !!id,
    queryFn: async () => {
      read(
        await db()
          .from("support_tickets")
          .select("id")
          .eq("id", id)
          .eq("org_id", orgId)
          .single(),
      );
      return page(
        await db()
          .from("support_messages")
          .select("*", { count: "exact" })
          .eq("ticket_id", id)
          .order("created_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
async function supportAccess(orgId: string) {
  const access = await fetchAccess(orgId);
  if (access.org_status !== "active" || !access.writable)
    throw new Error("write_not_allowed");
}
export function useCreateTicket(orgId: string) {
  return useMutation({
    mutationFn: async (values: { subject: string; body: string }) => {
      await supportAccess(orgId);
      if (
        !values.subject.trim() ||
        values.subject.length > 200 ||
        !values.body.trim() ||
        values.body.length > 5000
      )
        throw new Error("invalid_input");
      return read(
        await db()
          .from("support_tickets")
          .insert({
            org_id: orgId,
            created_by: await currentUserId(),
            subject: values.subject.trim(),
            body: values.body.trim(),
          })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useReplyToTicket(orgId: string, id: string) {
  return useMutation({
    mutationFn: async (body: string) => {
      await supportAccess(orgId);
      const ticket = read(
        await db()
          .from("support_tickets")
          .select("id,status")
          .eq("org_id", orgId)
          .eq("id", id)
          .single(),
      );
      if (ticket.status === "closed") throw new Error("ticket_closed");
      if (!body.trim() || body.length > 5000) throw new Error("invalid_input");
      result(
        await db().rpc("support_reply", { p_ticket: id, p_body: body.trim() }),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
