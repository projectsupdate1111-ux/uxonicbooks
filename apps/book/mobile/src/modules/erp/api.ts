import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  db,
  read,
  result,
  page,
  PAGE_SIZE,
  searchTerm,
  currentUserId,
  refreshModule,
} from "@/lib/data";
import { assertWrite } from "@/lib/access";
import { fetchAccess } from "@/modules/core/api";
import {
  productSchema,
  supplierSchema,
  stockSchema,
  purchaseOrderSchema,
} from "@/domain/erp";
import type { Json, MovementType, PoStatus } from "@/lib/database.types";
import { validDate } from "@/lib/dates";
export function useProducts(
  orgId: string,
  search: string,
  index: number,
  active = true,
  enabled = true,
) {
  return useQuery({
    queryKey: ["erp", orgId, "products", search, index, active],
    enabled,
    queryFn: async () => {
      let query = db()
        .from("products")
        .select("*", { count: "exact" })
        .eq("org_id", orgId)
        .eq("is_active", active);
      const term = searchTerm(search);
      if (term)
        query = query.or(
          `name.ilike.%${term}%,sku.ilike.%${term}%,barcode.ilike.%${term}%`,
        );
      return page(
        await query
          .order("name")
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useProduct(orgId: string, id?: string) {
  return useQuery({
    queryKey: ["erp", orgId, "product", id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from("products")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .maybeSingle(),
      ),
  });
}
export function useBarcodeProduct(orgId: string) {
  return useMutation({
    mutationFn: async (barcode: string) =>
      result(
        await db()
          .from("products")
          .select("*")
          .eq("org_id", orgId)
          .eq("is_active", true)
          .eq("barcode", barcode.trim())
          .maybeSingle(),
      ),
  });
}
export function useCategories(orgId: string) {
  return useQuery({
    queryKey: ["erp", orgId, "categories"],
    queryFn: async () =>
      read(
        await db()
          .from("product_categories")
          .select("*")
          .eq("org_id", orgId)
          .order("name"),
      ),
  });
}
export function useSaveCategory(orgId: string) {
  return useMutation({
    mutationFn: async (name: string) => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      const clean = name.trim();
      if (!clean || clean.length > 80) throw new Error("invalid_input");
      return read(await db().from("product_categories").insert({ org_id: orgId, name: clean }).select().single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useDeleteCategory(orgId: string) {
  return useMutation({
    mutationFn: async (id: string) => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      return read(await db().from("product_categories").delete().eq("org_id", orgId).eq("id", id).select("id").single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useInventoryWarehouses(orgId: string) {
  return useQuery({
    queryKey: ["erp", orgId, "warehouses-all"],
    queryFn: async () => read(await db().from("warehouses").select("*").eq("org_id", orgId).order("name")),
  });
}
export function useUpdateWarehouse(orgId: string) {
  return useMutation({
    mutationFn: async ({ id, name, active }: { id: string; name?: string; active?: boolean }) => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      if (name !== undefined && (!name.trim() || name.length > 80)) throw new Error("invalid_input");
      return read(await db().from("warehouses").update({ name: name?.trim(), is_active: active }).eq("org_id", orgId).eq("id", id).select().single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useAllStockLevels(orgId: string, warehouseId = "") {
  return useQuery({
    queryKey: ["erp", orgId, "all-stock", warehouseId],
    queryFn: async () => {
      let levelsQuery = db().from("stock_levels").select("*").eq("org_id", orgId);
      if (warehouseId) levelsQuery = levelsQuery.eq("warehouse_id", warehouseId);
      const [levels, products] = await Promise.all([
        levelsQuery.limit(10000),
        db().from("products").select("id,name,sku,unit,purchase_price,reorder_level").eq("org_id", orgId).eq("is_active", true).eq("track_stock", true).limit(10000),
      ]);
      const productRows = read(products);
      const quantities = new Map<string, number>();
      for (const level of read(levels)) quantities.set(level.product_id, (quantities.get(level.product_id) ?? 0) + Number(level.quantity));
      return productRows.map((product) => ({ ...product, quantity: quantities.get(product.id) ?? 0 })).sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}
export function useWarehouses(orgId: string, enabled = true) {
  return useQuery({
    queryKey: ["erp", orgId, "warehouses"],
    enabled,
    queryFn: async () =>
      read(
        await db()
          .from("warehouses")
          .select("*")
          .eq("org_id", orgId)
          .eq("is_active", true)
          .order("name"),
      ),
  });
}
export function useSaveWarehouse(orgId: string) {
  return useMutation({
    mutationFn: async (name: string) => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      if (!name.trim()) throw new Error("invalid_input");
      return read(
        await db()
          .from("warehouses")
          .insert({ org_id: orgId, name: name.trim() })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useSaveProduct(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: z.input<typeof productSchema>;
    }) => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      const v = productSchema.parse(input);
      const values = {
        name: v.name,
        type: v.type,
        sku: v.sku ?? null,
        barcode: v.barcode ?? null,
        category_id: v.categoryId ?? null,
        unit: v.unit,
        hsn_sac: v.hsnSac ?? null,
        tax_rate: v.taxRate,
        sale_price: v.salePrice,
        purchase_price: v.purchasePrice,
        track_stock: v.type === "goods" && v.trackStock,
        reorder_level: v.reorderLevel,
        description: v.description ?? null,
        mrp: v.mrp ?? null,
        purchase_unit: v.purchaseUnit ?? null,
        units_per_purchase: v.unitsPerPurchase ?? null,
      };
      return id
        ? read(
            await db()
              .from("products")
              .update(values)
              .eq("org_id", orgId)
              .eq("id", id)
              .select()
              .single(),
          )
        : read(
            await db()
              .from("products")
              .insert({
                ...values,
                org_id: orgId,
                created_by: await currentUserId(),
              })
              .select()
              .single(),
          );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useNextBarcode(orgId: string) {
  return useMutation({
    mutationFn: async () => {
      assertWrite(await fetchAccess(orgId), "erp.products.manage", "erp");
      return read(await db().rpc("next_barcode", { p_org: orgId }));
    },
  });
}
export function useStockLevels(orgId: string, productId: string) {
  return useQuery({
    queryKey: ["erp", orgId, "levels", productId],
    enabled: !!productId,
    queryFn: async () =>
      read(
        await db()
          .from("stock_levels")
          .select("*")
          .eq("org_id", orgId)
          .eq("product_id", productId)
          .order("warehouse_id"),
      ),
  });
}
export function useMovements(
  orgId: string,
  index: number,
  productId = "",
  type = "",
) {
  return useQuery({
    queryKey: ["erp", orgId, "movements", index, productId, type],
    queryFn: async () => {
      let query = db()
        .from("stock_movements")
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      if (productId) query = query.eq("product_id", productId);
      if (type) query = query.eq("type", type as MovementType);
      return page(
        await query
          .order("created_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useRecordStock(orgId: string, productId: string) {
  return useMutation({
    mutationFn: async (input: z.input<typeof stockSchema>) => {
      assertWrite(await fetchAccess(orgId), "erp.stock.adjust", "erp");
      const v = stockSchema.parse(input);
      read(
        await db()
          .from("products")
          .select("id")
          .eq("org_id", orgId)
          .eq("id", productId)
          .single(),
      );
      read(
        await db()
          .from("warehouses")
          .select("id")
          .eq("org_id", orgId)
          .eq("id", v.warehouseId)
          .single(),
      );
      if (v.toWarehouseId)
        read(
          await db()
            .from("warehouses")
            .select("id")
            .eq("org_id", orgId)
            .eq("id", v.toWarehouseId)
            .single(),
        );
      result(
        await db().rpc("record_stock", {
          p_product: productId,
          p_warehouse: v.warehouseId,
          p_kind: v.action,
          p_quantity: v.quantity,
          p_note: v.note ?? null,
          p_to_warehouse: v.toWarehouseId ?? null,
          p_unit_cost: v.unitCost ?? null,
        }),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useSuppliers(orgId: string, index: number, search: string) {
  return useQuery({
    queryKey: ["erp", orgId, "suppliers", index, search],
    queryFn: async () =>
      page(
        await db()
          .from("suppliers")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .eq("is_active", true)
          .ilike("name", "%" + searchTerm(search) + "%")
          .order("name")
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function useSupplier(orgId: string, id?: string) {
  return useQuery({
    queryKey: ["erp", orgId, "supplier", id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from("suppliers")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .maybeSingle(),
      ),
  });
}
export function useSaveSupplier(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: z.input<typeof supplierSchema>;
    }) => {
      assertWrite(await fetchAccess(orgId), "erp.purchases.manage", "erp");
      const v = supplierSchema.parse(input);
      const values = {
        name: v.name,
        contact_person: v.contactPerson ?? null,
        phone: v.phone ?? null,
        email: v.email ?? null,
        gstin: v.gstin ?? null,
        state_code: v.stateCode ?? null,
        address: { city: v.city },
        notes: v.notes ?? null,
      };
      return id
        ? read(
            await db()
              .from("suppliers")
              .update(values)
              .eq("org_id", orgId)
              .eq("id", id)
              .select()
              .single(),
          )
        : read(
            await db()
              .from("suppliers")
              .insert({
                ...values,
                org_id: orgId,
                created_by: await currentUserId(),
              })
              .select()
              .single(),
          );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function usePurchaseOrders(
  orgId: string,
  index: number,
  status: string,
) {
  return useQuery({
    queryKey: ["erp", orgId, "orders", index, status],
    queryFn: async () => {
      let query = db()
        .from("purchase_orders")
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      if (status) query = query.eq("status", status as PoStatus);
      return page(
        await query
          .order("created_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function usePurchaseOrder(orgId: string, id?: string) {
  return useQuery({
    queryKey: ["erp", orgId, "order", id],
    enabled: !!id,
    queryFn: async () => {
      const order = result(
        await db()
          .from("purchase_orders")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .maybeSingle(),
      );
      if (!order) return null;
      const items = read(
        await db()
          .from("purchase_order_items")
          .select("*")
          .eq("org_id", orgId)
          .eq("po_id", id!)
          .order("position"),
      );
      return { order, items };
    },
  });
}
export function useSavePurchaseOrder(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: z.input<typeof purchaseOrderSchema>;
    }) => {
      assertWrite(await fetchAccess(orgId), "erp.purchases.manage", "erp");
      const v = purchaseOrderSchema.parse(input);
      if (
        !validDate(v.orderDate) ||
        (v.expectedDate && !validDate(v.expectedDate))
      )
        throw new Error("invalid_date");
      if (id) {
        const current = read(
          await db()
            .from("purchase_orders")
            .select("status")
            .eq("org_id", orgId)
            .eq("id", id)
            .single(),
        );
        if (current.status !== "draft") throw new Error("document_not_draft");
      }
      return read(
        await db().rpc("save_purchase_order", {
          p_id: id ?? null,
          p_header: {
            org_id: orgId,
            supplier_id: v.supplierId,
            warehouse_id: v.warehouseId,
            order_date: v.orderDate,
            expected_date: v.expectedDate,
            notes: v.notes,
          },
          p_items: v.items as Json,
        }),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function usePurchaseAction(orgId: string) {
  return useMutation({
    mutationFn: async (v: {
      id: string;
      action: "order" | "cancel" | "receive";
      lines?: { item_id: string; quantity: number }[];
    }) => {
      assertWrite(await fetchAccess(orgId), "erp.purchases.manage", "erp");
      read(
        await db()
          .from("purchase_orders")
          .select("id")
          .eq("org_id", orgId)
          .eq("id", v.id)
          .single(),
      );
      if (v.action === "order")
        return read(await db().rpc("order_purchase_order", { p_id: v.id }));
      if (v.action === "cancel") {
        result(await db().rpc("cancel_purchase_order", { p_id: v.id }));
        return null;
      }
      const lines = z
        .array(
          z.object({
            item_id: z.string().min(1),
            quantity: z.number().finite().positive(),
          }),
        )
        .min(1)
        .parse(v.lines);
      result(
        await db().rpc("receive_purchase_order", {
          p_id: v.id,
          p_lines: lines,
        }),
      );
      return null;
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useErpOverview(orgId: string) {
  return useQuery({
    queryKey: ["erp", orgId, "overview"],
    queryFn: async () => read(await db().rpc("erp_overview", { p_org: orgId })),
  });
}
