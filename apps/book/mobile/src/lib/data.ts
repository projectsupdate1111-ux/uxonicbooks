import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabase } from "./supabase";
import { queryClient } from "./query";
export const PAGE_SIZE = 20;
export function db(): SupabaseClient<Database> {
  if (!supabase) throw new Error("not_configured");
  return supabase as SupabaseClient<Database>;
}
export function result<T extends { data: unknown; error: unknown }>(
  response: T,
): T["data"] {
  if (response.error) throw response.error;
  return response.data;
}
export function read<T extends { data: unknown; error: unknown }>(
  response: T,
): NonNullable<T["data"]> {
  const data = result(response);
  if (data == null) throw new Error("record_not_found");
  return data as NonNullable<T["data"]>;
}
export function page<
  T extends { data: unknown; error: unknown; count: number | null },
>(response: T) {
  return { rows: read(response), total: response.count ?? 0 };
}
export function searchTerm(value: string) {
  return value
    .replace(/[,()*\\%_]/g, " ")
    .trim()
    .slice(0, 80);
}
export async function currentUserId() {
  const response = await db().auth.getUser();
  if (response.error) throw response.error;
  if (!response.data.user) throw new Error("not_authenticated");
  return response.data.user.id;
}
export async function refreshModule(orgId: string) {
  await queryClient.invalidateQueries({
    predicate: (query) => query.queryKey.includes(orgId),
  });
}
