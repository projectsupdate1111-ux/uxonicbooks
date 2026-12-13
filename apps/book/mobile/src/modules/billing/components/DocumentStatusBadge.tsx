import { Badge } from "@/components/ui";
export function DocumentStatusBadge({ status }: { status: string }) {
  return <Badge label={status.replaceAll("_", " ")} />;
}
