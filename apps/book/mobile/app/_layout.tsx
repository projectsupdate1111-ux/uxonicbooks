import "@/lib/i18n";
import { useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Poppins_400Regular } from "@expo-google-fonts/poppins/400Regular";
import { Poppins_500Medium } from "@expo-google-fonts/poppins/500Medium";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";
import { queryClient } from "@/lib/query";
import { startAuthLifecycle } from "@/lib/supabase";
import { AuthProvider, useAuth } from "@/lib/auth";
import { WorkspaceProvider } from "@/lib/org";
import { Text, ToastProvider } from "@/components/ui";
void SplashScreen.preventAutoHideAsync().catch(() => {});
function Routes() {
  const { session } = useAuth();
  const { colors } = useTheme();
  return (
    <WorkspaceProvider key={session?.user.id ?? "guest"}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      />
    </WorkspaceProvider>
  );
}
function RootContent() {
  const { colors, mode } = useTheme();
  const [loaded, error] = useFonts({ Poppins_400Regular, Poppins_500Medium });
  useEffect(() => startAuthLifecycle(), []);
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;
  if (error)
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          padding: 24,
          backgroundColor: colors.bg,
        }}
      >
        <Text>Unable to load app fonts. Please restart the app.</Text>
      </View>
    );
  return (
    <ToastProvider>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </ToastProvider>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <RootContent />
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
