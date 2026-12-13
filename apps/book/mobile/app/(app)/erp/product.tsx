import { useLocalSearchParams } from "expo-router";
import { ProductDetail } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProductDetail id={id} />;
}
