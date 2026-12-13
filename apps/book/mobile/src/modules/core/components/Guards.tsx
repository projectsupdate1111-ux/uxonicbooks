import type { PropsWithChildren } from "react";
import { Redirect, useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useWorkspacesContext } from "@/lib/org";
import {
  Button,
  EmptyState,
  ErrorState,
  Skeleton,
  useToast,
} from "@/components/ui";
import { Screen } from "./Screen";
import { signOut } from "../api";
import { friendlyError } from "@/lib/errors";
export function AuthGuard({ children }: PropsWithChildren) {
  const auth = useAuth();
  const toast = useToast();
  if (!auth.ready)
    return (
      <Screen title="UXONIC">
        <Skeleton />
      </Screen>
    );
  if (auth.error)
    return (
      <Screen title="Sign-in unavailable">
        <ErrorState
          error={auth.error}
          onRetry={() => {
            void signOut().catch((error) => toast(friendlyError(error)));
          }}
        />
      </Screen>
    );
  if (!auth.session) return <Redirect href="/auth/login" />;
  if (auth.recovery) return <Redirect href="/auth/reset" />;
  return children;
}
export function WorkspaceGuard({ children }: PropsWithChildren) {
  const value = useWorkspacesContext();
  const router = useRouter();
  const toast = useToast();
  const escape = (
    <>
      <Button
        title="Switch workspace"
        variant="secondary"
        onPress={() => router.replace("/workspace")}
      />
      <Button
        title="Log out"
        variant="secondary"
        onPress={() => {
          void signOut().catch((error) => toast(friendlyError(error)));
        }}
      />
    </>
  );
  if (!value.loaded || value.workspaces.isPending)
    return (
      <Screen title="Loading workspace">
        <Skeleton />
        <Skeleton />
      </Screen>
    );
  if (value.workspaces.isError)
    return (
      <Screen title="Workspace">
        <ErrorState
          error={value.workspaces.error}
          onRetry={() => {
            void value.workspaces.refetch();
          }}
        />
        {escape}
      </Screen>
    );
  if (!value.workspace) return <Redirect href="/workspace" />;
  if (value.access.isPending)
    return (
      <Screen title="Loading access">
        <Skeleton />
      </Screen>
    );
  if (value.access.isError)
    return (
      <Screen title="Workspace">
        <ErrorState
          error={value.access.error}
          onRetry={() => {
            void value.access.refetch();
          }}
        />
        {escape}
      </Screen>
    );
  if (!value.access.data || value.access.data.org_status !== "active")
    return (
      <Screen title="Workspace unavailable">
        <EmptyState
          title="This workspace is suspended"
          description="Contact your workspace administrator."
        />
        {escape}
      </Screen>
    );
  return children;
}
