import { View } from "react-native";
import { Button, Card, Text } from "@/components/ui";
import { TextField } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { GST_RATES } from "@/domain/billing";
import type { ProductRow, DocItemRow } from "@/lib/database.types";
export type ItemDraft = {
  key: string;
  product_id: string;
  description: string;
  quantity: string;
  rate: string;
  discount_pct: string;
  tax_rate: string;
  unit: string;
  hsn_sac: string;
};
let nextKey = 0;
export function itemDraft(product?: ProductRow, purchase = false): ItemDraft {
  return {
    key: String(++nextKey),
    product_id: product?.id || "",
    description: product?.name || "",
    quantity: "1",
    rate: String(
      product ? (purchase ? product.purchase_price : product.sale_price) : 0,
    ),
    discount_pct: "0",
    tax_rate: String(product?.tax_rate || 0),
    unit: product?.unit || "nos",
    hsn_sac: product?.hsn_sac || "",
  };
}
export function fromItem(item: DocItemRow): ItemDraft {
  return {
    key: String(++nextKey),
    product_id: item.product_id || "",
    description: item.description,
    quantity: String(item.quantity),
    rate: String(item.rate),
    discount_pct: String(item.discount_pct),
    tax_rate: String(item.tax_rate),
    unit: item.unit || "",
    hsn_sac: item.hsn_sac || "",
  };
}
export function itemInput(item: ItemDraft) {
  return {
    product_id: item.product_id || undefined,
    description: item.description,
    quantity: Number(item.quantity),
    rate: Number(item.rate),
    discount_pct: Number(item.discount_pct),
    tax_rate: Number(item.tax_rate),
    unit: item.unit,
    hsn_sac: item.hsn_sac || undefined,
  };
}
export function ItemEditor({
  item,
  index,
  onChange,
  onRemove,
  purchase = false,
}: {
  item: ItemDraft;
  index: number;
  onChange: (value: ItemDraft) => void;
  onRemove: () => void;
  purchase?: boolean;
}) {
  const field = (key: keyof ItemDraft) => (value: string) =>
    onChange({ ...item, [key]: value });
  return (
    <Card>
      <Text medium>Item {index + 1}</Text>
      <TextField
        label="Description"
        value={item.description}
        onChange={field("description")}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <TextField
            label="Quantity"
            numeric
            value={item.quantity}
            onChange={field("quantity")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <TextField
            label="Rate (₹)"
            numeric
            value={item.rate}
            onChange={field("rate")}
          />
        </View>
      </View>
      {!purchase && (
        <TextField
          label="Discount (%)"
          numeric
          value={item.discount_pct}
          onChange={field("discount_pct")}
        />
      )}
      <Choice
        label="GST rate"
        value={item.tax_rate}
        options={GST_RATES.map((rate) => ({
          value: String(rate),
          label: rate + "%",
        }))}
        onChange={field("tax_rate")}
      />
      <TextField
        label="HSN / SAC"
        value={item.hsn_sac}
        onChange={field("hsn_sac")}
      />
      <Button
        title={"Remove item " + (index + 1)}
        variant="secondary"
        onPress={onRemove}
      />
    </Card>
  );
}
