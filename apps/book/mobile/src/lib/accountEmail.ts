import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "./supabase";

const pending = new Set<string>();

/** The server sends the shared website welcome template only once per user. */
export async function requestWelcomeEmail(userId: string): Promise<void> {
  if (!supabase || pending.has(userId)) return;
  pending.add(userId);
  const key = `uxonic.welcome.${userId}`;
  try {
    if (await AsyncStorage.getItem(key)) return;
    const { data, error } = await supabase.functions.invoke<{ status: string }>(
      "account-email",
      { body: { action: "welcome" } },
    );
    if (error) throw error;
    if (data?.status === "sent" || data?.status === "already")
      await AsyncStorage.setItem(key, "1");
  } catch {
    // Retry when the user next opens their workspace.
  } finally {
    pending.delete(userId);
  }
}
