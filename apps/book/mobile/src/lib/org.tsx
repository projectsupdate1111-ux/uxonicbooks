import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { useAccess, useWorkspaces } from "@/modules/core/api";
import type { Workspace } from "@/modules/core/contracts";
import { accessHelpers } from "./access";
import { useAuth } from "./auth";
import { requestWelcomeEmail } from "./accountEmail";
function useWorkspaceState() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const workspaces = useWorkspaces(userId);
  const [selection, setSelection] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(!userId);
  useEffect(() => {
    let alive = true;
    if (!userId) return;
    void AsyncStorage.getItem("uxonic.workspace." + userId)
      .then((value) => {
        if (alive) {
          setSelection(value);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [userId]);
  const workspace = loaded
    ? (workspaces.data?.find((item) => item.id === selection) ??
      workspaces.data?.[0])
    : undefined;
  const access = useAccess(userId, workspace?.id);
  useEffect(() => {
    if (userId && workspace?.id && access.data) {
      void requestWelcomeEmail(userId);
    }
  }, [userId, workspace?.id, access.data]);
  const select = async (item: Workspace) => {
    setSelection(item.id);
    if (userId)
      await AsyncStorage.setItem("uxonic.workspace." + userId, item.id).catch(
        () => {},
      );
  };
  return { workspaces, workspace, access, loaded, select };
}
const Context = createContext<ReturnType<typeof useWorkspaceState> | null>(
  null,
);
export function WorkspaceProvider({ children }: PropsWithChildren) {
  const value = useWorkspaceState();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useWorkspacesContext() {
  const value = useContext(Context);
  if (!value) throw new Error("WorkspaceProvider required");
  return value;
}
export function useOrg() {
  const value = useWorkspacesContext();
  if (!value.workspace || !value.access.data)
    throw new Error("Workspace access required");
  return {
    org: value.workspace,
    access: value.access.data,
    ...accessHelpers(value.access.data),
    refresh: value.access.refetch,
  };
}
