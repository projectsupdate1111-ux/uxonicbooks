import { ActivityIndicator, Pressable } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { Text } from "./Text";
export function Button({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = "accent",
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "accent" | "secondary" | "danger";
}) {
  const { colors, editorial } = useTheme();
  const foreground =
    variant === "accent"
      ? colors.onAccent
      : variant === "danger"
        ? colors.danger
        : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: editorial ? 48 : 50,
        paddingHorizontal: 20,
        paddingVertical: editorial ? 12 : 14,
        borderRadius: radius.pill,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        backgroundColor:
          variant === "accent" ? colors.accent : colors.surface,
        borderWidth: variant === "accent" ? 0 : 1,
        borderColor:
          variant === "danger" ? colors.danger + "44" : colors.border,
        opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
      })}
    >
      {loading && <ActivityIndicator color={foreground} />}
      <Text medium style={{ color: foreground }}>
        {title}
      </Text>
    </Pressable>
  );
}
