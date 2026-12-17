import { Pressable, View } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { Text } from "./Text";
export function Chips<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, editorial } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {items.map((item) => (
        <Pressable
          key={item.value}
          accessibilityRole="button"
          accessibilityState={{ selected: value === item.value }}
          onPress={() => onChange(item.value)}
          style={{
            minHeight: 40,
            paddingHorizontal: 16,
            justifyContent: "center",
            borderRadius: radius.pill,
            borderWidth: value === item.value ? 0 : 1,
            borderColor: colors.border,
            backgroundColor:
              value === item.value ? (editorial ? colors.accent : colors.primary) : colors.surface,
          }}
        >
          <Text
            size="small"
            medium={value === item.value}
            style={{
              color: value === item.value && !editorial ? colors.bg : colors.text,
            }}
          >
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
