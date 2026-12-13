import { useMutation, useQuery } from "@tanstack/react-query";
import {
  db,
  read,
  result,
  page,
  PAGE_SIZE,
  searchTerm,
  currentUserId,
  refreshModule,
} from "@/lib/data";
import { assertWrite, type Access } from "@/lib/access";
import { fetchAccess } from "@/modules/core/api";
import {
  leadSchema,
  contactSchema,
  companySchema,
  dealSchema,
  taskSchema,
} from "@/domain/crm";
import type {
  LeadRow,
  ContactRow,
  CompanyRow,
  DealRow,
  TaskRow,
  ActivityKind,
} from "@/lib/database.types";
export type CrmKind = "leads" | "contacts" | "companies" | "deals" | "tasks";
export type CrmRows = {
  leads: LeadRow;
  contacts: ContactRow;
  companies: CompanyRow;
  deals: DealRow;
  tasks: TaskRow;
};
export function mayEditCrm(
  access: Access,
  userId: string,
  row: {
    owner_id?: string | null;
    assignee_id?: string;
    created_by: string | null;
  },
) {
  return (
    access.writable &&
    access.org_status === "active" &&
    access.modules.includes("crm") &&
    (access.permissions.includes("crm.leads.update_any") ||
      row.owner_id === userId ||
      row.assignee_id === userId ||
      row.created_by === userId)
  );
}
export function useCrmRecords<K extends CrmKind>(
  orgId: string,
  kind: K,
  index: number,
  search: string,
  filter = "",
) {
  return useQuery({
    queryKey: ["crm", orgId, kind, index, search, filter],
    queryFn: async (): Promise<{ rows: CrmRows[K][]; total: number }> => {
      let query = db()
        .from(kind as CrmKind)
        .select("*", { count: "exact" })
        .eq("org_id", orgId)
        .is("deleted_at", null);
      const term = searchTerm(search);
      if (term)
        query = query.ilike(
          kind === "deals" || kind === "tasks" ? "title" : "name",
          "%" + term + "%",
        );
      if (filter)
        query = query.filter(
          kind === "deals" ? "stage_id" : "status",
          "eq",
          filter,
        );
      const response = await query
        .order("created_at", { ascending: false })
        .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1);
      return {
        rows: read(response) as unknown as CrmRows[K][],
        total: response.count ?? 0,
      };
    },
  });
}
export function useCrmRecord<K extends CrmKind>(
  orgId: string,
  kind: K,
  id?: string,
) {
  return useQuery({
    queryKey: ["crm", orgId, kind, "detail", id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from(kind as CrmKind)
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .is("deleted_at", null)
          .maybeSingle(),
      ) as CrmRows[K] | null,
  });
}
export function useCrmOverview(orgId: string) {
  return useQuery({
    queryKey: ["crm", orgId, "overview"],
    queryFn: async () => read(await db().rpc("crm_overview", { p_org: orgId })),
  });
}
export function usePipelines(orgId: string) {
  return useQuery({
    queryKey: ["crm", orgId, "pipelines"],
    queryFn: async () =>
      read(
        await db()
          .from("pipelines")
          .select("*")
          .eq("org_id", orgId)
          .order("sort_order"),
      ),
  });
}
export function useStages(orgId: string) {
  return useQuery({
    queryKey: ["crm", orgId, "stages"],
    queryFn: async () =>
      read(
        await db()
          .from("pipeline_stages")
          .select("*")
          .eq("org_id", orgId)
          .order("position"),
      ),
  });
}
export function useLeadSources(orgId: string) {
  return useQuery({
    queryKey: ["crm", orgId, "sources"],
    queryFn: async () => read(await db().from("lead_sources").select("*").eq("org_id", orgId).order("sort_order")),
  });
}
export function useSavePipeline(orgId: string) {
  return useMutation({
    mutationFn: async ({ id, name }: { id?: string; name: string }) => {
      assertWrite(await fetchAccess(orgId), "crm.pipeline.manage", "crm");
      const clean = name.trim();
      if (!clean || clean.length > 60) throw new Error("invalid_input");
      if (id) return read(await db().from("pipelines").update({ name: clean }).eq("org_id", orgId).eq("id", id).select().single());
      const pipeline = read(await db().from("pipelines").insert({ org_id: orgId, name: clean }).select().single());
      const defaults = [["New", "open", 10], ["In progress", "open", 50], ["Won", "won", 100], ["Lost", "lost", 0]] as const;
      for (const [i, [stageName, kind, probability]] of defaults.entries())
        read(await db().from("pipeline_stages").insert({ org_id: orgId, pipeline_id: pipeline.id, name: stageName, kind, probability, position: i + 1 }).select("id").single());
      return pipeline;
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useSaveStage(orgId: string) {
  return useMutation({
    mutationFn: async ({ id, pipelineId, values }: { id?: string; pipelineId: string; values: { name?: string; kind?: "open" | "won" | "lost"; probability?: number; position?: number } }) => {
      assertWrite(await fetchAccess(orgId), "crm.pipeline.manage", "crm");
      if (values.name !== undefined && (!values.name.trim() || values.name.length > 40)) throw new Error("invalid_input");
      if (values.probability !== undefined && (values.probability < 0 || values.probability > 100)) throw new Error("invalid_input");
      if (id) return read(await db().from("pipeline_stages").update(values).eq("org_id", orgId).eq("pipeline_id", pipelineId).eq("id", id).select().single());
      if (!values.name || values.position === undefined) throw new Error("invalid_input");
      return read(await db().from("pipeline_stages").insert({ org_id: orgId, pipeline_id: pipelineId, name: values.name.trim(), position: values.position, kind: values.kind ?? "open", probability: values.probability ?? 50 }).select().single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useDeleteStage(orgId: string) {
  return useMutation({
    mutationFn: async (id: string) => {
      assertWrite(await fetchAccess(orgId), "crm.pipeline.manage", "crm");
      return read(await db().from("pipeline_stages").delete().eq("org_id", orgId).eq("id", id).select("id").single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useSaveLeadSource(orgId: string) {
  return useMutation({
    mutationFn: async ({ id, name, active }: { id?: string; name?: string; active?: boolean }) => {
      assertWrite(await fetchAccess(orgId), "crm.pipeline.manage", "crm");
      if (id) return read(await db().from("lead_sources").update({ is_active: active }).eq("org_id", orgId).eq("id", id).select().single());
      const clean = name?.trim() ?? "";
      if (!clean || clean.length > 60) throw new Error("invalid_input");
      return read(await db().from("lead_sources").insert({ org_id: orgId, name: clean }).select().single());
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function usePeopleOptions(orgId: string) {
  return useQuery({
    queryKey: ["people", orgId],
    queryFn: async () => {
      const rows = read(
        await db()
          .from("memberships")
          .select("user_id,role")
          .eq("org_id", orgId)
          .eq("status", "active"),
      );
      if (!rows.length) return [];
      const profiles = read(
        await db()
          .from("profiles")
          .select("id,full_name,email")
          .in(
            "id",
            rows.map((row) => row.user_id),
          ),
      );
      return profiles.map((profile) => ({
        value: profile.id,
        label: profile.full_name || profile.email || "Workspace member",
      }));
    },
  });
}
export function useCustomerOptions(
  orgId: string,
  kind: "contacts" | "companies",
  index: number,
  search: string,
  enabled = true,
) {
  return useQuery({
    queryKey: ["customers", orgId, kind, index, search],
    enabled,
    queryFn: async () => {
      const response = await db()
        .from(kind)
        .select("*", { count: "exact" })
        .eq("org_id", orgId)
        .is("deleted_at", null)
        .ilike("name", "%" + searchTerm(search) + "%")
        .order("name")
        .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1);
      return page(response);
    },
  });
}
export function useSaveCrmRecord(orgId: string, kind: CrmKind) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: Record<string, unknown>;
    }) => {
      const access = await fetchAccess(orgId);
      const userId = await currentUserId();
      let existingOwner: string | null | undefined;
      if (id) {
        const row = read(
          await db()
            .from(kind as CrmKind)
            .select("*")
            .eq("org_id", orgId)
            .eq("id", id)
            .is("deleted_at", null)
            .single(),
        );
        if (!mayEditCrm(access, userId, row)) throw new Error("forbidden");
        existingOwner = "assignee_id" in row ? row.assignee_id : row.owner_id;
      } else assertWrite(access, "crm.records.create", "crm");
      const assign = (owner: string | undefined) => {
        if (
          owner &&
          owner !== (id ? existingOwner : userId) &&
          !access.permissions.includes("crm.assign")
        ) {
          // Existing ownership can be retained without reassigning.
          if (!id || owner !== existingOwner) throw new Error("forbidden");
        }
      };
      if (kind === "leads") {
        const v = leadSchema.parse(input);
        assign(v.ownerId);
        const values = {
          name: v.name,
          email: v.email ?? null,
          phone: v.phone ?? null,
          company_name: v.companyName ?? null,
          source_id: v.sourceId ?? null,
          status: v.status,
          priority: v.priority,
          owner_id: v.ownerId,
          follow_up_at: v.followUpAt ?? null,
          notes: v.notes ?? null,
        };
        return id
          ? read(
              await db()
                .from("leads")
                .update(values)
                .eq("org_id", orgId)
                .eq("id", id)
                .select()
                .single(),
            )
          : read(
              await db()
                .from("leads")
                .insert({ ...values, org_id: orgId, created_by: userId })
                .select()
                .single(),
            );
      }
      if (kind === "contacts") {
        const v = contactSchema.parse(input);
        assign(v.ownerId);
        const values = {
          name: v.name,
          phone: v.phone ?? null,
          email: v.email ?? null,
          designation: v.designation ?? null,
          company_id: v.companyId ?? null,
          owner_id: v.ownerId ?? userId,
          notes: v.notes ?? null,
        };
        return id
          ? read(
              await db()
                .from("contacts")
                .update(values)
                .eq("org_id", orgId)
                .eq("id", id)
                .select()
                .single(),
            )
          : read(
              await db()
                .from("contacts")
                .insert({ ...values, org_id: orgId, created_by: userId })
                .select()
                .single(),
            );
      }
      if (kind === "companies") {
        const v = companySchema.parse(input);
        assign(v.ownerId);
        const values = {
          name: v.name,
          industry: v.industry ?? null,
          phone: v.phone ?? null,
          email: v.email ?? null,
          website: v.website ?? null,
          gstin: v.gstin ?? null,
          owner_id: v.ownerId ?? userId,
          notes: v.notes ?? null,
        };
        return id
          ? read(
              await db()
                .from("companies")
                .update(values)
                .eq("org_id", orgId)
                .eq("id", id)
                .select()
                .single(),
            )
          : read(
              await db()
                .from("companies")
                .insert({ ...values, org_id: orgId, created_by: userId })
                .select()
                .single(),
            );
      }
      if (kind === "tasks") {
        const v = taskSchema.parse(input);
        assign(v.assigneeId);
        const values = {
          title: v.title,
          description: v.description ?? null,
          assignee_id: v.assigneeId,
          due_at: v.dueAt ?? null,
          priority: v.priority,
          status: v.status,
        };
        return id
          ? read(
              await db()
                .from("tasks")
                .update(values)
                .eq("org_id", orgId)
                .eq("id", id)
                .select()
                .single(),
            )
          : read(
              await db()
                .from("tasks")
                .insert({ ...values, org_id: orgId, created_by: userId })
                .select()
                .single(),
            );
      }
      const v = dealSchema.parse(input);
      assign(v.ownerId);
      const stage = read(
        await db()
          .from("pipeline_stages")
          .select("id,pipeline_id,kind")
          .eq("org_id", orgId)
          .eq("id", v.stageId)
          .single(),
      );
      const values = {
        title: v.title,
        value: v.value,
        stage_id: v.stageId,
        pipeline_id: stage.pipeline_id,
        contact_id: v.contactId ?? null,
        company_id: v.companyId ?? null,
        owner_id: v.ownerId,
        expected_close: v.expectedClose ?? null,
        probability: v.probability ?? null,
      };
      return id
        ? read(
            await db()
              .from("deals")
              .update(values)
              .eq("org_id", orgId)
              .eq("id", id)
              .select()
              .single(),
          )
        : read(
            await db()
              .from("deals")
              .insert({ ...values, org_id: orgId, created_by: userId })
              .select()
              .single(),
          );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useConvertLead(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      company,
      dealTitle,
    }: {
      id: string;
      company: boolean;
      dealTitle?: string;
    }) => {
      const access = await fetchAccess(orgId);
      const userId = await currentUserId();
      const lead = read(
        await db()
          .from("leads")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id)
          .single(),
      );
      if (!mayEditCrm(access, userId, lead)) throw new Error("forbidden");
      assertWrite(access, "crm.records.create", "crm");
      return read(
        await db().rpc("convert_lead", {
          p_lead: id,
          p_create_company: company,
          p_deal_title: dealTitle?.trim() || null,
          p_deal_value: null,
        }),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useActivities(
  orgId: string,
  kind: "leads" | "contacts" | "companies" | "deals",
  id: string,
  index: number,
) {
  return useQuery({
    queryKey: ["crm", orgId, "activities", kind, id, index],
    enabled: !!id,
    queryFn: async () => {
      const field = {
        leads: "lead_id",
        contacts: "contact_id",
        companies: "company_id",
        deals: "deal_id",
      } as const;
      return page(
        await db()
          .from("activities")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .eq(field[kind], id)
          .order("created_at", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useAddActivity(
  orgId: string,
  kind: "leads" | "contacts" | "companies" | "deals",
  id: string,
) {
  return useMutation({
    mutationFn: async ({
      body,
      activityKind,
    }: {
      body: string;
      activityKind: ActivityKind;
    }) => {
      assertWrite(await fetchAccess(orgId), "crm.records.create", "crm");
      if (
        !body.trim() ||
        body.length > 5000 ||
        !["note", "call", "email", "meeting"].includes(activityKind)
      )
        throw new Error("invalid_input");
      read(
        await db()
          .from(kind as CrmKind)
          .select("id")
          .eq("org_id", orgId)
          .eq("id", id)
          .single(),
      );
      return read(
        await db()
          .from("activities")
          .insert({
            org_id: orgId,
            actor_id: await currentUserId(),
            kind: activityKind,
            body: body.trim(),
            lead_id: kind === "leads" ? id : null,
            contact_id: kind === "contacts" ? id : null,
            company_id: kind === "companies" ? id : null,
            deal_id: kind === "deals" ? id : null,
          })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useCrmSearch(orgId: string, search: string) {
  return useQuery({
    queryKey: ["crm", orgId, "search", search],
    enabled: search.trim().length >= 2,
    queryFn: async () =>
      read(
        await db().rpc("crm_search", {
          p_org: orgId,
          p_q: search.trim().slice(0, 80),
        }),
      ),
  });
}
