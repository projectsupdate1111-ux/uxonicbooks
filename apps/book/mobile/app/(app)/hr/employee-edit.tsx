import { useLocalSearchParams } from "expo-router";
import { EmployeeEdit } from "@/modules/hr/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EmployeeEdit id={id} />;
}
