import { useState } from "react";
import { View } from "react-native";
import { Button, Input, ListItem, Sheet, Chips } from "@/components/ui";
import { PagedList } from "@/components/ui/PagedList";
import { useOrg } from "@/lib/org";
import { useProducts, useSuppliers } from "@/modules/erp/api";
import { useCustomerOptions } from "@/modules/crm/api";
import type { BillTo, ProductRow, SupplierRow } from "@/lib/database.types";
export function ProductPicker({
  onChoose,
  label = "Choose product",
}: {
  onChoose: (product: ProductRow) => void;
  label?: string;
}) {
  const { org, hasModule } = useOrg();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useProducts(
    org.id,
    search,
    page,
    true,
    open && hasModule("erp"),
  );
  if (!hasModule("erp")) return null;
  return (
    <>
      <Button title={label} variant="secondary" onPress={() => setOpen(true)} />
      <Sheet visible={open} title="Products" onClose={() => setOpen(false)}>
        <View style={{ height: 380 }}>
          <PagedList
            query={query}
            page={page}
            setPage={setPage}
            keyFor={(item) => item.id}
            header={
              <Input
                accessibilityLabel="Search products"
                value={search}
                onChangeText={(value) => {
                  setSearch(value);
                  setPage(0);
                }}
                placeholder="Name, SKU or barcode"
              />
            }
            render={(item) => (
              <ListItem
                title={item.name}
                description={item.sku || item.barcode || item.unit}
                onPress={() => {
                  onChoose(item);
                  setOpen(false);
                }}
              />
            )}
          />
        </View>
      </Sheet>
    </>
  );
}
export function CustomerPicker({
  onChoose,
}: {
  onChoose: (value: {
    contactId?: string;
    companyId?: string;
    billTo: BillTo;
  }) => void;
}) {
  const { org } = useOrg();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"contacts" | "companies">("contacts");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useCustomerOptions(org.id, kind, page, search, open);
  return (
    <>
      <Button
        title="Choose existing customer"
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} title="Customers" onClose={() => setOpen(false)}>
        <View style={{ height: 400 }}>
          <PagedList
            query={query}
            page={page}
            setPage={setPage}
            keyFor={(item) => item.id}
            header={
              <>
                <Chips
                  items={[
                    { label: "Contacts", value: "contacts" },
                    { label: "Companies", value: "companies" },
                  ]}
                  value={kind}
                  onChange={(value) => {
                    setKind(value);
                    setPage(0);
                  }}
                />
                <Input
                  accessibilityLabel="Search customers"
                  value={search}
                  onChangeText={(value) => {
                    setSearch(value);
                    setPage(0);
                  }}
                />
              </>
            }
            render={(item) => (
              <ListItem
                title={item.name}
                description={item.email || item.phone || ""}
                onPress={() => {
                  onChoose({
                    ...(kind === "contacts"
                      ? { contactId: item.id }
                      : { companyId: item.id }),
                    billTo: {
                      name: item.name,
                      email: item.email || undefined,
                      phone: item.phone || undefined,
                      ...("gstin" in item
                        ? {
                            gstin: item.gstin || undefined,
                            state_code: item.state_code || undefined,
                            ...item.address,
                          }
                        : {}),
                    },
                  });
                  setOpen(false);
                }}
              />
            )}
          />
        </View>
      </Sheet>
    </>
  );
}
export function SupplierPicker({
  value,
  onChoose,
}: {
  value: string;
  onChoose: (supplier: SupplierRow) => void;
}) {
  const { org } = useOrg();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const query = useSuppliers(org.id, page, search);
  return (
    <>
      <Button
        title={"Supplier: " + (value || "Choose")}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} title="Suppliers" onClose={() => setOpen(false)}>
        <View style={{ height: 380 }}>
          <PagedList
            query={query}
            page={page}
            setPage={setPage}
            keyFor={(item) => item.id}
            header={
              <Input
                accessibilityLabel="Search suppliers"
                value={search}
                onChangeText={(value) => {
                  setSearch(value);
                  setPage(0);
                }}
              />
            }
            render={(item) => (
              <ListItem
                title={item.name}
                description={item.phone || ""}
                onPress={() => {
                  onChoose(item);
                  setOpen(false);
                }}
              />
            )}
          />
        </View>
      </Sheet>
    </>
  );
}
