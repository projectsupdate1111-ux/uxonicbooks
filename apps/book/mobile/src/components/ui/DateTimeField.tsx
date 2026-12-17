import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, X } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { Text } from "./Text";

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (value: number) => String(value).padStart(2, "0");
const datePart = (value: Date) =>
  `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
const timePart = (value: Date) => `${pad(value.getHours())}:${pad(value.getMinutes())}`;
const displayTime = (value: Date) => `${pad(value.getHours() % 12 || 12)}:${pad(value.getMinutes())} ${value.getHours() >= 12 ? "PM" : "AM"}`;

function parseLocal(value: string) {
  if (/Z$|[+-]\d{2}:\d{2}$/.test(value)) {
    const absolute = new Date(value);
    if (!Number.isNaN(absolute.getTime())) return absolute;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
  if (!match) return new Date();
  const parsed = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] ?? 9),
    Number(match[5] ?? 0),
  );
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function parseValue(value: string, timeOnly: boolean) {
  if (!timeOnly) return parseLocal(value);
  const match = /^(\d{2}):(\d{2})/.exec(value);
  const date = new Date();
  if (match) date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

export function DateTimeField({
  label,
  value,
  onChange,
  withTime = false,
  timeOnly = false,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  withTime?: boolean;
  timeOnly?: boolean;
  disabled?: boolean;
}) {
  const { colors, editorial } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseValue(value, timeOnly));
  const month = draft.getMonth();
  const year = draft.getFullYear();
  const leadingDays = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const display = value
    ? timeOnly ? displayTime(parseValue(value, true)) : withTime
      ? `${datePart(parseLocal(value))}  ${displayTime(parseLocal(value))}`
      : datePart(parseLocal(value))
    : timeOnly ? "Choose time" : "Choose date" + (withTime ? " and time" : "");
  const changeMonth = (offset: number) => {
    setDraft((previous) => new Date(previous.getFullYear(), previous.getMonth() + offset, 1, previous.getHours(), previous.getMinutes()));
  };
  const changeTime = (unit: "hour" | "minute", offset: number) => {
    setDraft((previous) => {
      const next = new Date(previous);
      if (unit === "hour") {
        const hour12 = previous.getHours() % 12 || 12;
        const next12 = ((hour12 - 1 + offset + 12) % 12) + 1;
        next.setHours((next12 % 12) + (previous.getHours() >= 12 ? 12 : 0));
      }
      else next.setMinutes((previous.getMinutes() + offset + 60) % 60);
      return next;
    });
  };

  return (
    <>
      <View style={{ gap: 7 }}>
        <Text medium>{label}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label + ": " + display}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => {
            setDraft(parseValue(value, timeOnly));
            setOpen(true);
          }}
          style={({ pressed }) => ({
            minHeight: 52,
            borderRadius: editorial ? 19 : 16,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            paddingHorizontal: 15,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
          })}
        >
          {timeOnly ? <Clock3 color={colors.body} size={20} /> : <CalendarDays color={colors.body} size={20} />}
          <Text style={{ flex: 1, color: value ? colors.text : colors.muted }}>{display}</Text>
          {withTime && !timeOnly && <Clock3 color={colors.body} size={19} />}
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close calendar" onPress={() => setOpen(false)} style={{ flex: 1 }} />
          <View style={{
            maxHeight: "90%",
            backgroundColor: colors.surface,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: Math.max(insets.bottom, 20),
            gap: 16,
          }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text size="title" medium style={{ flex: 1 }}>Choose {label}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setOpen(false)} style={{ padding: 8 }}>
                <X color={colors.text} size={22} />
              </Pressable>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14 }}>
              {!timeOnly && <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => changeMonth(-1)} style={{ padding: 10 }}>
                  <ChevronLeft color={colors.text} size={22} />
                </Pressable>
                <Text medium>{draft.toLocaleString("en-IN", { month: "long", year: "numeric" })}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => changeMonth(1)} style={{ padding: 10 }}>
                  <ChevronRight color={colors.text} size={22} />
                </Pressable>
              </View>}
              {!timeOnly && <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {weekDays.map((day) => <View key={day} style={{ width: "14.285%", alignItems: "center", paddingVertical: 5 }}><Text size="caption" tone="muted">{day}</Text></View>)}
                {Array.from({ length: leadingDays }, (_, index) => <View key={`blank-${index}`} style={{ width: "14.285%" }} />)}
                {Array.from({ length: daysInMonth }, (_, index) => {
                  const day = index + 1;
                  const selected = day === draft.getDate();
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="button"
                      accessibilityLabel={`${day} ${draft.toLocaleString("en-IN", { month: "long" })} ${year}`}
                      accessibilityState={{ selected }}
                      onPress={() => setDraft(new Date(year, month, day, draft.getHours(), draft.getMinutes()))}
                      style={{ width: "14.285%", minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: selected ? colors.accent : "transparent" }}
                    >
                      <Text medium style={{ color: selected ? colors.onAccent : colors.text }}>{day}</Text>
                    </Pressable>
                  );
                })}
              </View>}
              {(withTime || timeOnly) && (
                <View style={{ gap: 10 }}>
                  <Text medium>Time</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 18 }}>
                    {(["hour", "minute"] as const).map((unit) => (
                      <View key={unit} style={{ alignItems: "center", gap: 7 }}>
                        <Text size="caption" tone="muted">{unit === "hour" ? "Hour" : "Minute"}</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Increase ${unit}`} onPress={() => changeTime(unit, 1)} style={{ padding: 8 }}><Text medium size="title">+</Text></Pressable>
                        <Text size="title" medium>{pad(unit === "hour" ? draft.getHours() % 12 || 12 : draft.getMinutes())}</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Decrease ${unit}`} onPress={() => changeTime(unit, -1)} style={{ padding: 8 }}><Text medium size="title">-</Text></Pressable>
                      </View>
                    ))}
                  </View>
                  <View style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
                    {(["AM", "PM"] as const).map((period) => {
                      const selected = (draft.getHours() >= 12 ? "PM" : "AM") === period;
                      return <Pressable key={period} accessibilityRole="button" accessibilityLabel={period} accessibilityState={{ selected }} onPress={() => setDraft((previous) => { const next = new Date(previous); next.setHours((previous.getHours() % 12) + (period === "PM" ? 12 : 0)); return next; })} style={{ minWidth: 72, minHeight: 42, borderRadius: 21, backgroundColor: selected ? colors.accent : colors.surface2, alignItems: "center", justifyContent: "center" }}><Text medium style={{ color: selected ? colors.onAccent : colors.text }}>{period}</Text></Pressable>;
                    })}
                  </View>
                </View>
              )}
            </ScrollView>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Clear date" onPress={() => { onChange(""); setOpen(false); }} style={{ minHeight: 50, flex: 1, borderRadius: 25, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
                <Text medium>Clear</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Apply date" onPress={() => { onChange(timeOnly ? timePart(draft) : datePart(draft) + (withTime ? `T${timePart(draft)}` : "")); setOpen(false); }} style={{ minHeight: 50, flex: 2, borderRadius: 25, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
                <Text medium style={{ color: colors.onAccent }}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
