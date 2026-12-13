import { TextInput, type TextInputProps } from "react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
import { radius } from "@/theme/radius";
export function Input({
  style,
  invalid,
  ...props
}: TextInputProps & { invalid?: boolean }) {
  const { colors } = useTheme();
  return (
    <TextInput
      {...props}
      placeholderTextColor={colors.muted}
      selectionColor={colors.accent}
      style={[
        {
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: invalid ? colors.danger : colors.border,
          borderRadius: radius.control,
          backgroundColor: colors.surface2,
          color: colors.text,
          fontFamily: typography.regular,
          fontSize: 16,
        },
        style,
      ]}
    />
  );
}
