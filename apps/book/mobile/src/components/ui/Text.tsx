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
  const { colors, editorial } = useTheme();
  const fontSize = editorial
    ? size === "heading" ? 29 : size === "title" ? 21 : size === "body" ? 15 : typography.size[size]
    : typography.size[size];
  return (
    <NativeText
      {...props}
      style={[
        {
          color: colors[tone],
          fontFamily: medium ? typography.medium : typography.regular,
          fontSize,
          lineHeight: fontSize * (editorial && size === "heading" ? 1.2 : 1.4),
        },
        style,
      ]}
    />
  );
}
