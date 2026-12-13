import { useLocalSearchParams } from "expo-router";
import { Payslip } from "@/modules/hr/screens";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Payslip id={id} />;
}
