import { useState } from "react";
import { useRouter } from "expo-router";
import { Button, Text, ErrorState } from "@/components/ui";
import { TextField } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { Screen } from "@/modules/core/components/Screen";
import { ProductPicker } from "@/modules/core/components/RecordPickers";
import { useOrg } from "@/lib/org";
import { useBarcodeProduct } from "@/modules/erp/api";
import { useInstantBill } from "../api";
import { BarcodeScanner } from "../components/BarcodeScanner";
import {
  ItemEditor,
  itemDraft,
  itemInput,
  type ItemDraft,
} from "../components/ItemEditor";
import { DocumentTotals } from "../components/DocumentTotals";
import { computeTotals } from "@/domain/billing";
export function InstantBillScreen() {
  const { org, canWrite, hasModule } = useOrg();
  const router = useRouter();
  const save = useInstantBill(org.id);
  const lookup = useBarcodeProduct(org.id);
  const [scan, setScan] = useState(false);
  const [items, setItems] = useState<ItemDraft[]>([]);
  const [name, setName] = useState("Walk-in customer");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<"cash" | "upi" | "card">("cash");
  const [tendered, setTendered] = useState("");
  const [missing, setMissing] = useState(false);
  const totals = computeTotals(items.map(itemInput), false);
  return (
    <Screen title="Instant bill" back>
      <TextField label="Customer name" value={name} onChange={setName} />
      <TextField label="Phone" value={phone} onChange={setPhone} />
      <ProductPicker onChoose={(p) => setItems([...items, itemDraft(p)])} />
      <Button
        title="Scan barcode"
        disabled={!hasModule("erp")}
        onPress={() => setScan(true)}
      />
      <BarcodeScanner
        visible={scan}
        onClose={() => setScan(false)}
        onScanned={(code) => {
          setScan(false);
          lookup.mutate(code, {
            onSuccess: (p) => {
              setMissing(!p);
              if (p) setItems((x) => [...x, itemDraft(p)]);
            },
          });
        }}
      />
      {missing && <Text>No active product matches this barcode.</Text>}
      {lookup.isError && <ErrorState error={lookup.error} />}
      {items.map((item, index) => (
        <ItemEditor
          key={item.key}
          item={item}
          index={index}
          onChange={(v) =>
            setItems(items.map((x) => (x.key === item.key ? v : x)))
          }
          onRemove={() => setItems(items.filter((x) => x.key !== item.key))}
        />
      ))}
      <DocumentTotals totals={totals} />
      <Choice
        label="Payment method"
        value={method}
        options={["cash", "upi", "card"].map((value) => ({
          value,
          label: value,
        }))}
        onChange={(v) => setMethod(v as typeof method)}
      />
      {method === "cash" && (
        <>
          <TextField
            label="Cash received (INR)"
            numeric
            value={tendered}
            onChange={setTendered}
          />
          <Text>
            Change: INR{" "}
            {Math.max(0, Number(tendered) - totals.total).toFixed(2)}
          </Text>
        </>
      )}
      {save.isError && <ErrorState error={save.error} />}
      <Button
        title="Complete paid sale"
        loading={save.isPending}
        disabled={
          !canWrite("billing.documents.create") ||
          !items.length ||
          (method === "cash" && Number(tendered) < totals.total)
        }
        onPress={() =>
          save.mutate(
            {
              name,
              phone,
              method,
              tendered: method === "cash" ? Number(tendered) : undefined,
              items: items.map(itemInput),
            },
            {
              onSuccess: (x) =>
                router.replace({
                  pathname: "/(app)/billing/invoice/[id]",
                  params: { id: x.id },
                }),
            },
          )
        }
      />
    </Screen>
  );
}
