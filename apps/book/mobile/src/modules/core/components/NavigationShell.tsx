import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowRight,
  Crown,
  HelpCircle,
  Home,
  LogOut,
  Package,
  Receipt,
  Settings,
  UserCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { useOrg } from "@/lib/org";
import { allowedActions } from "@/lib/access";
import { moduleHref } from "@/lib/navigation";
import { Button, EmptyState, Sheet, Text, useToast } from "@/components/ui";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { signOut, useEmployeeLink } from "../api";
import { RazorpayCheckoutHost } from "../commerce/RazorpayWebViewModal";
import { friendlyError } from "@/lib/errors";
import { BrandLogo } from "./BrandLogo";
type Navigation = { openDrawer: () => void; openCreate: () => void };
const Context = createContext<Navigation | null>(null);
export function useShell() {
  return useContext(Context);
}
export function NavigationShell({ children }: PropsWithChildren) {
  const [drawer, setDrawer] = useState(false);
  const [create, setCreate] = useState(false);
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const org = useOrg();
  const toast = useToast();
  const employee = useEmployeeLink(org.org.id, org.hasModule("hr"));
  const actions = allowedActions(org.access, employee.data === true);
  const go = (
    destination: "home" | "settings" | "subscription" | "support",
    module?: string,
  ) => {
    setDrawer(false);
    if (module)
      router.push(moduleHref(module as "crm" | "billing" | "erp" | "hr"));
    else if (destination === "home") router.replace("/(app)/(tabs)/home");
    else router.push(("/(app)/" + destination) as "/(app)/settings");
  };
  const moduleIcons: Record<"crm" | "billing" | "erp" | "hr", LucideIcon> = {
    crm: Users,
    billing: Receipt,
    erp: Package,
    hr: UserCheck,
  };
  const drawerLink = (
    title: string,
    Icon: LucideIcon,
    action: () => void,
    active = false,
  ) => (
    <Pressable
      key={title}
      accessibilityRole="button"
      onPress={action}
      style={({ pressed }) => ({
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingHorizontal: 16,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.accent : "transparent",
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon
        color={active ? colors.onAccent : colors.onInk}
        size={20}
        strokeWidth={active ? 2 : 1.6}
      />
      <Text
        medium={active}
        style={{ color: active ? colors.onAccent : colors.onInk }}
      >
        {title}
      </Text>
    </Pressable>
  );
  return (
    <Context.Provider
      value={{
        openDrawer: () => setDrawer(true),
        openCreate: () => setCreate(true),
      }}
    >
      {children}
      <Sheet
        visible={create}
        title="Quick create"
        onClose={() => setCreate(false)}
      >
        {!org.writable && (
          <Text style={{ color: colors.warning }}>
            Renew your plan to make changes.
          </Text>
        )}
        {actions.map((action) => (
          <Button
            key={action.key}
            title={action.title}
            disabled={!org.writable}
            variant="secondary"
            onPress={() => {
              setCreate(false);
              router.push(moduleHref(action.module, action.title));
            }}
          />
        ))}
        {actions.length === 0 && (
          <EmptyState
            title="No available actions"
            description="Your role and workspace plan determine the actions shown here."
          />
        )}
      </Sheet>
      <Modal
        visible={drawer}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawer(false)}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            backgroundColor: colors.overlay,
          }}
        >
          <SafeAreaView
            style={{
              width: "80%",
              maxWidth: 340,
              backgroundColor: colors.ink,
              borderTopRightRadius: 28,
              borderBottomRightRadius: 28,
            }}
          >
            <ScrollView
              contentContainerStyle={{
                flexGrow: 1,
                padding: 20,
                gap: 6,
                justifyContent: "space-between",
              }}
            >
              <View style={{ gap: 6 }}>
                <View style={{ paddingHorizontal: 12, paddingBottom: 16, gap: 4 }}>
                  <BrandLogo inverted showProduct={false} />
                  <Text size="small" style={{ color: "#a1a1ad" }}>
                    {org.org.name}
                  </Text>
                </View>
                {drawerLink(
                  "Home",
                  Home,
                  () => go("home"),
                  pathname === "/home" || pathname === "/",
                )}
                {(["crm", "billing", "erp", "hr"] as const)
                  .filter(org.hasModule)
                  .map((module) =>
                    drawerLink(
                      module.toUpperCase(),
                      moduleIcons[module],
                      () => go("home", module),
                      pathname.startsWith("/" + module),
                    ),
                  )}
                <View
                  style={{
                    height: 1,
                    backgroundColor: "#272730",
                    marginVertical: 8,
                    marginHorizontal: 12,
                  }}
                />
                {drawerLink(
                  "Profile",
                  UserRound,
                  () => {
                    setDrawer(false);
                    router.push("/(app)/profile");
                  },
                  pathname === "/profile",
                )}
                {drawerLink(
                  "Settings",
                  Settings,
                  () => go("settings"),
                  pathname === "/settings",
                )}
                {drawerLink(
                  "Help & Support",
                  HelpCircle,
                  () => go("support"),
                  pathname === "/support",
                )}
                {drawerLink("Log out", LogOut, () => {
                  setDrawer(false);
                  void signOut().catch((error) => toast(friendlyError(error)));
                })}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  org.writable ? "View trial & plan" : "Renew your plan"
                }
                onPress={() => go("subscription")}
                style={({ pressed }) => ({
                  marginTop: 20,
                  padding: 14,
                  borderRadius: 20,
                  backgroundColor: "#1e1e25",
                  borderWidth: 1,
                  borderColor: "#2c2c36",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: "#2a2a34",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Crown color={colors.accent} size={20} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text size="small" medium style={{ color: colors.onInk }}>
                    {org.access.subscription.plan_name}
                  </Text>
                  <Text size="caption" style={{ color: "#a1a1ad" }}>
                    {org.writable ? "View trial & plan" : "Renew your plan"}
                  </Text>
                </View>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.accent,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ArrowRight color={colors.onAccent} size={18} />
                </View>
              </Pressable>
            </ScrollView>
          </SafeAreaView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={{ flex: 1, alignItems: "flex-start", paddingTop: 56, paddingLeft: 12 }}
            onPress={() => setDrawer(false)}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "#1e1e25",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X color={colors.onInk} size={18} />
            </View>
          </Pressable>
        </View>
      </Modal>
      <RazorpayCheckoutHost />
    </Context.Provider>
  );
}
