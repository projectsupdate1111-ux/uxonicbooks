import { useLocalSearchParams } from "expo-router";
import { StockForm } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <StockForm id={id} />;
}
