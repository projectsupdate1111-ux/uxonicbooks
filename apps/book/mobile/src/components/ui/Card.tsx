import { View, type ViewProps } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
export function Card({ style, ...props }: ViewProps) {
  const { colors, editorial } = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          padding: editorial ? 18 : 16,
          gap: editorial ? 12 : 10,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: editorial ? 25 : radius.card,
          shadowColor: "#111114",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: editorial ? 0 : 0.075,
          shadowRadius: 14,
          elevation: editorial ? 0 : 3,
        },
        style,
      ]}
    />
  );
}
