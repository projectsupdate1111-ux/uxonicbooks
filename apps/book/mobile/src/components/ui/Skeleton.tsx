import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
export function Skeleton({ height = 64 }: { height?: number }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      style={{
        height,
        backgroundColor: colors.surface2,
        borderRadius: radius.control,
      }}
    />
  );
}
