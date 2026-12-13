import { Card } from "./Card";
import { Text } from "./Text";
export function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, alignItems: "center", paddingVertical: 14, gap: 4 }}>
      <Text size="heading" medium>
        {value}
      </Text>
      <Text size="caption" tone="muted" numberOfLines={1}>
        {label}
      </Text>
    </Card>
  );
}
