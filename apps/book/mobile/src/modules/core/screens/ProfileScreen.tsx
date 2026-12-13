import { useState } from "react";
import Constants from "expo-constants";
import { Image, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Crown,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { friendlyError } from "@/lib/errors";
import {
  Button,
  ErrorState,
  Skeleton,
  Text,
  useToast,
} from "@/components/ui";
import { useProfile, signOut } from "../api";
import { Screen } from "../components/Screen";
import { MyProfileSettings } from "./WorkspaceSettingsScreen";
export function ProfileScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const profile = useProfile(session?.user.id);
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const [imageFailed, setImageFailed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const metadata = session?.user.user_metadata;
  const name =
    profile.data?.full_name ||
    (typeof metadata?.full_name === "string"
      ? metadata.full_name
      : "Your profile");
  const email = profile.data?.email || session?.user.email || "";
  const avatar =
    profile.data?.avatar_url ||
    (typeof metadata?.avatar_url === "string" ? metadata.avatar_url : null);
  const initials = name
    .split(" ")
    .map((part: string) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <Screen title="Profile" back>
      {profile.isPending && <Skeleton />}
      {profile.isError && (
        <ErrorState
          error={profile.error}
          onRetry={() => {
            void profile.refetch();
          }}
        />
      )}
      <View style={{ alignItems: "center", gap: 10, paddingVertical: 8 }}>
        <View style={{ position: "relative" }}>
          {avatar && /^https:\/\//.test(avatar) && !imageFailed ? (
            <Image
              source={{ uri: avatar }}
              accessibilityLabel="Profile photo"
              style={{ width: 88, height: 88, borderRadius: 44 }}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: 44,
                backgroundColor: colors.accent,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text size="heading" medium style={{ color: colors.onAccent }}>
                {initials}
              </Text>
            </View>
          )}
          <View
            style={{
              position: "absolute",
              right: 2,
              bottom: 2,
              width: 18,
              height: 18,
              borderRadius: 9,
              backgroundColor: colors.accent,
              borderWidth: 3,
              borderColor: colors.bg,
            }}
          />
        </View>
        <View style={{ alignItems: "center", gap: 2 }}>
          <Text size="heading" medium>
            {name}
          </Text>
          <Text size="small" tone="muted">
            {email}
          </Text>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 14,
            paddingVertical: 7,
            borderRadius: radius.pill,
            backgroundColor: colors.ink,
          }}
        >
          <Crown color={colors.accent} size={14} />
          <Text size="caption" medium style={{ color: colors.onInk }}>
            {org.access.role + " · " + org.access.subscription.plan_name}
          </Text>
        </View>
      </View>
      <MyProfileSettings />
      <Button
        title="Log out"
        variant="secondary"
        loading={loggingOut}
        onPress={() => {
          setLoggingOut(true);
          void signOut().catch((error) => {
            toast(friendlyError(error));
            setLoggingOut(false);
          });
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete account"
        onPress={() => router.push("/(app)/delete-account")}
        style={({ pressed }) => ({ minHeight: 48, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.65 : 1 })}
      >
        <Text style={{ color: colors.danger, fontSize: 15 }}>Delete account</Text>
      </Pressable>
      <View style={{ alignItems: "center", gap: 5, paddingTop: 26, paddingBottom: 38 }}>
        <Text style={{ color: colors.muted, fontSize: 13 }}>App version {Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? "1.0.0"}</Text>
        <Text size="caption" tone="muted">UXONIC Books · Designed by UXONIC</Text>
      </View>
    </Screen>
  );
}
