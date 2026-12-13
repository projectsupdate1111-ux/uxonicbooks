import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { initialSession, observeAuth } from "@/modules/core/api";
import { queryClient } from "./query";
type AuthState = {
  session: Session | null;
  ready: boolean;
  error: unknown;
  recovery: boolean;
  finishRecovery: () => Promise<void>;
  refreshSession: () => Promise<Session | null>;
};
const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    let alive = true;
    let receivedEvent = false;
    let previous: string | undefined;
    let revision = 0;
    const dispose = observeAuth((event, value) => {
      if (!alive) return;
      receivedEvent = true;
      const eventRevision = ++revision;
      if (previous && previous !== value?.user.id) queryClient.clear();
      previous = value?.user.id;
      setSession(value);
      setError(null);
      if (event === "PASSWORD_RECOVERY") {
        setRecovery(true);
        void AsyncStorage.setItem(
          "uxonic.recovery",
          value?.user.id ?? "",
        ).catch(() => {});
      }
      if (event === "SIGNED_OUT") {
        setRecovery(false);
        void AsyncStorage.removeItem("uxonic.recovery").catch(() => {});
      }
      if (event === "INITIAL_SESSION") {
        void AsyncStorage.getItem("uxonic.recovery")
          .then((id) => {
            if (alive && eventRevision === revision) {
              setRecovery(!!id && id === value?.user.id);
              setReady(true);
            }
          })
          .catch(() => {
            if (alive && eventRevision === revision) setReady(true);
          });
      } else setReady(true);
    });
    void initialSession()
      .then((value) => {
        if (alive && !receivedEvent) {
          setSession(value);
          setReady(true);
        }
      })
      .catch((reason) => {
        if (alive && !receivedEvent) {
          setError(reason);
          setReady(true);
        }
      });
    return () => {
      alive = false;
      dispose();
    };
  }, []);
  const finishRecovery = async () => {
    await AsyncStorage.removeItem("uxonic.recovery");
    setRecovery(false);
  };
  const refreshSession = useCallback(async () => {
    const value = await initialSession();
    setSession(value);
    setReady(true);
    return value;
  }, []);
  return (
    <Context.Provider
      value={{ session, ready, error, recovery, finishRecovery, refreshSession }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider required");
  return value;
}
