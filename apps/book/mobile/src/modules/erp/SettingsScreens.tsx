import { useState } from "react";
import { Alert, View } from "react-native";
import { useRouter } from "expo-router";
import { useOrg } from "@/lib/org";
import { friendlyError } from "@/lib/errors";
import { formatRupees } from "@/lib/format";
import { Screen } from "@/modules/core/components/Screen";
import { Button, Card, ErrorState, Input, ListItem, Skeleton, Text, useToast } from "@/components/ui";
import { Choice } from "@/components/ui/Choice";
import { Toggle } from "@/components/ui/FormFields";
import { useAllStockLevels, useCategories, useDeleteCategory, useInventoryWarehouses, useSaveCategory, useSaveWarehouse, useUpdateWarehouse } from "./api";

export function InventorySettingsScreen() {
  const { org, can, canWrite } = useOrg();
  const allowed = can("erp.products.manage");
  const writable = canWrite("erp.products.manage");
  const toast = useToast();
  const warehouses = useInventoryWarehouses(org.id);
  const categories = useCategories(org.id);
  const addWarehouse = useSaveWarehouse(org.id);
  const updateWarehouse = useUpdateWarehouse(org.id);
  const addCategory = useSaveCategory(org.id);
  const deleteCategory = useDeleteCategory(org.id);
  const [warehouseName, setWarehouseName] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  return <Screen title="Inventory settings" back>
    {!allowed ? <Text tone="muted">You do not have permission to manage inventory settings.</Text> : <>
      <Text tone="body">Godowns, branches and product categories.</Text>
      <Card>
        <Text size="title" medium>Godowns & branches</Text>
        <Text size="caption" tone="muted">Stock is kept per godown. Invoices use the default unless you choose another.</Text>
        {warehouses.isPending ? <Skeleton /> : warehouses.isError ? <ErrorState error={warehouses.error} onRetry={() => void warehouses.refetch()} /> : warehouses.data?.map((warehouse) => <Card key={warehouse.id}>
          <Input accessibilityLabel={`Godown name ${warehouse.name}`} value={names[warehouse.id] ?? warehouse.name} onChangeText={(value) => setNames((current) => ({ ...current, [warehouse.id]: value }))} maxLength={80} editable={writable} />
          {warehouse.is_default ? <Text size="caption">Default godown</Text> : <Toggle label="Active" value={warehouse.is_active} disabled={!writable} onChange={(active) => { void updateWarehouse.mutateAsync({ id: warehouse.id, active }).catch((error) => toast(friendlyError(error))); }} />}
          {writable && <Button title="Save name" variant="secondary" disabled={!(names[warehouse.id] ?? "").trim() || names[warehouse.id]?.trim() === warehouse.name} onPress={() => { void updateWarehouse.mutateAsync({ id: warehouse.id, name: names[warehouse.id] }).then(() => toast("Godown saved")).catch((error) => toast(friendlyError(error))); }} />}
        </Card>)}
        {writable && <>
          <Input accessibilityLabel="New godown name" placeholder="New godown or branch" value={warehouseName} onChangeText={setWarehouseName} maxLength={80} />
          <Button title="Add godown" disabled={!warehouseName.trim()} loading={addWarehouse.isPending} onPress={() => { void addWarehouse.mutateAsync(warehouseName).then(() => { setWarehouseName(""); toast("Godown added"); }).catch((error) => toast(friendlyError(error))); }} />
        </>}
      </Card>
      <Card>
        <Text size="title" medium>Categories</Text>
        <Text size="caption" tone="muted">Group products for filtering and reports.</Text>
        {categories.isPending ? <Skeleton /> : categories.isError ? <ErrorState error={categories.error} onRetry={() => void categories.refetch()} /> : categories.data?.map((category) => <View key={category.id} style={{ gap: 8 }}>
          <Text>{category.name}</Text>
          {writable && <Button title={`Delete ${category.name}`} variant="danger" onPress={() => Alert.alert("Delete category?", "Products using this category may prevent deletion.", [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => { void deleteCategory.mutateAsync(category.id).catch((error) => toast(friendlyError(error))); } },
          ])} />}
        </View>)}
        {writable && <>
          <Input accessibilityLabel="New category" placeholder="New category" value={categoryName} onChangeText={setCategoryName} maxLength={80} />
          <Button title="Add category" disabled={!categoryName.trim()} loading={addCategory.isPending} onPress={() => { void addCategory.mutateAsync(categoryName).then(() => { setCategoryName(""); toast("Category added"); }).catch((error) => toast(friendlyError(error))); }} />
        </>}
      </Card>
    </>}
  </Screen>;
}

export function StockOverviewScreen() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState("");
  const [search, setSearch] = useState("");
  const warehouses = useInventoryWarehouses(org.id);
  const stock = useAllStockLevels(org.id, warehouseId);
  const rows = (stock.data ?? []).filter((row) => row.name.toLowerCase().includes(search.trim().toLowerCase()) || (row.sku ?? "").toLowerCase().includes(search.trim().toLowerCase()));
  const value = rows.reduce((total, row) => total + row.quantity * Number(row.purchase_price), 0);
  const low = rows.filter((row) => row.reorder_level > 0 && row.quantity <= row.reorder_level).length;
  return <Screen title="Stock" back>
    <Text tone="body">Current stock by product and godown.</Text>
    <Choice label="Godown" value={warehouseId} optional options={(warehouses.data ?? []).map((warehouse) => ({ value: warehouse.id, label: warehouse.name }))} onChange={setWarehouseId} />
    <Input accessibilityLabel="Search stock" placeholder="Search product or SKU" value={search} onChangeText={setSearch} />
    {stock.isPending ? <Skeleton /> : stock.isError ? <ErrorState error={stock.error} onRetry={() => void stock.refetch()} /> : <>
      <Card><Text medium>Stock value: {formatRupees(value)}</Text><Text>Items in stock: {rows.filter((row) => row.quantity > 0).length}</Text><Text>Low stock: {low}</Text></Card>
      {rows.map((row) => <View key={row.id} style={{ gap: 7 }}>
        <ListItem title={row.name} description={`${row.quantity} ${row.unit} · ${formatRupees(row.quantity * Number(row.purchase_price))}${row.reorder_level > 0 && row.quantity <= row.reorder_level ? " · Low stock" : ""}`} onPress={() => router.push({ pathname: "/(app)/erp/product", params: { id: row.id } })} />
        {canWrite("erp.stock.adjust") && <Button title={`Update ${row.name} stock`} variant="secondary" onPress={() => router.push({ pathname: "/(app)/erp/stock", params: { id: row.id } })} />}
      </View>)}
      {!rows.length && <Text tone="muted">No stock for this selection.</Text>}
    </>}
    <Button title="Stock history" variant="secondary" onPress={() => router.push("/(app)/erp/movements")} />
  </Screen>;
}
