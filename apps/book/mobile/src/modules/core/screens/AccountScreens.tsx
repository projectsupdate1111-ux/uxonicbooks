import { useState } from "react";
import { useRouter } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useOrg } from "@/lib/org";
import { friendlyError } from "@/lib/errors";
import { formatLabel } from "@/lib/format";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Input,
  ListItem,
  Skeleton,
  Text,
} from "@/components/ui";
import { Screen } from "../components/Screen";
import {
  useDeleteAccount,
  useDeletionPreview,
  useMembers,
  useNotifications,
} from "../api";
export { SettingsScreen } from "./WorkspaceSettingsScreen";
export function NotificationsScreen() {
  const { session } = useAuth();
  const org = useOrg();
  const [page, setPage] = useState(0);
  const query = useNotifications(session!.user.id, org.org.id, page);
  return (
    <Screen
      title="Notifications"
      back
      refreshing={query.isRefetching}
      onRefresh={() => {
        void query.refetch();
      }}
    >
      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : (
        <>
          {!query.data.length && (
            <EmptyState
              title="No notifications"
              description="Updates for this workspace will appear here."
            />
          )}
          {query.data.map((item) => (
            <Card key={item.id}>
              <Text medium>{item.title}</Text>
              {item.body && <Text tone="body">{item.body}</Text>}
              <Text size="caption" tone="muted">
                {new Date(item.created_at).toLocaleDateString("en-IN")} ·{" "}
                {item.read_at ? "Read" : "Unread"}
              </Text>
            </Card>
          ))}
          {(page > 0 || query.data.length === 20) && (
            <Pagination page={page} setPage={setPage} hasNext={query.data.length === 20} />
          )}
        </>
      )}
    </Screen>
  );
}
function Pagination({
  page,
  setPage,
  hasNext,
}: {
  page: number;
  setPage: (value: number) => void;
  hasNext: boolean;
}) {
  return (
    <>
      <Text size="small">Page {page + 1}</Text>
      <Button
        title="Previous"
        variant="secondary"
        disabled={page === 0}
        onPress={() => setPage(page - 1)}
      />
      <Button
        title="Next"
        variant="secondary"
        disabled={!hasNext}
        onPress={() => setPage(page + 1)}
      />
    </>
  );
}
export function MembersScreen() {
  const org = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const allowed = org.can("team.manage");
  const query = useMembers(org.org.id, allowed, page);
  return (
    <Screen
      title="Workspace & members"
      back
      refreshing={query.isRefetching}
      onRefresh={() => {
        if (allowed) void query.refetch();
      }}
    >
      <Text size="title" medium>
        {org.org.name}
      </Text>
      <Button
        title="Switch or create workspace"
        variant="secondary"
        onPress={() => router.push("/workspace")}
      />
      {!allowed ? (
        <EmptyState
          title="Member directory restricted"
          description="Your role does not include team management."
        />
      ) : query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : (
        <>
          {query.data.length === 0 && (
            <EmptyState
              title="No members found"
              description="Pull to refresh the directory."
            />
          )}
          {query.data.map((item) => (
            <ListItem
              key={item.user_id}
              title={
                item.profile?.full_name ||
                item.profile?.email ||
                "Workspace member"
              }
              description={formatLabel(item.role) + " · " + formatLabel(item.status)}
            />
          ))}
          {(page > 0 || query.data.length === 20) && (
            <Pagination page={page} setPage={setPage} hasNext={query.data.length === 20} />
          )}
        </>
      )}
    </Screen>
  );
}
export function DeleteAccountScreen() {
  const { session } = useAuth();
  const router = useRouter();
  const preview = useDeletionPreview(session?.user.id);
  const remove = useDeleteAccount();
  const [typed, setTyped] = useState("");
  const blocked =
    preview.data?.some((item) => item.action === "blocked") ?? true;
  return (
    <Screen
      title="Delete account"
      back
      refreshing={preview.isRefetching}
      onRefresh={() => {
        void preview.refetch();
      }}
    >
      <Text tone="danger">
        This permanently deletes your account. Workspaces marked “delete” and
        their data will also be removed. This cannot be undone.
      </Text>
      {preview.isPending ? (
        <Skeleton />
      ) : preview.isError ? (
        <ErrorState
          error={preview.error}
          onRetry={() => {
            void preview.refetch();
          }}
        />
      ) : (
        <>
          {preview.data.length === 0 && (
            <Text>You have no workspaces to leave or delete.</Text>
          )}
          {preview.data.map((item) => (
            <ListItem
              key={item.org_id}
              title={item.name}
              description={
                item.action === "blocked"
                  ? "Transfer administration before continuing"
                  : item.action === "delete"
                    ? "Delete workspace and its data"
                    : "Leave workspace"
              }
            />
          ))}
        </>
      )}
      <Field label="Type DELETE to confirm">
        <Input
          accessibilityLabel="Type DELETE to confirm account deletion"
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="characters"
          editable={!remove.isPending}
        />
      </Field>
      {remove.error && (
        <Text tone="danger" accessibilityRole="alert">
          {friendlyError(remove.error)}
        </Text>
      )}
      <Button
        title="Permanently delete account"
        variant="danger"
        disabled={
          typed !== "DELETE" || blocked || preview.isFetching || preview.isError
        }
        loading={remove.isPending}
        onPress={() => {
          void remove
            .mutateAsync(typed)
            .then(() => router.replace("/auth/login"))
            .catch(() => {
              void preview.refetch();
            });
        }}
      />
      <Button
        title="Keep my account"
        variant="secondary"
        disabled={remove.isPending}
        onPress={() => router.back()}
      />
    </Screen>
  );
}
