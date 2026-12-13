import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { exchangeAuthCode } from "@/modules/core/api";
import { useAuth } from "@/lib/auth";
import { Screen } from "@/modules/core/components/Screen";
import { Button, Skeleton, Text } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
export default function Callback() {
  const { code, error } = useLocalSearchParams<{
    code?: string;
    error?: string;
  }>();
  const router = useRouter();
  const auth = useAuth();
  const refreshSession = auth.refreshSession;
  const [failed, setFailed] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let alive = true;
    if (error || !code || Array.isArray(code)) {
      return;
    }
    const timeout = setTimeout(() => {
      if (alive) setFailed(new Error("auth_callback_timeout"));
    }, 20000);
    void exchangeAuthCode(code)
      .then(async (result) => {
        if (!result.session) throw new Error("auth_session_missing");
        await refreshSession();
        if (alive) setDone(true);
      })
      .catch((reason) => {
        if (alive) setFailed(reason);
      })
      .finally(() => {
        clearTimeout(timeout);
      });
    return () => {
      alive = false;
      clearTimeout(timeout);
    };
  }, [code, error, refreshSession]);
  useEffect(() => {
    if (done && auth.ready && auth.session)
      router.replace(
        auth.recovery ? "/auth/reset" : "/(app)/(tabs)/home",
      );
  }, [done, auth.ready, auth.session, auth.recovery, router]);
  return (
    <Screen title="Completing sign-in">
      {failed || error || !code || Array.isArray(code) ? (
        <>
          <Text tone="danger">
            {friendlyError(failed ?? new Error("invalid_auth_link"))}
          </Text>
          <Button
            title="Back to sign in"
            onPress={() => router.replace("/auth/login")}
          />
        </>
      ) : (
        <Skeleton />
      )}
    </Screen>
  );
}
