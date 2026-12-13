import { View } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { Text } from "./Text";
export function Badge({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: radius.pill,
        backgroundColor: colors.surface2,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text size="caption" medium>
        {label}
      </Text>
    </View>
  );
}
