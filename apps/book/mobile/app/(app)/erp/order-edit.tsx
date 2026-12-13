import { useLocalSearchParams } from "expo-router";
import { PurchaseEdit } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PurchaseEdit id={id} />;
}
