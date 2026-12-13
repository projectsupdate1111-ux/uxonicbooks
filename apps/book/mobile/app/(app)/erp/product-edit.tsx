import { useLocalSearchParams } from "expo-router";
import { ProductEdit } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductEdit id={id} />;
}
