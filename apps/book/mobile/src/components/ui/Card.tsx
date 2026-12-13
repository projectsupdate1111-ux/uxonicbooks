import { View, type ViewProps } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
export function Card({ style, ...props }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          padding: 16,
          gap: 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.card,
          shadowColor: "#111114",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.075,
          shadowRadius: 14,
          elevation: 3,
        },
        style,
      ]}
    />
  );
}
