import { Pressable, View } from "react-native";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { Card } from "./Card";
import { Text } from "./Text";
export function ListItem({
  title,
  description,
  icon: Icon,
  onPress,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  onPress?: () => void;
}) {
  const { colors, editorial } = useTheme();
  const content = (
    <Card
      style={{
        flexDirection: "row",
        alignItems: "center",
        minHeight: editorial ? 68 : 64,
        gap: editorial ? 12 : 14,
        paddingVertical: editorial ? 12 : 14,
      }}
    >
      {Icon && (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: editorial ? 20 : 12,
            backgroundColor: editorial ? colors.accent : colors.surface2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon color={editorial ? colors.onAccent : colors.text} size={20} strokeWidth={1.75} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text medium>{title}</Text>
        {description && (
          <Text size="small" tone="body">
            {description}
          </Text>
        )}
      </View>
      {onPress && <ChevronRight color={colors.muted} size={18} />}
    </Card>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
    >
      {content}
    </Pressable>
  ) : (
    content
  );
}
