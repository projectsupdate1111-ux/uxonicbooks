import { useLocalSearchParams } from "expo-router";
import { InvoiceDetailScreen } from "@/modules/billing/screens/InvoiceDetailScreen";
export default function InvoiceDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <InvoiceDetailScreen id={id ?? ""} />;
}
