import { Image, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";

export function BrandLogo({
  stacked = false,
  ring = false,
  inverted,
  showProduct = true,
}: {
  stacked?: boolean;
  ring?: boolean;
  inverted?: boolean;
  showProduct?: boolean;
}) {
  const { colors, mode } = useTheme();
  const onDark = inverted ?? mode === "dark";
  const mark = onDark
    ? require("../../../../assets/logo-mark-white.png")
    : require("../../../../assets/logo-mark-ink.png");
  const foreground = onDark ? colors.onInk : colors.text;
  if (stacked)
    return (
      <View accessibilityLabel="UXONIC logo" style={{ width: 158, height: ring ? 136 : 120, alignItems: "center" }}>
        {ring && (
          <Svg width={136} height={136} style={{ position: "absolute", top: 0 }}>
            <Circle
              cx={68}
              cy={68}
              r={61}
              fill="none"
              stroke={colors.accent}
              strokeWidth={9}
              strokeLinecap="round"
              strokeDasharray="298 85"
              rotation={-82}
              origin="68,68"
            />
          </Svg>
        )}
        <Image source={mark} resizeMode="contain" style={{ width: 86, height: 86, marginTop: ring ? 11 : 0 }} />
        <Text medium style={{ color: foreground, fontSize: 23, lineHeight: 29, letterSpacing: 1.4, marginTop: ring ? -5 : 2 }}>
          UX<Text medium style={{ color: colors.accent, fontSize: 23 }}>ON</Text>IC
        </Text>
      </View>
    );
  return (
    <View accessibilityLabel="UXONIC Books logo" style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
      <Image source={mark} resizeMode="contain" style={{ width: 31, height: 31 }} />
      <Text medium style={{ color: foreground, fontSize: 17, lineHeight: 23, letterSpacing: 0.9 }}>
        UX<Text medium style={{ color: colors.accent, fontSize: 17 }}>ON</Text>IC
      </Text>
      {showProduct && (
        <>
          <View style={{ width: 1, height: 19, backgroundColor: colors.border, marginHorizontal: 5 }} />
          <Text size="caption" medium style={{ color: onDark ? colors.onInk : colors.muted, letterSpacing: 1 }}>
            BOOKS
          </Text>
        </>
      )}
    </View>
  );
}
