import type { DocItemRow } from "@/lib/database.types";
import { Card, Text } from "@/components/ui";
import { formatRupees } from "@/lib/format";
export function LineItemRow({ item }: { item: DocItemRow }) {
  return (
    <Card>
      <Text medium>{item.description}</Text>
      <Text size="small">
        {item.quantity} {item.unit || ""} × {formatRupees(item.rate)} · GST{" "}
        {item.tax_rate}%
      </Text>
      <Text>{formatRupees(item.amount)}</Text>
    </Card>
  );
}
