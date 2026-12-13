import { useLocalSearchParams } from "expo-router";
import { Attendance } from "@/modules/hr/screens";
import { MonthlyAttendanceScreen } from "@/modules/hr/MonthlyAttendanceScreen";
export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return id ? <Attendance id={id} /> : <MonthlyAttendanceScreen />;
}
