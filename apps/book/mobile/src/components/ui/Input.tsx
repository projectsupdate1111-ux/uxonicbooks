import { TextInput, type TextInputProps } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
import { radius } from "@/theme/radius";
export function Input({
  style,
  invalid,
  ...props
}: TextInputProps & { invalid?: boolean }) {
  const { colors, editorial } = useTheme();
  return (
    <TextInput
      {...props}
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      style={[
        {
          minHeight: editorial ? 51 : 48,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: invalid ? colors.danger : colors.border,
          borderRadius: editorial ? 18 : radius.control,
          backgroundColor: colors.surface2,
          color: colors.text,
          fontFamily: typography.regular,
          fontSize: editorial ? 15 : 16,
        },
        style,
      ]}
    />
  );
}
