import { useLocalSearchParams } from "expo-router";
import { QuotationDetailScreen } from "@/modules/billing/screens/QuotationDetailScreen";
export default function QuotationDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <QuotationDetailScreen id={id ?? ""} />;
}
