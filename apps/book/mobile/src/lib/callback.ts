export const AUTH_CALLBACK_URL = "uxonicbooks://auth/callback";
export function callbackCode(url: string) {
  const parsed = new URL(url);
  if (
    parsed.protocol !== "uxonicbooks:" ||
    parsed.hostname !== "auth" ||
    parsed.pathname !== "/callback"
  )
    throw new Error("invalid_auth_link");
  if (parsed.searchParams.has("error")) throw new Error("invalid_auth_link");
  const code = parsed.searchParams.get("code");
  if (!code || code.length > 4096) throw new Error("invalid_auth_link");
  return code;
}
// Both the browser result and the deep-link route may deliver the same one-use code.
export function oncePerCode<T>(exchange: (code: string) => Promise<T>) {
  const pending = new Map<string, Promise<T>>();
  return (code: string) => {
    const existing = pending.get(code);
    if (existing) return existing;
    const result = exchange(code);
    pending.set(code, result);
    if (pending.size > 8) {
      const first = pending.keys().next().value;
      if (first) pending.delete(first);
    }
    return result;
  };
}
