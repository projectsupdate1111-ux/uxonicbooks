import { View } from "react-native";
import { Text } from "@/components/ui";
import { formatRupees } from "@/lib/format";
import type { Totals } from "@/domain/billing";
export function DocumentTotals({
  totals,
  balance,
}: {
  totals: Totals;
  balance?: number;
}) {
  const rows = [
    ["Subtotal", totals.subtotal],
    ["Discount", -totals.discount_total],
    ["Taxable", totals.taxable_total],
    ["CGST", totals.cgst],
    ["SGST", totals.sgst],
    ["IGST", totals.igst],
    ["Round off", totals.round_off],
    ["Total", totals.total],
    ...(balance !== undefined ? [["Amount due", balance]] : []),
  ] as [string, number][];
  return (
    <View style={{ gap: 8 }}>
      {rows.map(([label, value]) => (
        <View
          key={label}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <Text medium={label === "Total"}>{label}</Text>
          <Text medium={label === "Total"}>{formatRupees(value)}</Text>
        </View>
      ))}
    </View>
  );
}
