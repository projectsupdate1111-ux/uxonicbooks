import { Switch, View } from "react-native";
import { Field, Input, Text } from "./index";
import { useTheme } from "@/theme/ThemeProvider";
import { DateTimeField } from "./DateTimeField";
export function TextField({
  label,
  value,
  onChange,
  numeric = false,
  multiline = false,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  multiline?: boolean;
  disabled?: boolean;
}) {
  if (/YYYY-MM-DD/.test(label)) {
    return <DateTimeField label={label.replace(/\s*\(YYYY-MM-DD(?:THH:mm)?\)/, "")} value={value} onChange={onChange} withTime={label.includes("THH:mm")} disabled={disabled} />;
  }
  return (
    <Field label={label}>
      <Input
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        keyboardType={numeric ? "decimal-pad" : "default"}
        autoCapitalize="none"
        multiline={multiline}
        editable={!disabled}
      />
    </Field>
  );
}
export function Toggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 48,
      }}
    >
      <Text style={{ flex: 1 }}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.accent, false: colors.surface2 }}
        thumbColor={colors.text}
      />
    </View>
  );
}
