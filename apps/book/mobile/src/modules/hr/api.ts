import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import * as Location from "expo-location";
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
import { assertWrite } from "@/lib/access";
import { fetchAccess } from "@/modules/core/api";
import { employeeSchema, leaveRequestSchema } from "@/domain/hr";
import { validDate } from "@/lib/dates";
import type { LeaveStatus } from "@/lib/database.types";
export function useHrOverview(orgId: string) {
  return useQuery({
    queryKey: ["hr", orgId, "overview"],
    refetchInterval: 60_000,
    queryFn: async () => read(await db().rpc("hr_overview", { p_org: orgId })),
  });
}
export function useEmployees(
  orgId: string,
  index: number,
  search: string,
  active = true,
) {
  return useQuery({
    queryKey: ["hr", orgId, "employees", index, search, active],
    queryFn: async () =>
      page(
        await db()
          .from("employees")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .eq("is_active", active)
          .ilike("full_name", "%" + searchTerm(search) + "%")
          .order("full_name")
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function useEmployee(orgId: string, id?: string) {
  return useQuery({
    queryKey: ["hr", orgId, "employee", id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from("employees")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id!)
          .maybeSingle(),
      ),
  });
}
export function useHrReferences(orgId: string) {
  return useQuery({
    queryKey: ["hr", orgId, "references"],
    queryFn: async () => {
      const [departments, shifts, leaveTypes, locations] = await Promise.all([
        db().from("departments").select("*").eq("org_id", orgId).order("name"),
        db().from("shifts").select("*").eq("org_id", orgId).order("name"),
        db()
          .from("leave_types")
          .select("*")
          .eq("org_id", orgId)
          .eq("is_active", true)
          .order("name"),
        db().from("hr_locations").select("*").eq("org_id", orgId).order("name"),
      ]);
      return {
        departments: read(departments),
        shifts: read(shifts),
        leaveTypes: read(leaveTypes),
        locations: read(locations),
      };
    },
  });
}
export function useHrSettings(orgId: string, year: number) {
  return useQuery({
    queryKey: ["hr", orgId, "settings", year],
    queryFn: async () => {
      const [shifts, leaveTypes, holidays, departments, locations, policy] = await Promise.all([
        db().from("shifts").select("*").eq("org_id", orgId).order("is_default", { ascending: false }).order("name"),
        db().from("leave_types").select("*").eq("org_id", orgId).order("name"),
        db().from("holidays").select("*").eq("org_id", orgId).gte("date", `${year}-01-01`).lte("date", `${year}-12-31`).order("date"),
        db().from("departments").select("*").eq("org_id", orgId).order("name"),
        db().from("hr_locations").select("*").eq("org_id", orgId).order("name"),
        db().from("hr_policies").select("*").eq("org_id", orgId).maybeSingle(),
      ]);
      return { shifts: read(shifts), leaveTypes: read(leaveTypes), holidays: read(holidays), departments: read(departments), locations: read(locations), policy: result(policy) };
    },
  });
}
type HrSettingAction =
  | { kind: "shift"; id?: string; name: string; start: string; end: string; grace: number }
  | { kind: "leaveType"; id?: string; name?: string; code?: string; quota?: number; active?: boolean }
  | { kind: "department"; name: string }
  | { kind: "deleteDepartment"; id: string }
  | { kind: "holiday"; date: string; name: string }
  | { kind: "deleteHoliday"; id: string }
  | { kind: "geofence"; mode: "off" | "warn" | "block" }
  | { kind: "location"; name: string; lat: number; lng: number; radius: number }
  | { kind: "deleteLocation"; id: string };
export function useHrSettingAction(orgId: string) {
  return useMutation({
    mutationFn: async (action: HrSettingAction) => {
      assertWrite(await fetchAccess(orgId), "hr.employees.manage", "hr");
      switch (action.kind) {
        case "shift": {
          if (!action.name.trim() || !/^([01]\d|2[0-3]):[0-5]\d$/.test(action.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(action.end) || !Number.isInteger(action.grace) || action.grace < 0 || action.grace > 240) throw new Error("invalid_input");
          const values = { name: action.name.trim(), start_time: action.start, end_time: action.end, grace_minutes: action.grace };
          return action.id ? read(await db().from("shifts").update(values).eq("org_id", orgId).eq("id", action.id).select().single()) : read(await db().from("shifts").insert({ ...values, org_id: orgId }).select().single());
        }
        case "leaveType": {
          if (action.quota !== undefined && (!Number.isFinite(action.quota) || action.quota < 0 || action.quota > 365)) throw new Error("invalid_input");
          if (action.id) return read(await db().from("leave_types").update({ annual_quota: action.quota, is_active: action.active }).eq("org_id", orgId).eq("id", action.id).select().single());
          if (!action.name?.trim() || !/^[A-Z]{1,6}$/.test(action.code ?? "") || action.quota === undefined) throw new Error("invalid_input");
          return read(await db().from("leave_types").insert({ org_id: orgId, name: action.name.trim(), code: action.code!, annual_quota: action.quota }).select().single());
        }
        case "department":
          if (!action.name.trim() || action.name.length > 60) throw new Error("invalid_input");
          return read(await db().from("departments").insert({ org_id: orgId, name: action.name.trim() }).select().single());
        case "deleteDepartment": return read(await db().from("departments").delete().eq("org_id", orgId).eq("id", action.id).select("id").single());
        case "holiday":
          if (!validDate(action.date) || !action.name.trim() || action.name.length > 80) throw new Error("invalid_input");
          return read(await db().from("holidays").insert({ org_id: orgId, date: action.date, name: action.name.trim() }).select().single());
        case "deleteHoliday": return read(await db().from("holidays").delete().eq("org_id", orgId).eq("id", action.id).select("id").single());
        case "geofence": return read(await db().from("hr_policies").upsert({ org_id: orgId, geofence: action.mode }, { onConflict: "org_id" }).select().single());
        case "location":
          if (!action.name.trim() || !Number.isFinite(action.lat) || !Number.isFinite(action.lng) || !Number.isInteger(action.radius) || Math.abs(action.lat) > 90 || Math.abs(action.lng) > 180 || action.radius < 25 || action.radius > 5000) throw new Error("invalid_input");
          return read(await db().from("hr_locations").insert({ org_id: orgId, name: action.name.trim(), lat: action.lat, lng: action.lng, radius_m: action.radius }).select().single());
        case "deleteLocation": return read(await db().from("hr_locations").delete().eq("org_id", orgId).eq("id", action.id).select("id").single());
      }
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useSaveEmployee(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: z.input<typeof employeeSchema>;
    }) => {
      assertWrite(await fetchAccess(orgId), "hr.employees.manage", "hr");
      const v = employeeSchema.parse(input);
      if (
        (v.dateOfJoining && !validDate(v.dateOfJoining)) ||
        (v.dateOfBirth && !validDate(v.dateOfBirth))
      )
        throw new Error("invalid_date");
      const values = {
        full_name: v.fullName,
        employee_code: v.employeeCode ?? null,
        user_id: v.userId ?? null,
        email: v.email ?? null,
        phone: v.phone ?? null,
        department_id: v.departmentId ?? null,
        designation: v.designation ?? null,
        shift_id: v.shiftId ?? null,
        manager_id: v.managerId ?? null,
        employment_type: v.employmentType,
        date_of_joining: v.dateOfJoining ?? null,
        date_of_birth: v.dateOfBirth ?? null,
        weekly_offs: v.weeklyOffs,
        emergency_contact: v.emergencyContact ?? null,
        notes: v.notes ?? null,
      };
      return id
        ? read(
            await db()
              .from("employees")
              .update(values)
              .eq("org_id", orgId)
              .eq("id", id)
              .select()
              .single(),
          )
        : read(
            await db()
              .from("employees")
              .insert({
                ...values,
                org_id: orgId,
                created_by: await currentUserId(),
              })
              .select()
              .single(),
          );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
async function selfService(orgId: string) {
  const access = await fetchAccess(orgId);
  if (
    !access.writable ||
    access.org_status !== "active" ||
    !access.modules.includes("hr")
  )
    throw new Error("write_not_allowed");
  const overview = read(await db().rpc("hr_overview", { p_org: orgId }));
  if (!overview.me) throw new Error("not_an_employee");
  return overview.me;
}
export function useCheckAttendance(orgId: string) {
  return useMutation({
    mutationFn: async (kind: "in" | "out") => {
      await selfService(orgId);
      if (kind === "out")
        return read(await db().rpc("hr_check_out", { p_org: orgId }));
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted")
        throw new Error("location_permission_denied");
      if (!(await Location.hasServicesEnabledAsync()))
        throw new Error("location_unavailable");
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const location = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(
              () => reject(new Error("location_unavailable")),
              20_000,
            );
          }),
        ]);
        return read(
          await db().rpc("hr_check_in", {
            p_org: orgId,
            p_location: {
              lat: location.coords.latitude,
              lng: location.coords.longitude,
              accuracy: location.coords.accuracy ?? undefined,
            },
          }),
        );
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useAttendance(
  orgId: string,
  employeeId: string,
  index: number,
) {
  return useQuery({
    queryKey: ["hr", orgId, "attendance", employeeId, index],
    enabled: !!employeeId,
    queryFn: async () =>
      page(
        await db()
          .from("attendance")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .eq("employee_id", employeeId)
          .order("date", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function useMonthlyAttendance(orgId: string, month: string) {
  return useQuery({
    queryKey: ["hr", orgId, "monthly-attendance", month],
    queryFn: async () => {
      const start = `${month}-01`;
      const [year = 2026, number = 1] = month.split("-").map(Number);
      const end = new Date(year, number, 1).toISOString().slice(0, 10);
      return read(await db().from("attendance").select("*").eq("org_id", orgId).gte("date", start).lt("date", end).order("date", { ascending: false }).limit(1000));
    },
  });
}
export function useLeaves(orgId: string, index: number, status: string) {
  return useQuery({
    queryKey: ["hr", orgId, "leave", index, status],
    queryFn: async () => {
      let query = db()
        .from("leave_requests")
        .select("*", { count: "exact" })
        .eq("org_id", orgId);
      if (status) query = query.eq("status", status as LeaveStatus);
      return page(
        await query
          .order("from_date", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      );
    },
  });
}
export function useLeaveBalances(orgId: string, employeeId?: string) {
  return useQuery({
    queryKey: ["hr", orgId, "balances", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      read(
        await db()
          .from("employees")
          .select("id")
          .eq("org_id", orgId)
          .eq("id", employeeId!)
          .single(),
      );
      return read(
        await db().rpc("hr_leave_balances", { p_employee: employeeId! }),
      );
    },
  });
}
export function useApplyLeave(orgId: string) {
  return useMutation({
    mutationFn: async (input: z.input<typeof leaveRequestSchema>) => {
      const me = await selfService(orgId);
      const v = leaveRequestSchema.parse(input);
      if (v.employeeId !== me.employee_id) throw new Error("forbidden");
      if (!validDate(v.fromDate) || !validDate(v.toDate))
        throw new Error("invalid_date");
      return read(
        await db()
          .from("leave_requests")
          .insert({
            org_id: orgId,
            employee_id: me.employee_id,
            leave_type_id: v.leaveTypeId,
            from_date: v.fromDate,
            to_date: v.toDate,
            half_day: v.halfDay,
            reason: v.reason ?? null,
            created_by: await currentUserId(),
          })
          .select()
          .single(),
      );
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function useLeaveAction(orgId: string) {
  return useMutation({
    mutationFn: async ({
      id,
      action,
      note,
    }: {
      id: string;
      action: "cancel" | "approved" | "rejected";
      note?: string;
    }) => {
      const leave = read(
        await db()
          .from("leave_requests")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id)
          .single(),
      );
      if (action === "cancel") {
        const me = await selfService(orgId);
        if (leave.employee_id !== me.employee_id) throw new Error("forbidden");
        result(await db().rpc("hr_cancel_leave", { p_id: id }));
      } else {
        assertWrite(await fetchAccess(orgId), "hr.leave.approve", "hr");
        result(
          await db().rpc("hr_decide_leave", {
            p_id: id,
            p_status: action,
            p_note: note || null,
          }),
        );
      }
    },
    onSuccess: () => refreshModule(orgId),
  });
}
export function usePayslips(orgId: string, index: number) {
  return useQuery({
    queryKey: ["hr", orgId, "payslips", index],
    queryFn: async () =>
      page(
        await db()
          .from("payslips")
          .select("*", { count: "exact" })
          .eq("org_id", orgId)
          .order("month", { ascending: false })
          .range(index * PAGE_SIZE, (index + 1) * PAGE_SIZE - 1),
      ),
  });
}
export function usePayslip(orgId: string, id: string) {
  return useQuery({
    queryKey: ["hr", orgId, "payslip", id],
    enabled: !!id,
    queryFn: async () =>
      result(
        await db()
          .from("payslips")
          .select("*")
          .eq("org_id", orgId)
          .eq("id", id)
          .maybeSingle(),
      ),
  });
}
