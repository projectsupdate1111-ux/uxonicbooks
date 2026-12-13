import { useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react-native";
import { Screen } from "@/modules/core/components/Screen";
import { Card, Text } from "@/components/ui";
import { QueryState } from "@/components/ui/QueryState";
import { useTheme } from "@/theme/ThemeProvider";
import { useOrg } from "@/lib/org";
import { useEmployees, useMonthlyAttendance } from "./api";

const legend = [
  ["P", "Present", "#2f8a48"], ["H", "Half Day", "#b88818"],
  ["A", "Absent", "#c54c4c"], ["L", "Leave", "#8063c5"],
  ["HO", "Holiday", "#6f7480"], ["WO", "Weekly Off", "#6f7480"],
] as const;

export function MonthlyAttendanceScreen() {
  const { org } = useOrg();
  const { colors } = useTheme();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const attendance = useMonthlyAttendance(org.id, month);
  const employees = useEmployees(org.id, 0, "");
  const [year = 2026, monthIndex = 1] = month.split("-").map(Number);
  const first = new Date(year, monthIndex - 1, 1);
  const days = new Date(year, monthIndex, 0).getDate();
  const offset = first.getDay();
  const changeMonth = (step: number) => setMonth(new Date(year, monthIndex - 1 + step, 1).toISOString().slice(0, 7));
  const heading = first.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  return <Screen title="Attendance" back compact>
    <Text tone="muted">Your team&apos;s attendance for the month.</Text>
    <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 22 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => changeMonth(-1)} style={{ padding: 8 }}><ChevronLeft color={colors.text} size={22} /></Pressable>
      <Text medium style={{ minWidth: 145, textAlign: "center", fontSize: 17 }}>{heading}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => changeMonth(1)} style={{ padding: 8 }}><ChevronRight color={colors.text} size={22} /></Pressable>
    </View>
    <Card>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {legend.map(([code, label, color]) => <View key={code} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ backgroundColor: color, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 }}><Text style={{ color: "white", fontSize: 10 }}>{code}</Text></View><Text style={{ fontSize: 11 }}>{label}</Text></View>)}
      </View>
      <QueryState query={attendance}>{(rows) => employees.data?.total === 0 ? <View style={{ alignItems: "center", paddingVertical: 38, gap: 12 }}><CalendarDays color={colors.muted} size={32} /><Text medium>No employees to show</Text><Text tone="muted" style={{ textAlign: "center" }}>Add employees to start the attendance register.</Text></View> : <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row" }}>{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <Text key={day} medium style={{ width: "14.28%", textAlign: "center", fontSize: 11, color: colors.muted }}>{day}</Text>)}</View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {Array.from({ length: offset }, (_, i) => <View key={`empty-${i}`} style={{ width: "14.28%", height: 55 }} />)}
          {Array.from({ length: days }, (_, i) => {
            const date = `${month}-${String(i + 1).padStart(2, "0")}`;
            const daily = rows.filter((row) => row.date === date);
            const present = daily.filter((row) => row.status === "present").length;
            return <View key={date} style={{ width: "14.28%", height: 55, alignItems: "center", justifyContent: "center", borderWidth: 0.5, borderColor: colors.border }}><Text medium style={{ fontSize: 12 }}>{i + 1}</Text>{daily.length > 0 && <Text style={{ fontSize: 9, color: colors.body }}>{present} P / {daily.length}</Text>}</View>;
          })}
        </View>
        <Text tone="muted" style={{ fontSize: 11 }}>{rows.length ? `${rows.length} attendance records this month` : "No attendance recorded for this month yet."}</Text>
      </View>}</QueryState>
    </Card>
  </Screen>;
}
