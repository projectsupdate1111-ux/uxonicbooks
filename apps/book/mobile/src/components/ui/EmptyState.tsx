import { Card } from "./Card";
import { Text } from "./Text";
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card>
      <Text medium>{title}</Text>
      <Text tone="body" size="small">
        {description}
      </Text>
    </Card>
  );
}
