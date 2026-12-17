import { useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { UsersRound, ContactRound, Building2, GitBranch, ListTodo } from "lucide-react-native";
import {
  Button,
  Card,
  Text,
  Input,
  ListItem,
  ErrorState,
  Sheet,
} from "@/components/ui";
import { Choice } from "@/components/ui/Choice";
import { TextField, Toggle } from "@/components/ui/FormFields";
import {
  RecordForm,
  options,
  type FormField,
} from "@/components/ui/RecordForm";
import { PagedList } from "@/components/ui/PagedList";
import { QueryState } from "@/components/ui/QueryState";
import { Screen } from "@/modules/core/components/Screen";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { formatRupees, formatLabel } from "@/lib/format";
import {
  leadSchema,
  contactSchema,
  companySchema,
  dealSchema,
  taskSchema,
  LEAD_STATUSES,
  OPEN_LEAD_STATUSES,
  TASK_STATUSES,
  PRIORITIES,
  USER_ACTIVITY_KINDS,
} from "@/domain/crm";
import {
  useCrmRecords,
  useCrmRecord,
  useSaveCrmRecord,
  useStages,
  useLeadSources,
  usePeopleOptions,
  mayEditCrm,
  useConvertLead,
  useActivities,
  useAddActivity,
  type CrmKind,
  type CrmRows,
} from "../api";
export function CrmList({ kind }: { kind: CrmKind }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const query = useCrmRecords(org.id, kind, page, search, filter);
  const stages = useStages(org.id);
  return (
    <Screen
      title={
        kind === "deals"
          ? "Deal Pipeline"
          : kind.charAt(0).toUpperCase() + kind.slice(1)
      }
      back
      scroll={false}
    >
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title={`Create ${kind === "companies" ? "Company" : formatLabel(kind.slice(0, -1))}`}
              disabled={!canWrite("crm.records.create")}
              onPress={() =>
                router.push({ pathname: "/(app)/crm/edit", params: { kind } })
              }
            />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Input
                  accessibilityLabel="Search records"
                  placeholder="Search by name"
                  value={search}
                  onChangeText={(v) => {
                    setSearch(v);
                    setPage(0);
                  }}
                />
              </View>
              {["leads", "tasks", "deals"].includes(kind) && (
                <Choice
                  trigger="filter"
                  label={kind === "deals" ? "Stage" : "Status"}
                  value={filter}
                  optional
                  options={
                    kind === "deals"
                      ? (stages.data || []).map((x) => ({ value: x.id, label: x.name }))
                      : options(kind === "leads" ? LEAD_STATUSES : TASK_STATUSES)
                  }
                  onChange={(v) => {
                    setFilter(v);
                    setPage(0);
                  }}
                />
              )}
            </View>
          </>
        }
        render={(x) => (
          <ListItem
            icon={kind === "leads" ? UsersRound : kind === "contacts" ? ContactRound : kind === "companies" ? Building2 : kind === "deals" ? GitBranch : ListTodo}
            title={"name" in x ? x.name : x.title}
            description={
              "value" in x
                ? formatRupees(x.value) +
                  " · " +
                  (stages.data?.find((s) => s.id === x.stage_id)?.name || "")
                : "status" in x
                  ? formatLabel(x.status)
                  : "email" in x
                    ? x.email || x.phone || ""
                    : ""
            }
            onPress={() =>
              router.push({
                pathname: "/(app)/crm/detail",
                params: { kind, id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function CrmDetail({ kind, id }: { kind: CrmKind; id: string }) {
  const { org, access } = useOrg();
  const { session } = useAuth();
  const router = useRouter();
  const query = useCrmRecord(org.id, kind, id);
  const convert = useConvertLead(org.id);
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState(false);
  const [deal, setDeal] = useState("");
  return (
    <Screen title={`${kind === "companies" ? "Company" : formatLabel(kind.slice(0, -1))} Details`} back>
      <QueryState query={query}>
        {(row) => (
          <>
            <Card>
              <Text size="title">{"name" in row ? row.name : row.title}</Text>
              {Object.entries(row)
                .filter(
                  ([k, v]) =>
                    v != null &&
                    v !== "" &&
                    [
                      "email",
                      "phone",
                      "company_name",
                      "designation",
                      "industry",
                      "website",
                      "gstin",
                      "notes",
                      "description",
                      "status",
                      "priority",
                      "follow_up_at",
                      "due_at",
                      "expected_close",
                      "value",
                    ].includes(k),
                )
                .map(([key, value]) => (
                  <Text key={key}>
                    {formatLabel(key)}: {key === "status" || key === "priority" ? formatLabel(String(value)) : String(value)}
                  </Text>
                ))}
            </Card>
            {mayEditCrm(access, session!.user.id, row) &&
              !("status" in row && row.status === "converted") && (
                <Button
                  title="Edit record"
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/crm/edit",
                      params: { kind, id },
                    })
                  }
                />
              )}
            {kind === "leads" &&
              "status" in row &&
              row.status !== "converted" &&
              mayEditCrm(access, session!.user.id, row) && (
                <Button title="Convert lead" onPress={() => setOpen(true)} />
              )}
            {kind !== "tasks" && <Activities kind={kind} id={id} />}
          </>
        )}
      </QueryState>
      <Sheet visible={open} title="Convert lead" onClose={() => setOpen(false)}>
        <Text>Create a contact from this lead.</Text>
        <Toggle
          label="Also create company"
          value={company}
          onChange={setCompany}
        />
        <TextField
          label="Deal title (optional)"
          value={deal}
          onChange={setDeal}
        />
        {convert.isError && <ErrorState error={convert.error} />}
        <Button
          title="Convert"
          loading={convert.isPending}
          onPress={() =>
            convert.mutate(
              { id, company, dealTitle: deal },
              { onSuccess: () => setOpen(false) },
            )
          }
        />
      </Sheet>
    </Screen>
  );
}
function Activities({
  kind,
  id,
}: {
  kind: Exclude<CrmKind, "tasks">;
  id: string;
}) {
  const { org, canWrite } = useOrg();
  const [page, setPage] = useState(0);
  const query = useActivities(org.id, kind, id, page);
  const save = useAddActivity(org.id, kind, id);
  const [body, setBody] = useState("");
  const [type, setType] =
    useState<(typeof USER_ACTIVITY_KINDS)[number]>("note");
  return (
    <>
      <Text medium>Activity</Text>
      <QueryState query={query}>
        {(data) => (
          <>
            {data.rows.map((x) => (
              <Card key={x.id}>
                <Text>
                  {formatLabel(x.kind)} · {new Date(x.created_at).toLocaleString()}
                </Text>
                <Text>{x.body}</Text>
              </Card>
            ))}
            {(page > 0 || data.total > 20) && (
              <>
                <Button
                  title="Previous activities"
                  variant="secondary"
                  disabled={page === 0}
                  onPress={() => setPage(page - 1)}
                />
                <Button
                  title="More activities"
                  variant="secondary"
                  disabled={(page + 1) * 20 >= data.total}
                  onPress={() => setPage(page + 1)}
                />
              </>
            )}
          </>
        )}
      </QueryState>
      {canWrite("crm.records.create") && (
        <>
          <Choice
            label="Activity type"
            value={type}
            options={options(USER_ACTIVITY_KINDS)}
            onChange={(v) => setType(v as typeof type)}
          />
          <TextField
            label="Activity note"
            value={body}
            onChange={setBody}
            multiline
          />
          {save.isError && <ErrorState error={save.error} />}
          <Button
            title="Add activity"
            loading={save.isPending}
            onPress={() =>
              save.mutate(
                { body, activityKind: type },
                { onSuccess: () => setBody("") },
              )
            }
          />
        </>
      )}
    </>
  );
}
export function CrmEdit({ kind, id }: { kind: CrmKind; id?: string }) {
  const { org } = useOrg();
  const query = useCrmRecord(org.id, kind, id);
  return (
    <Screen title={`${id ? "Edit" : "New"} ${kind === "companies" ? "Company" : formatLabel(kind.slice(0, -1))}`} back>
      {id ? (
        <QueryState query={query}>
          {(row) => <Editor key={id} kind={kind} row={row} />}
        </QueryState>
      ) : (
        <Editor kind={kind} />
      )}
    </Screen>
  );
}
function Editor({ kind, row }: { kind: CrmKind; row?: CrmRows[CrmKind] }) {
  const { org, access, can, canWrite } = useOrg();
  const { session } = useAuth();
  const router = useRouter();
  const people = usePeopleOptions(org.id);
  const stages = useStages(org.id);
  const sources = useLeadSources(org.id);
  const save = useSaveCrmRecord(org.id, kind);
  const raw = (row || {}) as Record<string, unknown>;
  const get = (k: string, fallback: unknown = "") => raw[k] ?? fallback;
  const defaults: Record<string, unknown> = {
    name: get("name"),
    title: get("title"),
    email: get("email"),
    phone: get("phone"),
    notes: get("notes"),
    description: get("description"),
    companyName: get("company_name"),
    sourceId: get("source_id"),
    designation: get("designation"),
    industry: get("industry"),
    website: get("website"),
    gstin: get("gstin"),
    ownerId: get("owner_id", session!.user.id),
    assigneeId: get("assignee_id", session!.user.id),
    status: get("status", kind === "tasks" ? "todo" : "new"),
    priority: get("priority", "medium"),
    followUpAt: get("follow_up_at"),
    dueAt: get("due_at"),
    value: get("value", "0"),
    stageId: get("stage_id"),
    expectedClose: get("expected_close"),
    probability: get("probability"),
    contactId: get("contact_id"),
    companyId: get("company_id"),
  };
  const fields: FormField[] = [
    {
      key: kind === "tasks" || kind === "deals" ? "title" : "name",
      label: "Name / title",
    },
  ];
  if (["leads", "contacts", "companies"].includes(kind))
    fields.push(
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
    );
  if (kind === "leads")
    fields.push(
      { key: "companyName", label: "Company" },
      { key: "sourceId", label: "Lead source", optional: true, options: (sources.data ?? []).filter((source) => source.is_active || source.id === get("source_id")).map((source) => ({ value: source.id, label: source.name })) },
      { key: "status", label: "Status", options: options(OPEN_LEAD_STATUSES) },
      { key: "followUpAt", label: "Follow up (YYYY-MM-DDTHH:mm)" },
    );
  if (kind === "contacts")
    fields.push({ key: "designation", label: "Designation" });
  if (kind === "companies")
    fields.push(
      { key: "industry", label: "Industry" },
      { key: "website", label: "Website" },
      { key: "gstin", label: "GSTIN" },
    );
  if (kind === "deals")
    fields.push(
      { key: "value", label: "Deal value (INR)", type: "number" },
      {
        key: "stageId",
        label: "Stage",
        options: (stages.data || []).map((x) => ({
          value: x.id,
          label: x.name,
        })),
      },
      { key: "expectedClose", label: "Expected close (YYYY-MM-DD)" },
      { key: "probability", label: "Probability (%)", type: "number" },
    );
  if (kind === "tasks")
    fields.push(
      { key: "status", label: "Status", options: options(TASK_STATUSES) },
      { key: "dueAt", label: "Due (YYYY-MM-DDTHH:mm)" },
      { key: "description", label: "Description", type: "multiline" },
    );
  if (kind === "leads" || kind === "tasks")
    fields.push({
      key: "priority",
      label: "Priority",
      options: options(PRIORITIES),
    });
  fields.push({
    key: kind === "tasks" ? "assigneeId" : "ownerId",
    label: kind === "tasks" ? "Assigned to" : "Owner",
    options: people.data || [],
    disabled: !can("crm.assign"),
  });
  if (kind !== "tasks" && kind !== "deals")
    fields.push({ key: "notes", label: "Notes", type: "multiline" });
  return (
    <RecordForm
      defaults={defaults}
      fields={fields}
      schema={
        {
          leads: leadSchema,
          contacts: contactSchema,
          companies: companySchema,
          deals: dealSchema,
          tasks: taskSchema,
        }[kind]
      }
      pending={save.isPending}
      error={save.error}
      disabled={
        row
          ? !mayEditCrm(access, session!.user.id, row)
          : !canWrite("crm.records.create")
      }
      onSave={(input) =>
        save.mutate(
          { id: row?.id, input },
          {
            onSuccess: (x) =>
              router.replace({
                pathname: "/(app)/crm/detail",
                params: { kind, id: x.id },
              }),
          },
        )
      }
    />
  );
}
