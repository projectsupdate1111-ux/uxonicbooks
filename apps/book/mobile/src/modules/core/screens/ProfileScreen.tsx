import { useState } from "react";
import Constants from "expo-constants";
import { Image, Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import {
  BadgePercent,
  Bell,
  Building2,
  ChevronRight,
  Crown,
  HelpCircle,
  LockKeyhole,
  Settings,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { useTheme } from "@/theme/ThemeProvider";
import { friendlyError } from "@/lib/errors";
import { Card, ErrorState, Skeleton, Text, useToast } from "@/components/ui";
import { useProfile, signOut } from "../api";
import { Screen } from "../components/Screen";
import { MyProfileSettings } from "./WorkspaceSettingsScreen";

function AccountRow({
  title,
  description,
  Icon,
  onPress,
  last = false,
}: {
  title: string;
  description?: string;
  Icon: LucideIcon;
  onPress: () => void;
  last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 69,
        flexDirection: "row",
        alignItems: "center",
        gap: 13,
        paddingHorizontal: 15,
        paddingVertical: 11,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
        opacity: pressed ? 0.68 : 1,
      })}
    >
      <View style={{ width: 39, height: 39, borderRadius: 13, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
        <Icon color={colors.text} size={20} strokeWidth={1.8} />
      </View>
      <View style={{ flex: 1 }}>
        <Text medium>{title}</Text>
        {!!description && <Text size="caption" tone="muted">{description}</Text>}
      </View>
      <ChevronRight color={colors.muted} size={19} />
    </Pressable>
  );
}

function AccountShortcut({
  title,
  Icon,
  onPress,
}: {
  title: string;
  Icon: LucideIcon;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        minHeight: 98,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        padding: 9,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.68 : 1,
      })}
    >
      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
        <Icon color={colors.onAccent} size={21} strokeWidth={1.9} />
      </View>
      <Text size="caption" medium numberOfLines={2} style={{ textAlign: "center" }}>{title}</Text>
    </Pressable>
  );
}

export function ProfileScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const profile = useProfile(session?.user.id);
  const router = useRouter();
  const { colors } = useTheme();
  const toast = useToast();
  const [imageFailed, setImageFailed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const metadata = session?.user.user_metadata;
  const name =
    profile.data?.full_name ||
    (typeof metadata?.full_name === "string" ? metadata.full_name : "Your profile");
  const email = profile.data?.email || session?.user.email || "";
  const avatar =
    profile.data?.avatar_url ||
    (typeof metadata?.avatar_url === "string" ? metadata.avatar_url : null);
  const initials = name.split(" ").map((part: string) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <Screen title="Profile" back compact>
      {profile.isPending && <Skeleton />}
      {profile.isError && (
        <ErrorState error={profile.error} onRetry={() => { void profile.refetch(); }} />
      )}
      <View style={{ minHeight: 252, borderRadius: 30, backgroundColor: colors.surface2, overflow: "hidden", alignItems: "center", justifyContent: "center", paddingHorizontal: 18, paddingVertical: 24, gap: 8 }}>
        <View pointerEvents="none" style={{ position: "absolute", top: -125, left: -60, width: 340, height: 250, borderRadius: 160, backgroundColor: colors.accent, opacity: 0.67 }} />
        <View pointerEvents="none" style={{ position: "absolute", top: -85, right: -85, width: 220, height: 220, borderRadius: 110, backgroundColor: colors.accent, opacity: 0.32 }} />
        {avatar && /^https:\/\//.test(avatar) && !imageFailed ? (
          <Image source={{ uri: avatar }} accessibilityLabel="Profile photo" style={{ width: 94, height: 94, borderRadius: 47, borderWidth: 3, borderColor: colors.surface }} onError={() => setImageFailed(true)} />
        ) : (
          <View style={{ width: 94, height: 94, borderRadius: 47, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.surface }}>
            <Text size="heading" medium style={{ color: colors.text }}>{initials || "U"}</Text>
          </View>
        )}
        <Text size="heading" medium style={{ textAlign: "center", color: colors.text }}>{name}</Text>
        <Text size="small" tone="body" numberOfLines={1}>{email}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.ink, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 7 }}>
          <Crown color={colors.accent} size={15} />
          <Text size="caption" medium style={{ color: colors.onInk }}>
            {org.access.role.toUpperCase()} | {org.access.subscription.plan_name}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 9 }}>
        <AccountShortcut title="Plans" Icon={BadgePercent} onPress={() => router.push("/(app)/(tabs)/orders")} />
        <AccountShortcut title="Team" Icon={Users} onPress={() => router.push("/(app)/members")} />
        <AccountShortcut title="Need help?" Icon={HelpCircle} onPress={() => router.push("/(app)/support")} />
      </View>

      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 15, paddingBottom: 7 }}>
          <Text medium size="title">Your information</Text>
        </View>
        <AccountRow title="Personal Details" description="Name and phone" Icon={UserRound} onPress={() => setShowDetails((current) => !current)} />
        <AccountRow title="Organisation" description="Business information" Icon={Building2} onPress={() => router.push({ pathname: "/(app)/settings-detail", params: { section: "organisation" } })} />
        <AccountRow title="Notifications" Icon={Bell} onPress={() => router.push("/(app)/notifications")} last />
      </Card>
      {showDetails && <MyProfileSettings />}

      <Card style={{ padding: 0, gap: 0, overflow: "hidden" }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 15, paddingBottom: 7 }}>
          <Text medium size="title">Account & support</Text>
        </View>
        <AccountRow title="Security" description="Password and devices" Icon={LockKeyhole} onPress={() => router.push({ pathname: "/(app)/settings-detail", params: { section: "security" } })} />
        <AccountRow title="Settings" description="Workspace preferences" Icon={Settings} onPress={() => router.push("/(app)/(tabs)/settings")} last />
      </Card>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log out"
        accessibilityState={{ disabled: loggingOut }}
        disabled={loggingOut}
        onPress={() => {
          setLoggingOut(true);
          void signOut().catch((error) => {
            toast(friendlyError(error));
            setLoggingOut(false);
          });
        }}
        style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}
      >
        <Text medium>{loggingOut ? "Logging out..." : "Log out"}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete account"
        onPress={() => router.push("/(app)/delete-account")}
        style={({ pressed }) => ({ minHeight: 48, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.65 : 1 })}
      >
        <Text style={{ color: colors.danger, fontSize: 15 }}>Delete account</Text>
      </Pressable>
      <View style={{ alignItems: "center", gap: 5, paddingTop: 4, paddingBottom: 38 }}>
        <Text style={{ color: colors.muted, fontSize: 13 }}>App version {Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? "1.0.0"}</Text>
        <Text size="caption" tone="muted">UXONIC Books | Designed by UXONIC</Text>
      </View>
    </Screen>
  );
}