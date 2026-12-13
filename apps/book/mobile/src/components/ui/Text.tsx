import { Text as NativeText, type TextProps } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
export function Text({
  size = "body",
  medium = false,
  tone = "text",
  style,
  ...props
}: TextProps & {
  size?: keyof typeof typography.size;
  medium?: boolean;
  tone?: "text" | "body" | "muted" | "danger";
}) {
  const { colors } = useTheme();
  return (
    <NativeText
      {...props}
      style={[
        {
          color: colors[tone],
          fontFamily: medium ? typography.medium : typography.regular,
          fontSize: typography.size[size],
          lineHeight: typography.size[size] * 1.4,
        },
        style,
      ]}
    />
  );
}
