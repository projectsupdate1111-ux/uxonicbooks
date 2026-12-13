import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";
import { focusManager } from "@tanstack/react-query";
import { queryClient } from "./query";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const isBackendConfigured = Boolean(url && key);
export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: AsyncStorage,
          flowType: "pkce",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;
export function startAuthLifecycle(): () => void {
  const client = supabase;
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") queryClient.clear();
  });
  const refresh = (state: string) => {
    focusManager.setFocused(state === "active");
    if (state === "active") client.auth.startAutoRefresh();
    else client.auth.stopAutoRefresh();
  };
  if (Platform.OS !== "web") refresh(AppState.currentState ?? "unknown");
  const listener =
    Platform.OS !== "web" ? AppState.addEventListener("change", refresh) : null;
  return () => {
    listener?.remove();
    data.subscription.unsubscribe();
    client.auth.stopAutoRefresh();
  };
}
