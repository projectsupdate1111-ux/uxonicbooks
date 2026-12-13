import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { Animated, Easing, Image, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { BrandLogo } from "@/modules/core/components/BrandLogo";
export default function Index() {
  const { ready, session, recovery } = useAuth();
  const { colors } = useTheme();
  const [introFinished, setIntroFinished] = useState(false);
  const [exited, setExited] = useState(false);
  const [sceneOpacity] = useState(() => new Animated.Value(1));
  const [logoMotion] = useState(() => new Animated.Value(0));
  const [artMotion] = useState(() => new Animated.Value(0));
  const [artOpacity] = useState(() => new Animated.Value(0));
  const [wordsOpacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.sequence([
      Animated.parallel([
        Animated.timing(artMotion, {
          toValue: 1,
          duration: 1550,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(artOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(logoMotion, {
          toValue: 1,
          delay: 240,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(wordsOpacity, {
          toValue: 1,
          delay: 920,
          duration: 620,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(450),
    ]);
    animation.start(({ finished }) => {
      if (finished) setIntroFinished(true);
    });
    return () => animation.stop();
  }, [logoMotion, artMotion, artOpacity, wordsOpacity]);
  useEffect(() => {
    if (!ready || !introFinished) return;
    const exit = Animated.timing(sceneOpacity, {
      toValue: 0,
      duration: 350,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    exit.start(({ finished }) => {
      if (finished) setExited(true);
    });
    return () => exit.stop();
  }, [ready, introFinished, sceneOpacity]);
  const artRotateY = artMotion.interpolate({
    inputRange: [0, 0.58, 1],
    outputRange: ["-38deg", "12deg", "0deg"],
  });
  const artRotateZ = artMotion.interpolate({
    inputRange: [0, 0.58, 1],
    outputRange: ["-8deg", "3deg", "0deg"],
  });
  const artScale = artMotion.interpolate({
    inputRange: [0, 0.58, 1],
    outputRange: [0.72, 1.07, 1],
  });
  const artLift = artMotion.interpolate({
    inputRange: [0, 0.58, 1],
    outputRange: [88, -18, 0],
  });
  const logoRotateY = logoMotion.interpolate({
    inputRange: [0, 1],
    outputRange: ["-65deg", "0deg"],
  });
  const logoScale = logoMotion.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1],
  });
  if (!ready || !exited)
    return (
      <Animated.View
        accessibilityLabel="UXONIC opening animation"
        style={{ flex: 1, backgroundColor: colors.surface, overflow: "hidden", opacity: sceneOpacity }}
      >
        <Animated.View
          style={{
            position: "absolute",
            bottom: -20,
            left: "-9%",
            width: "118%",
            height: "65%",
            opacity: artOpacity,
            transform: [
              { perspective: 850 },
              { translateY: artLift },
              { rotateY: artRotateY },
              { rotateZ: artRotateZ },
              { scale: artScale },
            ],
          }}
        >
          <Image
            source={require("../assets/brand-ribbon.png")}
            resizeMode="stretch"
            style={{ width: "100%", height: "100%" }}
          />
        </Animated.View>
        <View style={{ position: "absolute", top: "20%", left: 0, right: 0, alignItems: "center" }}>
          <Animated.View
            style={{
              alignItems: "center",
              opacity: logoMotion,
              transform: [{ perspective: 650 }, { rotateY: logoRotateY }, { scale: logoScale }],
            }}
          >
            <BrandLogo stacked />
          </Animated.View>
          <Animated.View style={{ alignItems: "center", marginTop: 28, opacity: wordsOpacity }}>
            <Text size="small">Manage your business.</Text>
            <Text medium style={{ fontSize: 20, lineHeight: 25 }}>Grow smarter.</Text>
            <View style={{ width: 56, height: 3, backgroundColor: colors.accent, marginTop: 20 }} />
          </Animated.View>
        </View>
      </Animated.View>
    );
  return (
    <Redirect
      href={
        !session
          ? "/auth/login"
          : recovery
            ? "/auth/reset"
            : "/(app)/(tabs)/home"
      }
    />
  );
}
