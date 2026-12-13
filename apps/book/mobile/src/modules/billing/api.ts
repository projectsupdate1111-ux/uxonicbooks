import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  db,
  read,
  result,
  page,
  searchTerm,
  PAGE_SIZE,
  currentUserId,
  refreshModule,
} from "@/lib/data";
import type {
  DocItemRow,
  InvoiceRow,
  QuotationRow,
  Json,
  PaymentMethod,
} from "@/lib/database.types";
import { assertWrite } from "@/lib/access";
import { fetchAccess } from "@/modules/core/api";
import {
  documentSchema,
  paymentSchema,
  expenseSchema,
  lineSchema,
} from "@/domain/billing";
import { validDate } from "@/lib/dates";
export type DocKind = "invoice" | "quotation";
export type Doc = (InvoiceRow | QuotationRow) & {
  kind: DocKind;
  end_date: string;
};
const tables = { invoice: "invoices", quotation: "quotations" } as const;
const itemTables = {
  invoice: "invoice_items",
  quotation: "quotation_items",
} as const;
function normalize(kind: DocKind, value: InvoiceRow | QuotationRow): Doc {
  return {
    ...value,
    kind,
    end_date: "due_date" in value ? value.due_date : value.valid_until,
  };
}
export function useDocuments(
  orgId: string,
  kind: DocKind,
  index: number,
  search: string,
  status: string,
) {
  return useQuery({
    queryKey: ["billing", orgId, kind, index, search, status],
    queryFn: async () => {
      let query = db()
        .from(tables[kind])
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      const term = searchTerm(search);
      if (term)
        query = query.or(
          `number.ilike.%${term}%,bill_to->>name.ilike.%${term}%`,
        );
      if (status) query = query.eq("status", status as InvoiceRow["status"]);
      const response = await query
        .order("issue_date", { ascending: false })
        .order("created_at", { ascending: false })
        .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1);
      return {
        rows: read(response).map((row) => normalize(kind, row)),
        total: response.count ?? 0,
      };
    },
  });
}
export function useDocument(orgId: string, kind: DocKind, id?: string) {
  return useQuery({
    queryKey: ["billing", orgId, kind, "detail", id],
    enabled: !!id,
    queryFn: async () => {
      const doc = result(
        await db()
          .from(tables[kind])
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .maybeSingle(),
      );
      if (!doc) return null;
      const items = read(
        await db()
          .from(itemTables[kind])
          .select("*")
          .eq("org_id", orgId)
          .eq("document_id", id!)
          .order("position"),
      );
      return { doc: normalize(kind, doc), items: items as DocItemRow[] };
    },
  });
}
export function useBillingOverview(orgId: string) {
  return useQuery({
    queryKey: ["billing", orgId, "overview"],
    queryFn: async () =>
      read(await db().rpc("billing_overview", { p_org: orgId })),
  });
}
export function useBillingReferences(orgId: string) {
  return useQuery({
    queryKey: ["billing", orgId, "references"],
    queryFn: async () => {
      const [organization, settings] = await Promise.all([
        db().from("organizations").select("*").eq("id", orgId).single(),
        db().from("org_settings").select("*").eq("org_id", orgId).single(),
      ]);
      return { organization: read(organization), settings: read(settings) };
    },
  });
}
export function useSaveDocument(orgId: string, kind: DocKind) {
  return useMutation({
    mutationFn: async ({
      id,
      values,
    }: {
      id?: string;
      values: z.input<typeof documentSchema>;
    }) => {
      const value = documentSchema.parse(values);
      if (!validDate(value.issueDate) || !validDate(value.dueDate))
        throw new Error("invalid_date");
      const access = await fetchAccess(orgId);
      const userId = await currentUserId();
      if (id) {
        const doc = read(
          await db()
            .from(tables[kind])
            .select("owner_id,status")
            .eq("org_id", orgId)
            .eq("id", id)
            .single(),
        );
        if (doc.status !== "draft") throw new Error("document_not_draft");
        assertWrite(
          access,
          doc.owner_id === userId
            ? "billing.documents.create"
            : "billing.documents.manage",
          "billing",
        );
      } else assertWrite(access, "billing.documents.create", "billing");
      const header = {
        org_id: orgId,
        contact_id: value.contactId,
        company_id: value.companyId,
        bill_to: value.billTo,
        place_of_supply: value.placeOfSupply,
        issue_date: value.issueDate,
        due_date: value.dueDate,
        notes: value.notes,
        terms: value.terms,
        warehouse_id: value.warehouseId,
      };
      return read(
        await db().rpc("save_billing_document", {
          p_kind: kind,
          p_id: id ?? null,
          p_header: header as Json,
          p_items: value.items as Json,
        }),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useDocumentAction(orgId: string, kind: DocKind) {
  return useMutation({
    mutationFn: async (value: {
      id: string;
      action: "issue" | "void" | "accept" | "reject" | "convert";
      reason?: string;
    }) => {
      const access = await fetchAccess(orgId);
      const doc = read(
        await db()
          .from(tables[kind])
          .select("*")
          .eq("org_id", orgId)
          .eq("id", value.id)
          .single(),
      );
      const userId = await currentUserId();
      assertWrite(
        access,
        value.action === "void"
          ? "billing.invoices.void"
          : doc.owner_id === userId
            ? "billing.documents.create"
            : "billing.documents.manage",
        "billing",
      );
      if (value.action === "issue") {
        if (doc.status !== "draft") throw new Error("document_not_draft");
        return read(
          await db().rpc("issue_document", { p_kind: kind, p_id: value.id }),
        );
      }
      if (value.action === "void") {
        if (kind !== "invoice" || !value.reason?.trim())
          throw new Error("invalid_input");
        result(
          await db().rpc("void_invoice", {
            p_id: value.id,
            p_reason: value.reason.trim(),
          }),
        );
        return null;
      }
      if (kind !== "quotation") throw new Error("invalid_input");
      if (value.action === "convert")
        return read(
          await db().rpc("convert_quote_to_invoice", { p_id: value.id }),
        );
      result(
        await db().rpc("decide_quotation", {
          p_id: value.id,
          p_status: value.action === "accept" ? "accepted" : "rejected",
        }),
      );
      return null;
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function usePayments(orgId: string, index: number) {
  return useQuery({
    queryKey: ["billing", orgId, "payments", index],
    queryFn: async () =>
      page(
        await db()
          .from("payments")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .order("paid_on", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function useRecordPayment(orgId: string) {
  return useMutation({
    mutationFn: async ({
      invoiceId,
      values,
    }: {
      invoiceId: string;
      values: z.input<typeof paymentSchema>;
    }) => {
      assertWrite(
        await fetchAccess(orgId),
        "billing.payments.record",
        "billing",
      );
      const value = paymentSchema.parse(values);
      if (!validDate(value.paidOn)) throw new Error("invalid_date");
      const invoice = read(
        await db()
          .from("invoices")
          .select("balance,status")
          .eq("org_id", orgId)
          .eq("id", invoiceId)
          .single(),
      );
      if (
        ["draft", "void", "paid"].includes(invoice.status) ||
        value.amount > invoice.balance
      )
        throw new Error("invalid_payment_amount");
      return read(
        await db()
          .from("payments")
          .insert({
            org_id: orgId,
            invoice_id: invoiceId,
            amount: value.amount,
            paid_on: value.paidOn,
            method: value.method,
            reference: value.reference,
            notes: value.notes,
            created_by: await currentUserId(),
          })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useExpenses(orgId: string, index: number, status: string) {
  return useQuery({
    queryKey: ["billing", orgId, "expenses", index, status],
    queryFn: async () => {
      let query = db()
        .from("expenses")
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      if (status)
        query = query.eq(
          "status",
          status as "submitted" | "approved" | "rejected",
        );
      return page(
        await query
          .order("expense_date", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useExpenseCategories(orgId: string) {
  return useQuery({
    queryKey: ["billing", orgId, "categories"],
    queryFn: async () =>
      read(
        await db()
          .from("expense_categories")
          .select("*")
          .eq("org_id", orgId)
          .eq("is_active", true)
          .order("sort_order"),
      ),
  });
}
export function useSaveExpense(orgId: string) {
  return useMutation({
    mutationFn: async (input: z.input<typeof expenseSchema>) => {
      assertWrite(
        await fetchAccess(orgId),
        "billing.expenses.submit",
        "billing",
      );
      const value = expenseSchema.parse(input);
      if (!validDate(value.expenseDate)) throw new Error("invalid_date");
      return read(
        await db()
          .from("expenses")
          .insert({
            org_id: orgId,
            expense_date: value.expenseDate,
            category_id: value.categoryId,
            vendor: value.vendor,
            amount: value.amount,
            tax_amount: value.taxAmount,
            payment_method: value.paymentMethod,
            reference: value.reference,
            notes: value.notes,
            submitted_by: await currentUserId(),
          })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useDecideExpense(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: "approved" | "rejected";
      reason?: string;
    }) => {
      assertWrite(
        await fetchAccess(orgId),
        "billing.expenses.approve",
        "billing",
      );
      return read(
        await db()
          .from("expenses")
          .update({ status, reject_reason: reason || null })
          .eq("org_id", orgId)
          .eq("id", id)
          .eq("status", "submitted")
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useInstantBill(orgId: string) {
  return useMutation({
    mutationFn: async (input: {
      name: string;
      phone: string;
      method: PaymentMethod;
      tendered?: number;
      items: z.input<typeof lineSchema>[];
    }) => {
      assertWrite(
        await fetchAccess(orgId),
        "billing.documents.create",
        "billing",
      );
      const items = z.array(lineSchema).min(1).max(200).parse(input.items);
      if (items.some((item) => !item.product_id))
        throw new Error("product_required");
      return z
        .object({ id: z.string(), number: z.string(), change: z.number() })
        .parse(
          read(
            await db().rpc("instant_bill", {
              p_org: orgId,
              p_bill: {
                bill_to: { name: input.name, phone: input.phone || undefined },
                method: input.method,
                tendered: input.tendered,
                items,
              } as Json,
            }),
          ),
        );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
