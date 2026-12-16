import { useState } from "react";
import { useRouter } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Button,
  Chips,
  EmptyState,
  ErrorState,
  ListItem,
  Skeleton,
  Text,
} from "@/components/ui";
import { useWorkspacesContext } from "@/lib/org";
import { friendlyError } from "@/lib/errors";
import {
  useAccess,
  useCreateWorkspace,
  useSetBusinessType,
  signOut,
} from "../api";
import { businessTypes } from "../contracts";
import {
  INDIAN_STATES,
  GSTIN_PATTERN,
  PHONE_PATTERN,
  normalizeIndianPhone,
} from "../india";
import { AuthGuard } from "../components/Guards";
import { Screen } from "../components/Screen";
import { FormInput } from "../components/FormInput";
import { useAuth } from "@/lib/auth";
import { accessHelpers } from "@/lib/access";
const schema = z
  .object({
    name: z.string().trim().min(2, "Enter a business name.").max(120),
    stateCode: z
      .string()
      .refine(
        (value) => INDIAN_STATES.some(([code]) => code === value),
        "Enter a valid GST state code.",
      ),
    phone: z
      .string()
      .trim()
      .refine(
        (value) => !value || PHONE_PATTERN.test(normalizeIndianPhone(value)),
        "Enter a valid phone number.",
      ),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .refine(
        (value) => !value || GSTIN_PATTERN.test(value),
        "Enter a valid GSTIN.",
      ),
  })
  .refine((value) => !value.gstin || value.gstin.startsWith(value.stateCode), {
    path: ["gstin"],
    message: "GSTIN must match the state code.",
  });
function BusinessPicker({
  orgId,
  onDone,
}: {
  orgId: string;
  onDone: () => void;
}) {
  const { session } = useAuth();
  const access = useAccess(session?.user.id, orgId);
  const save = useSetBusinessType(orgId);
  const [type, setType] = useState("general");
  if (access.isPending) return <Skeleton />;
  if (access.isError)
    return (
      <ErrorState
        error={access.error}
        onRetry={() => {
          void access.refetch();
        }}
      />
    );
  const allowed =
    access.data &&
    accessHelpers(access.data).can("org.settings.manage") &&
    accessHelpers(access.data).writable;
  return (
    <>
      <Text size="title" medium>
        What kind of business do you run?
      </Text>
      <Chips
        items={businessTypes.map(([value, label]) => ({ value, label }))}
        value={type}
        onChange={setType}
      />
      {save.error && <Text tone="danger">{friendlyError(save.error)}</Text>}
      {!allowed && (
        <Text>
          This workspace is read-only or you cannot change its settings.
        </Text>
      )}
      <Button
        title="Save business type"
        disabled={!allowed}
        loading={save.isPending}
        onPress={() => {
          void save
            .mutateAsync(type)
            .then(onDone)
            .catch(() => {});
        }}
      />
      <Button
        title="Finish later"
        variant="secondary"
        disabled={save.isPending}
        onPress={onDone}
      />
    </>
  );
}
function WorkspaceContent() {
  const router = useRouter();
  const { session } = useAuth();
  const context = useWorkspacesContext();
  const create = useCreateWorkspace();
  const [creating, setCreating] = useState(false);
  const [businessOrg, setBusinessOrg] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", stateCode: "33", gstin: "" },
  });
  const stateCode = useWatch({ control: form.control, name: "stateCode" });
  const submit = form.handleSubmit(async (value) => {
    try {
      const result = await create.mutateAsync({
        ...value,
        phone: normalizeIndianPhone(value.phone),
      });
      setBusinessOrg(result.id);
      setCreating(false);
    } catch {}
  });
  const done = () => {
    const selected = context.workspaces.data?.find(
      (item) => item.id === businessOrg,
    );
    setBusinessOrg(null);
    if (selected)
      void context.select(selected).then(() => router.replace("/(app)/(tabs)/home"));
    else router.replace("/(app)/(tabs)/home");
  };
  return (
    <Screen
      title="Your workspaces"
      back={!!context.workspace}
      refreshing={context.workspaces.isRefetching}
      onRefresh={() => {
        void context.workspaces.refetch();
      }}
    >
      {businessOrg ? (
        <BusinessPicker orgId={businessOrg} onDone={done} />
      ) : (
        <>
          {context.workspaces.isPending ? (
            <Skeleton />
          ) : context.workspaces.isError ? (
            <ErrorState
              error={context.workspaces.error}
              onRetry={() => {
                void context.workspaces.refetch();
              }}
            />
          ) : (
            <>
              {context.workspaces.data?.length === 0 && (
                <>
                  <EmptyState
                    title="No workspace found for this account"
                    description={`Signed in as ${session?.user.email ?? "unknown"}. Use the same account as your UXONIC website workspace, or refresh the list.`}
                  />
                  <Button
                    title="Refresh workspaces"
                    variant="secondary"
                    loading={context.workspaces.isFetching}
                    onPress={() => { void context.workspaces.refetch(); }}
                  />
                </>
              )}
              {context.workspaces.data?.map((item) => (
                <ListItem
                  key={item.id}
                  title={item.name}
                  description={item.role}
                  onPress={() => {
                    void context.select(item).then(() =>
                      router.replace("/(app)/(tabs)/home"),
                    );
                  }}
                />
              ))}
            </>
          )}
          {context.workspace && (
            <Button
              title="Choose business type"
              variant="secondary"
              onPress={() => setBusinessOrg(context.workspace!.id)}
            />
          )}
          {creating || context.workspaces.data?.length === 0 ? (
            <>
              <FormInput
                control={form.control}
                name="name"
                label="Business name"
              />
              <FormInput
                control={form.control}
                name="stateCode"
                label="GST state code (e.g. 33 for Tamil Nadu)"
                keyboardType="number-pad"
                maxLength={2}
              />
              <Text size="small" tone="body">
                {INDIAN_STATES.find(([code]) => code === stateCode)?.[1] ??
                  "Select your business state code"}
              </Text>
              <FormInput
                control={form.control}
                name="phone"
                label="Phone (optional)"
                keyboardType="phone-pad"
              />
              <FormInput
                control={form.control}
                name="gstin"
                label="GSTIN (optional)"
                autoCapitalize="characters"
                maxLength={15}
              />
              {create.error && (
                <Text tone="danger">{friendlyError(create.error)}</Text>
              )}
              <Button
                title="Create workspace"
                loading={create.isPending}
                onPress={() => {
                  void submit();
                }}
              />
            </>
          ) : (
            <Button
              title="Create another workspace"
              onPress={() => setCreating(true)}
            />
          )}
          <Button
            title="Log out"
            variant="secondary"
            onPress={() => {
              void signOut().catch(() => {});
            }}
          />
        </>
      )}
    </Screen>
  );
}
export function WorkspaceScreen() {
  return (
    <AuthGuard>
      <WorkspaceContent />
    </AuthGuard>
  );
}
