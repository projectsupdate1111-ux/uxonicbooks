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
  const { colors } = useTheme();
  const content = (
    <Card
      style={{
        flexDirection: "row",
        alignItems: "center",
        minHeight: 64,
        gap: 14,
        paddingVertical: 14,
      }}
    >
      {Icon && (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: colors.surface2,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon color={colors.text} size={20} strokeWidth={1.75} />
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
