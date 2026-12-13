import { useLocalSearchParams } from "expo-router";
import { Movements } from "@/modules/erp/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Movements id={id} />;
}
