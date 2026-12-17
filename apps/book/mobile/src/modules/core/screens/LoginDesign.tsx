import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Controller, type Control } from "react-hook-form";
import {
  Eye,
  EyeOff,
  UserRoundPlus,
} from "lucide-react-native";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
import Svg, { Path } from "react-native-svg";
import { BrandLogo } from "../components/BrandLogo";

function GoogleMark() {
  return <Svg width={22} height={22} viewBox="0 0 48 48"><Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></Svg>;
}

type LoginFields = {
  email: string;
  password: string;
  fullName: string;
  confirm: string;
};

function LoginInput({
  control,
  name,
}: {
  control: Control<LoginFields>;
  name: "email" | "password";
}) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const password = name === "password";
  const label = password ? "Password" : "Email Address";
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View style={{ gap: 9 }}>
          <Text style={{ fontSize: 14, color: colors.body }}>{label}</Text>
          <View
            style={{
              minHeight: 54,
              borderRadius: 27,
              backgroundColor: colors.surface,
              borderWidth: fieldState.error ? 1 : 0,
              borderColor: fieldState.error ? colors.danger : colors.border,
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 18,
            }}
          >
            <TextInput
              accessibilityLabel={label}
              value={String(field.value ?? "")}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={password ? "Enter your password" : "Enter your email address"}
              placeholderTextColor={colors.muted}
              selectionColor={colors.accent}
              autoCapitalize="none"
              autoComplete={password ? "current-password" : "email"}
              keyboardType={password ? "default" : "email-address"}
              secureTextEntry={password && !visible}
              style={{
                flex: 1,
                minHeight: 52,
                color: colors.text,
                fontFamily: typography.regular,
                fontSize: 15,
              }}
            />
            {password && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={visible ? "Hide password" : "Show password"}
                onPress={() => setVisible((value) => !value)}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                {visible ? <Eye color={colors.body} size={20} /> : <EyeOff color={colors.body} size={20} />}
              </Pressable>
            )}
          </View>
          {!!fieldState.error && (
            <Text size="caption" tone="danger" accessibilityRole="alert">
              {fieldState.error.message}
            </Text>
          )}
        </View>
      )}
    />
  );
}

function LoginAction({
  title,
  onPress,
  disabled = false,
  primary = false,
  icon,
  loading = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  icon?: "google" | "create";
  loading?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: primary ? 56 : 52,
        borderRadius: 29,
        backgroundColor: primary ? colors.ink : colors.surface,
        borderWidth: primary ? 0 : 1,
        borderColor: colors.border,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        shadowColor: colors.ink,
        shadowOpacity: primary ? 0.1 : 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
        opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
      })}
    >
      {loading && <ActivityIndicator color={colors.onAccent} />}
      {icon === "google" && <GoogleMark />}
      {icon === "create" && <UserRoundPlus color={colors.text} size={20} />}
      <Text medium style={{ color: primary ? colors.onInk : colors.text, fontSize: primary ? 18 : 15 }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function LoginDesign({
  control,
  onSignIn,
  onGoogle,
  onCreate,
  onBack,
  onForgot,
  busy,
  configured,
  failure,
}: {
  control: Control<LoginFields>;
  onSignIn: () => void;
  onGoogle: () => void;
  onCreate: () => void;
  onBack: () => void;
  onForgot: () => void;
  busy: boolean;
  configured: boolean;
  failure?: string;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 18, paddingTop: 34, paddingBottom: 32 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 27, lineHeight: 34 }}>‹</Text></Pressable>
          <View style={{ alignItems: "center", marginTop: 28, marginBottom: 34, gap: 9 }}>
            <View style={{ marginBottom: 15 }}><BrandLogo /></View>
            <Text medium style={{ fontSize: 29, lineHeight: 39, letterSpacing: -0.7 }}>Welcome Back</Text>
            <Text style={{ maxWidth: 310, fontSize: 13, lineHeight: 21, color: colors.body, textAlign: "center" }}>Stay connected by signing in with your email and password to access your account.</Text>
          </View>
          <View style={{ flexDirection: "row", gap: 9, marginBottom: 22 }}>
            <View style={{ flex: 1 }}><LoginAction title="Google" icon="google" disabled={busy || !configured} onPress={onGoogle} /></View>
            <View style={{ flex: 1 }}><LoginAction title="Create account" icon="create" disabled={busy} onPress={onCreate} /></View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 22 }}><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /><Text tone="muted" style={{ fontSize: 13 }}>or</Text><View style={{ flex: 1, height: 1, backgroundColor: colors.border }} /></View>
          <View style={{ gap: 17 }}>
            <LoginInput control={control} name="email" />
            <LoginInput control={control} name="password" />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Forgot password" onPress={onForgot} style={{ alignSelf: "flex-end", minHeight: 44, justifyContent: "center" }}><Text style={{ fontSize: 13 }}>Forgot Password?</Text></Pressable>
          {!!failure && <Text tone="danger" accessibilityRole="alert">{failure}</Text>}
          {!configured && <Text tone="danger">Add the public Supabase values to .env and restart the app.</Text>}
          <View style={{ marginTop: 13 }}><LoginAction title="Sign In" primary loading={busy} disabled={!configured} onPress={onSignIn} /></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
