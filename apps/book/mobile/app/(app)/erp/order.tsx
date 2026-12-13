import { useLocalSearchParams } from "expo-router";
import { PurchaseDetail } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PurchaseDetail id={id} />;
}
