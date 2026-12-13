import { useLocalSearchParams } from "expo-router";
import { EmployeeDetail } from "@/modules/hr/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EmployeeDetail id={id} />;
}
