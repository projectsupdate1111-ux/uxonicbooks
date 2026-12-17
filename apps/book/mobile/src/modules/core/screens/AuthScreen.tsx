import { useState } from "react";
import { Redirect, useRouter } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Card, Text } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { friendlyError } from "@/lib/errors";
import { isBackendConfigured } from "@/lib/supabase";
import { Screen } from "../components/Screen";
import { FormInput } from "../components/FormInput";
import { LoginDesign } from "./LoginDesign";
import {
  useEmailSignIn,
  useSignUp,
  useResendConfirmation,
  useForgotPassword,
  useResetPassword,
  useGoogleSignIn,
} from "../api";
type Mode = "login" | "signup" | "forgot" | "reset";
const strong = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include a letter.")
  .regex(/[0-9]/, "Include a number.");
export function AuthScreen({ mode }: { mode: Mode }) {
  const router = useRouter();
  const auth = useAuth();
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState<unknown>(null);
  const schema = z
    .object({
      email:
        mode === "reset"
          ? z.string()
          : z.string().trim().email("Enter a valid email."),
      password:
        mode === "signup" || mode === "reset"
          ? strong
          : mode === "login"
            ? z.string().min(1, "Enter your password.")
            : z.string(),
      fullName:
        mode === "signup"
          ? z.string().trim().min(2, "Enter your name.").max(120)
          : z.string(),
      confirm: z.string(),
    })
    .refine((v) => mode !== "reset" || v.password === v.confirm, {
      path: ["confirm"],
      message: "Passwords must match.",
    });
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", fullName: "", confirm: "" },
  });
  const login = useEmailSignIn();
  const signup = useSignUp();
  const resend = useResendConfirmation();
  const forgot = useForgotPassword();
  const reset = useResetPassword();
  const google = useGoogleSignIn();
  const busy = form.formState.isSubmitting || google.isPending;
  const startGoogleSignIn = () => {
    setFailure(null);
    void google.mutateAsync()
      .then(async () => {
        const session = await auth.refreshSession();
        if (!session) throw new Error("auth_session_missing");
        router.replace("/(app)/(tabs)/home");
      })
      .catch(setFailure);
  };
  if (auth.ready && auth.session && mode !== "reset")
    return (
      <Redirect
        href={
          auth.recovery ? "/auth/reset" : "/(app)/(tabs)/home"
        }
      />
    );
  if (mode === "reset" && auth.ready && !auth.session)
    return (
      <Screen title="Reset password">
        <Text>Open the reset link on the device where you requested it.</Text>
        <Button
          title="Request another link"
          onPress={() => router.replace("/auth/forgot")}
        />
      </Screen>
    );
  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    setNotice("");
    try {
      if (mode === "login")
        await login.mutateAsync({
          email: values.email.trim().toLowerCase(),
          password: values.password,
        });
      if (mode === "signup") {
        const result = await signup.mutateAsync({
          ...values,
          email: values.email.trim().toLowerCase(),
        });
        if (!result.session)
          setNotice(
            "Check your email to confirm your account. Open the link on this device.",
          );
      }
      if (mode === "forgot") {
        await forgot.mutateAsync(values.email.trim().toLowerCase());
        setNotice(
          "If an account exists, a reset link has been sent. Open it on this device.",
        );
      }
      if (mode === "reset") {
        await reset.mutateAsync(values.password);
        await auth.finishRecovery();
        router.replace("/(app)/(tabs)/home");
      }
    } catch (error) {
      setFailure(error);
    }
  });
  const title = {
    login: "Welcome to UXONIC",
    signup: "Create your account",
    forgot: "Forgot password",
    reset: "Set a new password",
  }[mode];
  if (mode === "login")
    return (
      <LoginDesign
        control={form.control}
        onSignIn={() => {
          void submit();
        }}
        onGoogle={startGoogleSignIn}
        onCreate={() => router.push("/auth/signup")}
        onBack={() => router.canGoBack() ? router.back() : router.replace("/auth/signup")}
        onForgot={() => router.push("/auth/forgot")}
        busy={busy}
        configured={isBackendConfigured}
        failure={failure ? friendlyError(failure) : undefined}
      />
    );
  return (
    <Screen title={title}>
      <Text tone="body">Manage your business. Grow smarter.</Text>
      {!isBackendConfigured && (
        <Card>
          <Text>
            Add the public Supabase values to .env and restart the app.
          </Text>
        </Card>
      )}
      {mode === "signup" && (
        <FormInput
          control={form.control}
          name="fullName"
          label="Full name"
          autoComplete="name"
        />
      )}
      {mode !== "reset" && (
        <FormInput
          control={form.control}
          name="email"
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
      )}
      {mode !== "forgot" && (
        <FormInput
          control={form.control}
          name="password"
          label="Password"
          secureTextEntry
          autoComplete="new-password"
        />
      )}
      {mode === "reset" && (
        <FormInput
          control={form.control}
          name="confirm"
          label="Confirm password"
          secureTextEntry
          autoComplete="new-password"
        />
      )}
      {!!failure && (
        <Text tone="danger" accessibilityRole="alert">
          {friendlyError(failure)}
        </Text>
      )}
      {!!notice && <Text accessibilityRole="alert">{notice}</Text>}
      {mode === "signup" && !!notice && (
        <Button
          title="Resend confirmation email"
          variant="secondary"
          loading={resend.isPending}
          onPress={() => {
            setFailure(null);
            const email = form.getValues("email").trim().toLowerCase();
            if (!z.string().email().safeParse(email).success) {
              setFailure(new Error("Enter a valid email."));
              return;
            }
            void resend.mutateAsync(email)
              .then(() => setNotice("Confirmation email sent again. Check your inbox."))
              .catch(setFailure);
          }}
        />
      )}
      <Button
        title={
          {
            login: "Sign in",
            signup: "Create account",
            forgot: "Send reset link",
            reset: "Save password",
          }[mode]
        }
        onPress={() => {
          void submit();
        }}
        loading={busy}
        disabled={!isBackendConfigured}
      />
      {mode === "signup" && (
        <Button
          title="Continue with Google"
          variant="secondary"
          disabled={busy || !isBackendConfigured}
          onPress={startGoogleSignIn}
        />
      )}
      {(mode === "signup" || mode === "forgot") && (
        <Button
          title="Back to sign in"
          variant="secondary"
          disabled={busy}
          onPress={() => router.replace("/auth/login")}
        />
      )}
    </Screen>
  );
}
