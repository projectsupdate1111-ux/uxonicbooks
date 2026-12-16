import { useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { Package, Boxes, TriangleAlert, Plus, Warehouse, History, Truck, SlidersHorizontal } from "lucide-react-native";
import { DashboardHero, DashboardEmpty, MetricStrip, SectionHeading, ActionPill, QuickGrid, DashboardList, DashboardRow, compactMoney } from "@/modules/core/components/ModuleDashboard";
import {
  Button,
  Card,
  Text,
  ListItem,
  Input,
  ErrorState,
  Sheet,
} from "@/components/ui";
import {
  RecordForm,
  options,
  type FormField,
} from "@/components/ui/RecordForm";
import { Choice } from "@/components/ui/Choice";
import { TextField } from "@/components/ui/FormFields";
import { PagedList } from "@/components/ui/PagedList";
import { QueryState } from "@/components/ui/QueryState";
import { Screen } from "@/modules/core/components/Screen";
import {
  ProductPicker,
  SupplierPicker,
} from "@/modules/core/components/RecordPickers";
import { useOrg } from "@/lib/org";
import { today } from "@/lib/dates";
import { formatRupees, formatLabel } from "@/lib/format";
import type { ProductRow, SupplierRow } from "@/lib/database.types";
import { GST_RATES } from "@/domain/billing";
import { INDIAN_STATES } from "@/domain/india";
import {
  productSchema,
  supplierSchema,
  stockSchema,
  STOCK_ACTIONS,
  PO_STATUSES,
  MOVEMENT_TYPES,
} from "@/domain/erp";
import { BarcodeScanner } from "@/modules/billing/components/BarcodeScanner";
import {
  ItemEditor,
  itemDraft,
  itemInput,
  type ItemDraft,
} from "@/modules/billing/components/ItemEditor";
import {
  useProducts,
  useProduct,
  useSaveProduct,
  useCategories,
  useWarehouses,
  useSaveWarehouse,
  useStockLevels,
  useRecordStock,
  useMovements,
  useSuppliers,
  useSupplier,
  useSaveSupplier,
  usePurchaseOrders,
  usePurchaseOrder,
  useSavePurchaseOrder,
  usePurchaseAction,
  useNextBarcode,
  useErpOverview,
} from "./api";
export function ErpHome() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const overview = useErpOverview(org.id);
  const products = useProducts(org.id, "", 0);
  const go = (path: "products" | "stock-overview" | "settings" | "suppliers" | "orders" | "movements" | "warehouses") => router.push(("/(app)/erp/" + path) as "/(app)/erp/products");
  return (
    <Screen title="ERP" dashboardHeader compact>
      <View style={{ gap: 14 }}>
        <DashboardHero module="ERP" title="Know what's in stock." description="Your products, stock and suppliers at a glance." Icon={Package} />
        <QueryState query={overview}>{(x) => <MetricStrip items={[
          { label: "Products", value: String(x.products), Icon: Package, onPress: () => go("products") },
          { label: "Stock Value", value: compactMoney(x.stock_value), Icon: Boxes, onPress: () => go("stock-overview") },
          { label: "Low Stock", value: String(x.low_stock_count), Icon: TriangleAlert, onPress: () => go("stock-overview") },
        ]} />}</QueryState>
        <ActionPill title="Add Product" Icon={Plus} disabled={!canWrite("erp.products.manage")} onPress={() => router.push("/(app)/erp/product-edit")} />
        <View><SectionHeading title="Product Inventory" onPress={() => go("products")} /><DashboardList>
          {products.data?.rows.slice(0, 3).map((product) => <DashboardRow key={product.id} title={product.name} subtitle={product.sku || product.unit} right={formatRupees(product.sale_price)} Icon={Package} onPress={() => router.push({ pathname: "/(app)/erp/product", params: { id: product.id } })} />)}
          {products.data?.rows.length === 0 && <DashboardEmpty message="Your products will appear here." Icon={Package} />}
          {products.isError && <Text>Could not load products</Text>}
        </DashboardList></View>
        <QuickGrid items={[
          { title: "Products", Icon: Package, onPress: () => go("products") },
          { title: "Stock", Icon: Warehouse, onPress: () => go("stock-overview") },
          { title: "Stock History", Icon: History, onPress: () => go("movements") },
          { title: "Purchase Orders", Icon: Boxes, onPress: () => go("orders") },
          { title: "Suppliers", Icon: Truck, onPress: () => go("suppliers") },
          { title: "Settings", Icon: SlidersHorizontal, onPress: () => go("settings") },
        ]} />
      </View>
    </Screen>
  );
}
export function Products() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [scan, setScan] = useState(false);
  const query = useProducts(org.id, search, page);
  return (
    <Screen title="Products" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="Add Product"
              disabled={!canWrite("erp.products.manage")}
              onPress={() => router.push("/(app)/erp/product-edit")}
            />
            <Input
              accessibilityLabel="Search products"
              placeholder="Name, SKU or barcode"
              value={search}
              onChangeText={(v) => {
                setSearch(v);
                setPage(0);
              }}
            />
            <Button
              title="Scan Barcode"
              variant="secondary"
              onPress={() => setScan(true)}
            />
          </>
        }
        render={(x) => (
          <ListItem
            title={x.name}
            description={formatRupees(x.sale_price) + " · " + (x.sku || x.unit)}
            onPress={() =>
              router.push({
                pathname: "/(app)/erp/product",
                params: { id: x.id },
              })
            }
          />
        )}
      />
      <BarcodeScanner
        visible={scan}
        onClose={() => setScan(false)}
        onScanned={(v) => {
          setSearch(v);
          setPage(0);
          setScan(false);
        }}
      />
    </Screen>
  );
}
export function ProductDetail({ id }: { id: string }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const query = useProduct(org.id, id);
  const levels = useStockLevels(org.id, id);
  const warehouses = useWarehouses(org.id);
  return (
    <Screen title="Product" back>
      <QueryState query={query}>
        {(x) => (
          <>
            <Card>
              <Text size="title">{x.name}</Text>
              <Text>
                {formatRupees(x.sale_price)} / {x.unit}
              </Text>
              <Text>
                SKU {x.sku || "—"} · Barcode {x.barcode || "—"}
              </Text>
              <Text>
                GST {x.tax_rate}% · HSN {x.hsn_sac || "—"}
              </Text>
              <Text>{x.description}</Text>
            </Card>
            <Button
              title="Edit Product"
              disabled={!canWrite("erp.products.manage")}
              onPress={() =>
                router.push({
                  pathname: "/(app)/erp/product-edit",
                  params: { id },
                })
              }
            />
            {x.track_stock && (
              <>
                <Text medium>Stock by warehouse</Text>
                <QueryState query={levels}>
                  {(rows) => (
                    <>
                      {rows.length === 0 && <Text>No stock recorded.</Text>}
                      {rows.map((row) => (
                        <ListItem
                          key={row.warehouse_id}
                          title={
                            warehouses.data?.find(
                              (w) => w.id === row.warehouse_id,
                            )?.name || "Warehouse"
                          }
                          description={row.quantity + " " + x.unit}
                        />
                      ))}
                    </>
                  )}
                </QueryState>
                <Button
                  title="Adjust Stock"
                  disabled={!canWrite("erp.stock.adjust")}
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/erp/stock",
                      params: { id },
                    })
                  }
                />
                <Button
                  title="Stock History"
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/erp/movements",
                      params: { id },
                    })
                  }
                />
              </>
            )}
          </>
        )}
      </QueryState>
    </Screen>
  );
}
export function ProductEdit({ id }: { id?: string }) {
  const { org } = useOrg();
  const query = useProduct(org.id, id);
  return (
    <Screen title={id ? "Edit Product" : "New Product"} back>
      {id ? (
        <QueryState query={query}>
          {(x) => <ProductForm key={id} row={x} />}
        </QueryState>
      ) : (
        <ProductForm />
      )}
    </Screen>
  );
}
function ProductForm({ row }: { row?: ProductRow }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const save = useSaveProduct(org.id);
  const categories = useCategories(org.id);
  const barcode = useNextBarcode(org.id);
  const [generated, setGenerated] = useState<string | undefined>();
  const [scan, setScan] = useState(false);
  const fields: FormField[] = [
    { key: "name", label: "Product name" },
    { key: "type", label: "Type", options: options(["goods", "service"]) },
    { key: "sku", label: "SKU" },
    { key: "barcode", label: "Barcode" },
    {
      key: "categoryId",
      label: "Category",
      optional: true,
      options: (categories.data || []).map((x) => ({
        value: x.id,
        label: x.name,
      })),
    },
    { key: "unit", label: "Sales unit" },
    { key: "hsnSac", label: "HSN / SAC" },
    {
      key: "taxRate",
      label: "GST rate",
      options: GST_RATES.map((x) => ({ value: String(x), label: x + "%" })),
    },
    { key: "salePrice", label: "Selling price (INR)", type: "number" },
    { key: "purchasePrice", label: "Purchase price (INR)", type: "number" },
    { key: "mrp", label: "MRP (INR)", type: "number" },
    { key: "purchaseUnit", label: "Purchase unit" },
    {
      key: "unitsPerPurchase",
      label: "Sales units per purchase unit",
      type: "number",
    },
    { key: "trackStock", label: "Track stock", type: "boolean" },
    { key: "reorderLevel", label: "Reorder level", type: "number" },
    { key: "description", label: "Description", type: "multiline" },
  ];
  return (
    <>
      <Text>Generate a barcode or scan an existing product label.</Text>
      <Button
        title="Generate barcode"
        loading={barcode.isPending}
        disabled={!canWrite("erp.products.manage")}
        onPress={() => barcode.mutate(undefined, { onSuccess: setGenerated })}
      />
      <Button
        title="Scan existing barcode"
        variant="secondary"
        onPress={() => setScan(true)}
      />
      <BarcodeScanner
        visible={scan}
        onClose={() => setScan(false)}
        onScanned={(v) => {
          setGenerated(v);
          setScan(false);
        }}
      />
      {barcode.isError && <ErrorState error={barcode.error} />}
      <RecordForm
        overrides={generated ? { barcode: generated } : {}}
        fields={fields}
        defaults={{
          name: row?.name || "",
          type: row?.type || "goods",
          sku: row?.sku || "",
          barcode: generated ?? row?.barcode ?? "",
          categoryId: row?.category_id || "",
          unit: row?.unit || "nos",
          hsnSac: row?.hsn_sac || "",
          taxRate: String(row?.tax_rate || 0),
          salePrice: row?.sale_price || 0,
          purchasePrice: row?.purchase_price || 0,
          mrp: row?.mrp ?? "",
          purchaseUnit: row?.purchase_unit || "",
          unitsPerPurchase: row?.units_per_purchase ?? "",
          trackStock: row?.track_stock ?? true,
          reorderLevel: row?.reorder_level || 0,
          description: row?.description || "",
        }}
        schema={productSchema}
        pending={save.isPending}
        error={save.error}
        disabled={!canWrite("erp.products.manage")}
        onSave={(input) =>
          save.mutate(
            { id: row?.id, input: productSchema.parse(input) },
            {
              onSuccess: (x) =>
                router.replace({
                  pathname: "/(app)/erp/product",
                  params: { id: x.id },
                }),
            },
          )
        }
      />
    </>
  );
}
export function StockForm({ id }: { id: string }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const warehouses = useWarehouses(org.id);
  const save = useRecordStock(org.id, id);
  const opts = (warehouses.data || []).map((x) => ({
    value: x.id,
    label: x.name,
  }));
  return (
    <Screen title="Record stock" back>
      <Text>
        A count sets the exact quantity. Transfers move stock between
        warehouses.
      </Text>
      <RecordForm
        schema={stockSchema}
        defaults={{
          action: "in",
          warehouseId: "",
          toWarehouseId: "",
          quantity: "",
          unitCost: "",
          note: "",
        }}
        fields={[
          { key: "action", label: "Action", options: options(STOCK_ACTIONS) },
          { key: "warehouseId", label: "Warehouse", options: opts },
          {
            key: "toWarehouseId",
            label: "Transfer destination",
            options: opts,
            optional: true,
          },
          { key: "quantity", label: "Quantity", type: "number" },
          { key: "unitCost", label: "Unit cost (INR)", type: "number" },
          { key: "note", label: "Reason / note" },
        ]}
        pending={save.isPending}
        error={save.error}
        disabled={!canWrite("erp.stock.adjust")}
        onSave={(v) =>
          save.mutate(stockSchema.parse(v), { onSuccess: () => router.back() })
        }
      />
    </Screen>
  );
}
export function Movements({ id = "" }: { id?: string }) {
  const { org } = useOrg();
  const [page, setPage] = useState(0);
  const [type, setType] = useState("");
  const query = useMovements(org.id, page, id, type);
  return (
    <Screen title="Stock Movements" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <Choice
            label="Movement type"
            value={type}
            options={options(MOVEMENT_TYPES)}
            optional
            onChange={(v) => {
              setType(v);
              setPage(0);
            }}
          />
        }
        render={(x) => (
          <ListItem
            title={formatLabel(x.type) + " · " + x.quantity}
            description={
              new Date(x.created_at).toLocaleString() + " · " + (x.note || "")
            }
          />
        )}
      />
    </Screen>
  );
}
export function Warehouses() {
  const { org, canWrite } = useOrg();
  const query = useWarehouses(org.id);
  const save = useSaveWarehouse(org.id);
  const [name, setName] = useState("");
  return (
    <Screen title="Warehouses" back>
      <QueryState query={query}>
        {(rows) => (
          <>
            {rows.map((x) => (
              <ListItem key={x.id} title={x.name} />
            ))}
          </>
        )}
      </QueryState>
      <TextField label="New warehouse name" value={name} onChange={setName} />
      {save.isError && <ErrorState error={save.error} />}
      <Button
        title="Add warehouse"
        disabled={!canWrite("erp.products.manage")}
        loading={save.isPending}
        onPress={() => save.mutate(name, { onSuccess: () => setName("") })}
      />
    </Screen>
  );
}
export function Suppliers() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const query = useSuppliers(org.id, page, search);
  return (
    <Screen title="Suppliers" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="Add supplier"
              disabled={!canWrite("erp.purchases.manage")}
              onPress={() => router.push("/(app)/erp/supplier")}
            />
            <Input
              accessibilityLabel="Search suppliers"
              value={search}
              onChangeText={(v) => {
                setSearch(v);
                setPage(0);
              }}
            />
          </>
        }
        render={(x) => (
          <ListItem
            title={x.name}
            description={x.phone || x.email || ""}
            onPress={() =>
              router.push({
                pathname: "/(app)/erp/supplier",
                params: { id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function SupplierEdit({ id }: { id?: string }) {
  const { org } = useOrg();
  const query = useSupplier(org.id, id);
  return (
    <Screen title={id ? "Supplier" : "New supplier"} back>
      {id ? (
        <QueryState query={query}>
          {(row) => <SupplierForm row={row} />}
        </QueryState>
      ) : (
        <SupplierForm />
      )}
    </Screen>
  );
}
function SupplierForm({ row }: { row?: SupplierRow }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const save = useSaveSupplier(org.id);
  return (
    <RecordForm
      schema={supplierSchema}
      defaults={{
        name: row?.name || "",
        contactPerson: row?.contact_person || "",
        phone: row?.phone || "",
        email: row?.email || "",
        gstin: row?.gstin || "",
        stateCode: row?.state_code || "",
        city: row?.address.city || "",
        notes: row?.notes || "",
      }}
      fields={[
        { key: "name", label: "Supplier name" },
        { key: "contactPerson", label: "Contact person" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "gstin", label: "GSTIN" },
        {
          key: "stateCode",
          label: "State",
          optional: true,
          options: INDIAN_STATES.map(([value, label]) => ({ value, label })),
        },
        { key: "city", label: "City" },
        { key: "notes", label: "Notes", type: "multiline" },
      ]}
      pending={save.isPending}
      error={save.error}
      disabled={!canWrite("erp.purchases.manage")}
      onSave={(input) =>
        save.mutate(
          { id: row?.id, input: supplierSchema.parse(input) },
          { onSuccess: () => router.back() },
        )
      }
    />
  );
}
export function PurchaseOrders() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const query = usePurchaseOrders(org.id, page, status);
  return (
    <Screen title="Purchase Orders" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="New purchase order"
              disabled={!canWrite("erp.purchases.manage")}
              onPress={() => router.push("/(app)/erp/order-edit")}
            />
            <Choice
              label="Status"
              value={status}
              optional
              options={options(PO_STATUSES)}
              onChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            />
          </>
        }
        render={(x) => (
          <ListItem
            title={x.number || "Draft purchase order"}
            description={formatLabel(x.status) + " · " + formatRupees(x.total)}
            onPress={() =>
              router.push({
                pathname: "/(app)/erp/order",
                params: { id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function PurchaseDetail({ id }: { id: string }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const query = usePurchaseOrder(org.id, id);
  const action = usePurchaseAction(org.id);
  const [confirm, setConfirm] = useState<"order" | "cancel" | "receive" | null>(
    null,
  );
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  return (
    <Screen title="Purchase Order" back>
      <QueryState query={query}>
        {({ order, items }) => (
          <>
            <Card>
              <Text size="title">{order.number || "Draft"}</Text>
              <Text>
                {formatLabel(order.status)} · {order.order_date}
              </Text>
              <Text>{formatRupees(order.total)}</Text>
            </Card>
            {items.map((x) => (
              <ListItem
                key={x.id}
                title={x.description}
                description={
                  "Ordered " +
                  x.quantity +
                  " · Received " +
                  x.received_qty +
                  " · " +
                  formatRupees(x.amount)
                }
              />
            ))}
            {canWrite("erp.purchases.manage") && (
              <>
                {order.status === "draft" && (
                  <>
                    <Button
                      title="Edit draft"
                      onPress={() =>
                        router.push({
                          pathname: "/(app)/erp/order-edit",
                          params: { id },
                        })
                      }
                    />
                    <Button
                      title="Place order"
                      onPress={() => setConfirm("order")}
                    />
                  </>
                )}
                {["ordered", "partially_received"].includes(order.status) && (
                  <Button
                    title="Receive items"
                    onPress={() => {
                      setQuantities(
                        Object.fromEntries(
                          items.map((x) => [
                            x.id,
                            String(x.quantity - x.received_qty),
                          ]),
                        ),
                      );
                      setConfirm("receive");
                    }}
                  />
                )}
                {["draft", "ordered"].includes(order.status) && (
                  <Button
                    title="Cancel order"
                    variant="danger"
                    onPress={() => setConfirm("cancel")}
                  />
                )}
              </>
            )}
          </>
        )}
      </QueryState>
      <Sheet
        visible={!!confirm}
        title={
          confirm === "receive" ? "Receive stock" : "Confirm purchase action"
        }
        onClose={() => setConfirm(null)}
      >
        {confirm === "receive" ? (
          query.data?.items
            .filter((x) => x.quantity > x.received_qty)
            .map((x) => (
              <TextField
                key={x.id}
                label={
                  x.description +
                  " (remaining " +
                  (x.quantity - x.received_qty) +
                  ")"
                }
                numeric
                value={quantities[x.id] || "0"}
                onChange={(v) => setQuantities({ ...quantities, [x.id]: v })}
              />
            ))
        ) : (
          <Text>
            {confirm === "order"
              ? "Place this order with its current items?"
              : "Cancel this purchase order?"}
          </Text>
        )}
        {action.isError && <ErrorState error={action.error} />}
        <Button
          title="Confirm"
          loading={action.isPending}
          disabled={
            confirm === "receive" &&
            query.data?.items.some(
              (x) =>
                !Number.isFinite(Number(quantities[x.id])) ||
                Number(quantities[x.id]) < 0 ||
                Number(quantities[x.id]) > x.quantity - x.received_qty,
            )
          }
          onPress={() => {
            if (confirm)
              action.mutate(
                {
                  id,
                  action: confirm,
                  lines: Object.entries(quantities)
                    .filter(([, q]) => Number(q) > 0)
                    .map(([item_id, q]) => ({ item_id, quantity: Number(q) })),
                },
                { onSuccess: () => setConfirm(null) },
              );
          }}
        />
      </Sheet>
    </Screen>
  );
}
export function PurchaseEdit({ id }: { id?: string }) {
  const { org } = useOrg();
  const query = usePurchaseOrder(org.id, id);
  return (
    <Screen title="Purchase Order Draft" back>
      {id ? (
        <QueryState query={query}>
          {(data) => <PurchaseForm initial={data} />}
        </QueryState>
      ) : (
        <PurchaseForm />
      )}
    </Screen>
  );
}
function PurchaseForm({
  initial,
}: {
  initial?: NonNullable<ReturnType<typeof usePurchaseOrder>["data"]>;
}) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const save = useSavePurchaseOrder(org.id);
  const warehouses = useWarehouses(org.id);
  const [supplier, setSupplier] = useState(initial?.order.supplier_id || "");
  const [supplierName, setSupplierName] = useState(
    initial ? "Selected supplier" : "",
  );
  const [warehouse, setWarehouse] = useState(initial?.order.warehouse_id || "");
  const [date, setDate] = useState(initial?.order.order_date || today());
  const [expected, setExpected] = useState(initial?.order.expected_date || "");
  const [notes, setNotes] = useState(initial?.order.notes || "");
  const [items, setItems] = useState<ItemDraft[]>(
    initial?.items.map((x) => ({
      ...itemDraft(),
      product_id: x.product_id,
      description: x.description,
      quantity: String(x.quantity),
      rate: String(x.rate),
      tax_rate: String(x.tax_rate),
    })) || [],
  );
  return (
    <>
      <SupplierPicker
        value={supplierName}
        onChoose={(x) => {
          setSupplier(x.id);
          setSupplierName(x.name);
        }}
      />
      <Choice
        label="Warehouse"
        value={warehouse}
        options={(warehouses.data || []).map((x) => ({
          value: x.id,
          label: x.name,
        }))}
        onChange={setWarehouse}
      />
      <TextField
        label="Order date (YYYY-MM-DD)"
        value={date}
        onChange={setDate}
      />
      <TextField
        label="Expected date (YYYY-MM-DD)"
        value={expected}
        onChange={setExpected}
      />
      {items.map((item, index) => (
        <ItemEditor
          purchase
          key={item.key}
          item={item}
          index={index}
          onChange={(v) =>
            setItems(items.map((x) => (x.key === item.key ? v : x)))
          }
          onRemove={() => setItems(items.filter((x) => x.key !== item.key))}
        />
      ))}
      <ProductPicker
        onChoose={(p) => setItems([...items, itemDraft(p, true)])}
      />
      <TextField label="Notes" value={notes} onChange={setNotes} multiline />
      {save.isError && <ErrorState error={save.error} />}
      <Button
        title="Save purchase draft"
        disabled={!canWrite("erp.purchases.manage")}
        loading={save.isPending}
        onPress={() =>
          save.mutate(
            {
              id: initial?.order.id,
              input: {
                supplierId: supplier,
                warehouseId: warehouse,
                orderDate: date,
                expectedDate: expected,
                notes,
                items: items.map((x) => ({
                  ...itemInput(x),
                  product_id: x.product_id,
                })),
              },
            },
            {
              onSuccess: (id) =>
                router.replace({
                  pathname: "/(app)/erp/order",
                  params: { id },
                }),
            },
          )
        }
      />
    </>
  );
}
