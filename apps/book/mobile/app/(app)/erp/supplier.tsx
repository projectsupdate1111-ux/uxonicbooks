import { useLocalSearchParams } from "expo-router";
import { SupplierEdit } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SupplierEdit id={id} />;
}
