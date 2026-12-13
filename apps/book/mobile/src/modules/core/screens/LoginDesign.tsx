import { useState } from "react";
import {
  ActivityIndicator,
  Image,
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
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  LockKeyhole,
  Mail,
  UserRoundPlus,
} from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import { Text } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { typography } from "@/theme/typography";
import { BrandLogo } from "../components/BrandLogo";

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
  const Icon = password ? LockKeyhole : Mail;
  const label = password ? "Password" : "Email";
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View style={{ gap: 9 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Icon color={colors.text} size={21} strokeWidth={2} />
            <Text medium style={{ fontSize: 16 }}>{label}</Text>
          </View>
          <View
            style={{
              minHeight: 52,
              borderRadius: 27,
              backgroundColor: colors.surface2,
              borderWidth: 1,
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
                minHeight: 50,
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
  icon?: "google" | "create" | "help";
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
        backgroundColor: primary ? colors.accent : colors.surface,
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
      {icon === "google" && <Text medium style={{ color: "#4285F4", fontSize: 23, lineHeight: 28 }}>G</Text>}
      {icon === "create" && <UserRoundPlus color={colors.text} size={20} />}
      {icon === "help" && <HelpCircle color={colors.text} size={20} />}
      <Text medium style={{ color: primary ? colors.onAccent : colors.text, fontSize: primary ? 18 : 15 }}>
        {title}
      </Text>
      {primary && <ArrowRight color={colors.onAccent} size={22} />}
    </Pressable>
  );
}

export function LoginDesign({
  control,
  onSignIn,
  onGoogle,
  onCreate,
  onForgot,
  busy,
  configured,
  failure,
}: {
  control: Control<LoginFields>;
  onSignIn: () => void;
  onGoogle: () => void;
  onCreate: () => void;
  onForgot: () => void;
  busy: boolean;
  configured: boolean;
  failure?: string;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingTop: 15 }}>
          <Svg width={230} height={230} style={{ position: "absolute", right: -110, top: -105 }}>
            <Circle cx={105} cy={100} r={113} fill="none" stroke={colors.accent} strokeWidth={4} />
          </Svg>
          <View style={{ alignItems: "center", marginBottom: 16 }}>
            <BrandLogo stacked ring />
            <Text medium style={{ fontSize: 28, lineHeight: 35, marginTop: 12, textAlign: "center", letterSpacing: -0.7 }}>
              Welcome to U<Text medium style={{ color: colors.accent, fontSize: 28 }}>XO</Text>NIC
            </Text>
            <Text size="small" tone="body" style={{ marginTop: 5, textAlign: "center" }}>
              Manage your business. Grow smarter.
            </Text>
          </View>
          <View
            style={{
              marginHorizontal: 20,
              paddingHorizontal: 18,
              paddingTop: 22,
              paddingBottom: 22,
              gap: 16,
              borderRadius: 28,
              backgroundColor: colors.surface,
              shadowColor: colors.ink,
              shadowOpacity: 0.08,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 7 },
              elevation: 3,
            }}
          >
            <LoginInput control={control} name="email" />
            <LoginInput control={control} name="password" />
            {!!failure && <Text tone="danger" accessibilityRole="alert">{failure}</Text>}
            {!configured && (
              <Text tone="danger">Add the public Supabase values to .env and restart the app.</Text>
            )}
            <View style={{ gap: 10, marginTop: 2 }}>
              <LoginAction title="Sign in" primary loading={busy} disabled={!configured} onPress={onSignIn} />
              <LoginAction title="Continue with Google" icon="google" disabled={busy || !configured} onPress={onGoogle} />
              <LoginAction title="Create an account" icon="create" disabled={busy} onPress={onCreate} />
              <LoginAction title="Forgot password?" icon="help" disabled={busy} onPress={onForgot} />
            </View>
          </View>
          <View style={{ height: 190, marginTop: 8, overflow: "hidden" }}>
            <Image
              source={require("../../../../assets/brand-ribbon.png")}
              resizeMode="stretch"
              style={{ width: "100%", height: 390, position: "absolute", top: -170 }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
