import { useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { UsersRound, CalendarCheck, Umbrella, UserRound, CalendarDays, Wallet, SlidersHorizontal } from "lucide-react-native";
import { DashboardHero, DashboardEmpty, MetricStrip, SectionHeading, ActionPill, QuickGrid, DashboardList, DashboardRow } from "@/modules/core/components/ModuleDashboard";
import {
  Button,
  Card,
  Text,
  ListItem,
  Input,
  Sheet,
  ErrorState,
} from "@/components/ui";
import {
  RecordForm,
  options,
  type FormField,
} from "@/components/ui/RecordForm";
import { TextField, Toggle } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { QueryState } from "@/components/ui/QueryState";
import { PagedList } from "@/components/ui/PagedList";
import { Screen } from "@/modules/core/components/Screen";
import { useOrg } from "@/lib/org";
import { today } from "@/lib/dates";
import { formatRupees, formatLabel } from "@/lib/format";
import {
  employeeSchema,
  EMPLOYMENT_TYPES,
  LEAVE_STATUSES,
  formatDuration,
} from "@/domain/hr";
import type { EmployeeRow } from "@/lib/database.types";
import { usePeopleOptions } from "@/modules/crm/api";
import { shareHtml, escapeHtml } from "@/modules/billing/pdf";
import {
  useHrOverview,
  useCheckAttendance,
  useEmployees,
  useEmployee,
  useSaveEmployee,
  useHrReferences,
  useAttendance,
  useLeaves,
  useLeaveBalances,
  useApplyLeave,
  useLeaveAction,
  usePayslips,
  usePayslip,
} from "./api";
export function HrHome() {
  const { org, writable } = useOrg();
  const router = useRouter();
  const overview = useHrOverview(org.id);
  const employees = useEmployees(org.id, 0, "");
  const check = useCheckAttendance(org.id);
  const go = (path: "employees" | "settings" | "leave" | "payslips") => router.push(("/(app)/hr/" + path) as "/(app)/hr/employees");
  return <Screen title="HR" dashboardHeader compact><QueryState query={overview}>{(x) => <View style={{ gap: 14 }}>
    <DashboardHero module="HR" title="Your team, in sync." description="Attendance, leave and people in one view." Icon={UsersRound} />
    <MetricStrip items={[
      { label: "Employees", value: String(x.team?.headcount ?? employees.data?.total ?? 0), Icon: UsersRound, onPress: () => go("employees") },
      { label: "Present Today", value: String(x.team?.present ?? 0), Icon: CalendarCheck, onPress: () => router.push("/(app)/hr/attendance") },
      { label: "On Leave", value: String(x.team?.on_leave ?? 0), Icon: Umbrella, onPress: () => go("leave") },
    ]} />
    {x.me && <ActionPill title={x.me.open ? "Check Out" : "Mark Attendance"} Icon={CalendarCheck} disabled={!writable || check.isPending || (!x.me.open && !!x.me.attendance?.check_out)} onPress={() => check.mutate(x.me!.open ? "out" : "in")} />}
    {check.isError && <ErrorState error={check.error} />}
    <View><SectionHeading title="Employee List" onPress={() => go("employees")} /><DashboardList>
      {employees.data?.rows.slice(0, 3).map((employee) => <DashboardRow key={employee.id} title={employee.full_name} subtitle={employee.designation || employee.employee_code || "Employee"} Icon={UserRound} onPress={() => router.push({ pathname: "/(app)/hr/employee", params: { id: employee.id } })} />)}
      {employees.data?.rows.length === 0 && <DashboardEmpty message="Your team will appear here." Icon={UsersRound} />}
      {employees.isError && <Text>Could not load employees</Text>}
    </DashboardList></View>
    <QuickGrid items={[
      { title: "Attendance", Icon: CalendarCheck, onPress: () => router.push("/(app)/hr/attendance") },
      { title: "Employees", Icon: UsersRound, onPress: () => go("employees") },
      { title: "Leave", Icon: CalendarDays, onPress: () => go("leave") },
      { title: "Payroll", Icon: Wallet, onPress: () => go("payslips") },
      { title: "Settings", Icon: SlidersHorizontal, onPress: () => go("settings") },
    ]} />
  </View>}</QueryState></Screen>;
}
export function Employees() {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const query = useEmployees(org.id, page, search);
  return (
    <Screen title="Employees" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="Add Employee"
              disabled={!canWrite("hr.employees.manage")}
              onPress={() => router.push("/(app)/hr/employee-edit")}
            />
            <Input
              accessibilityLabel="Search employees"
              value={search}
              onChangeText={(v) => {
                setSearch(v);
                setPage(0);
              }}
            />
          </>
        }
        render={(x) => (
          <ListItem
            title={x.full_name}
            description={[x.employee_code, x.designation]
              .filter(Boolean)
              .join(" · ")}
            onPress={() =>
              router.push({
                pathname: "/(app)/hr/employee",
                params: { id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function EmployeeDetail({ id }: { id: string }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const query = useEmployee(org.id, id);
  return (
    <Screen title="Employee" back>
      <QueryState query={query}>
        {(x) => (
          <>
            <Card>
              <Text size="title">{x.full_name}</Text>
              <Text>
                {x.employee_code} · {x.designation}
              </Text>
              <Text>{x.email}</Text>
              <Text>{x.phone}</Text>
              <Text>Joined {x.date_of_joining || "—"}</Text>
              <Text>{x.employment_type.replaceAll("_", " ")}</Text>
            </Card>
            <Button
              title="Edit Employee"
              disabled={!canWrite("hr.employees.manage")}
              onPress={() =>
                router.push({
                  pathname: "/(app)/hr/employee-edit",
                  params: { id },
                })
              }
            />
            <Button
              title="Attendance History"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: "/(app)/hr/attendance",
                  params: { id },
                })
              }
            />
          </>
        )}
      </QueryState>
    </Screen>
  );
}
export function EmployeeEdit({ id }: { id?: string }) {
  const { org } = useOrg();
  const query = useEmployee(org.id, id);
  return (
    <Screen title={id ? "Edit Employee" : "New Employee"} back>
      {id ? (
        <QueryState query={query}>
          {(row) => <EmployeeForm row={row} />}
        </QueryState>
      ) : (
        <EmployeeForm />
      )}
    </Screen>
  );
}
function EmployeeForm({ row }: { row?: EmployeeRow }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const save = useSaveEmployee(org.id);
  const refs = useHrReferences(org.id);
  const people = usePeopleOptions(org.id);
  const [offs, setOffs] = useState<number[]>(row?.weekly_offs || [0]);
  const fields: FormField[] = [
    { key: "fullName", label: "Full name" },
    { key: "employeeCode", label: "Employee code" },
    {
      key: "userId",
      label: "Linked workspace account",
      options: people.data || [],
      optional: true,
    },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "designation", label: "Designation" },
    {
      key: "departmentId",
      label: "Department",
      options: (refs.data?.departments || []).map((x) => ({
        value: x.id,
        label: x.name,
      })),
      optional: true,
    },
    {
      key: "shiftId",
      label: "Shift",
      options: (refs.data?.shifts || []).map((x) => ({
        value: x.id,
        label: x.name,
      })),
      optional: true,
    },
    {
      key: "employmentType",
      label: "Employment type",
      options: options(EMPLOYMENT_TYPES),
    },
    { key: "dateOfJoining", label: "Joining date (YYYY-MM-DD)" },
    { key: "dateOfBirth", label: "Birth date (YYYY-MM-DD)" },
    { key: "emergencyContact", label: "Emergency contact" },
    { key: "notes", label: "Notes", type: "multiline" },
  ];
  return (
    <RecordForm
      schema={employeeSchema}
      overrides={{ weeklyOffs: offs }}
      fields={fields}
      defaults={{
        fullName: row?.full_name || "",
        employeeCode: row?.employee_code || "",
        userId: row?.user_id || "",
        email: row?.email || "",
        phone: row?.phone || "",
        departmentId: row?.department_id || "",
        designation: row?.designation || "",
        shiftId: row?.shift_id || "",
        managerId: row?.manager_id || "",
        employmentType: row?.employment_type || "full_time",
        dateOfJoining: row?.date_of_joining || today(),
        dateOfBirth: row?.date_of_birth || "",
        weeklyOffs: row?.weekly_offs || [0],
        emergencyContact: row?.emergency_contact || "",
        notes: row?.notes || "",
      }}
      pending={save.isPending}
      error={save.error}
      disabled={!canWrite("hr.employees.manage")}
      onSave={(v) =>
        save.mutate(
          {
            id: row?.id,
            input: employeeSchema.parse({ ...v, weeklyOffs: offs }),
          },
          {
            onSuccess: (x) =>
              router.replace({
                pathname: "/(app)/hr/employee",
                params: { id: x.id },
              }),
          },
        )
      }
    >
      <Text medium>Weekly days off</Text>
      {[
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ].map((day, i) => (
        <Toggle
          key={day}
          label={day}
          value={offs.includes(i)}
          onChange={(value) =>
            setOffs(value ? [...offs, i] : offs.filter((x) => x !== i))
          }
        />
      ))}
    </RecordForm>
  );
}
export function Attendance({ id }: { id: string }) {
  const { org } = useOrg();
  const [page, setPage] = useState(0);
  const query = useAttendance(org.id, id, page);
  return (
    <Screen title="Attendance History" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        render={(x) => (
          <Card>
            <Text medium>
              {x.date} · {formatLabel(x.status)}
            </Text>
            <Text>
              In: {x.check_in ? new Date(x.check_in).toLocaleTimeString() : "—"}{" "}
              · Out:{" "}
              {x.check_out ? new Date(x.check_out).toLocaleTimeString() : "—"}
            </Text>
            <Text>
              Worked {formatDuration(x.worked_minutes)} · Late {x.late_minutes}{" "}
              min
            </Text>
            {x.note && <Text>{x.note}</Text>}
          </Card>
        )}
      />
    </Screen>
  );
}
export function Leaves() {
  const { org, writable, canWrite } = useOrg();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const query = useLeaves(org.id, page, status);
  const overview = useHrOverview(org.id);
  const me = overview.data?.me?.employee_id;
  const balances = useLeaveBalances(org.id, me);
  const refs = useHrReferences(org.id);
  const save = useApplyLeave(org.id);
  const action = useLeaveAction(org.id);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("");
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [half, setHalf] = useState(false);
  const [reason, setReason] = useState("");
  const [decision, setDecision] = useState<{
    id: string;
    action: "approved" | "rejected" | "cancel";
  } | null>(null);
  const [note, setNote] = useState("");
  return (
    <Screen title="Leave" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="Request leave"
              disabled={!me || !writable}
              onPress={() => setOpen(true)}
            />
            {balances.data?.map((x) => (
              <Text key={x.leave_type_id}>
                {x.name}: {x.balance ?? "Unlimited"} available · {x.pending}{" "}
                pending
              </Text>
            ))}
            <Choice
              label="Status"
              value={status}
              optional
              options={options(LEAVE_STATUSES)}
              onChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            />
          </>
        }
        render={(x) => (
          <Card>
            <Text medium>
              {refs.data?.leaveTypes.find((t) => t.id === x.leave_type_id)
                ?.name || "Leave"}{" "}
              · {x.days} days
            </Text>
            <Text>
              {x.from_date} to {x.to_date} · {formatLabel(x.status)}
            </Text>
            <Text>{x.reason}</Text>
            {x.decision_note && <Text>{x.decision_note}</Text>}
            {x.status === "pending" && canWrite("hr.leave.approve") && (
              <>
                <Button
                  title="Approve leave"
                  onPress={() => setDecision({ id: x.id, action: "approved" })}
                />
                <Button
                  title="Reject leave"
                  variant="secondary"
                  onPress={() => setDecision({ id: x.id, action: "rejected" })}
                />
              </>
            )}
            {x.employee_id === me &&
              ["pending", "approved"].includes(x.status) &&
              writable && (
                <Button
                  title="Cancel request"
                  variant="secondary"
                  onPress={() => setDecision({ id: x.id, action: "cancel" })}
                />
              )}
          </Card>
        )}
      />
      <Sheet
        visible={open}
        title="Request leave"
        onClose={() => setOpen(false)}
      >
        <Choice
          label="Leave type"
          value={type}
          options={(refs.data?.leaveTypes || []).map((x) => ({
            value: x.id,
            label: x.name,
          }))}
          onChange={setType}
        />
        <TextField label="From (YYYY-MM-DD)" value={from} onChange={setFrom} />
        <TextField label="To (YYYY-MM-DD)" value={to} onChange={setTo} />
        <Toggle label="Half day" value={half} onChange={setHalf} />
        <TextField label="Reason" value={reason} onChange={setReason} />
        {save.isError && <ErrorState error={save.error} />}
        <Button
          title="Submit request"
          loading={save.isPending}
          onPress={() => {
            if (me)
              save.mutate(
                {
                  employeeId: me,
                  leaveTypeId: type,
                  fromDate: from,
                  toDate: to,
                  halfDay: half,
                  reason,
                },
                { onSuccess: () => setOpen(false) },
              );
          }}
        />
      </Sheet>
      <Sheet
        visible={!!decision}
        title="Confirm leave decision"
        onClose={() => setDecision(null)}
      >
        <Text>
          {decision?.action === "cancel"
            ? "Cancel this leave request?"
            : "Apply this decision to the leave request?"}
        </Text>
        <TextField label="Decision note" value={note} onChange={setNote} />
        {action.isError && <ErrorState error={action.error} />}
        <Button
          title="Confirm"
          loading={action.isPending}
          onPress={() => {
            if (decision)
              action.mutate(
                { ...decision, note },
                {
                  onSuccess: () => {
                    setDecision(null);
                    setNote("");
                  },
                },
              );
          }}
        />
      </Sheet>
    </Screen>
  );
}
export function Payslips() {
  const { org } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const query = usePayslips(org.id, page);
  return (
    <Screen title="Payslips" back scroll={false}>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        render={(x) => (
          <ListItem
            title={x.month + " · " + formatRupees(x.net_pay)}
            description={formatLabel(x.status)}
            onPress={() =>
              router.push({
                pathname: "/(app)/hr/payslip",
                params: { id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function Payslip({ id }: { id: string }) {
  const { org } = useOrg();
  const query = usePayslip(org.id, id);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Screen title="Payslip" back>
      <QueryState query={query}>
        {(x) => (
          <>
            <Card>
              <Text size="title">{x.month}</Text>
              <Text>{formatLabel(x.status)}</Text>
              <Text>
                Paid days: {x.paid_days} / {x.working_days}
              </Text>
              {(
                [
                  "monthly_salary",
                  "earned",
                  "allowances",
                  "bonus",
                  "deductions",
                  "net_pay",
                ] as const
              ).map((k) => (
                <Text key={k}>
                  {k.replaceAll("_", " ")}: {formatRupees(x[k])}
                </Text>
              ))}
            </Card>
            <Button
              title="Share payslip PDF"
              loading={busy}
              onPress={() => {
                setBusy(true);
                setError(null);
                void shareHtml(
                  '<html><head><meta charset="utf-8"></head><body><h1>' +
                    escapeHtml(org.name) +
                    "</h1><h2>Payslip " +
                    escapeHtml(x.month) +
                    "</h2><p>Employee: " +
                    escapeHtml(x.employee_id) +
                    "</p>" +
                    (
                      [
                        "monthly_salary",
                        "earned",
                        "allowances",
                        "bonus",
                        "deductions",
                        "net_pay",
                      ] as const
                    )
                      .map(
                        (k) =>
                          "<p>" +
                          escapeHtml(k.replaceAll("_", " ")) +
                          ": INR " +
                          x[k].toFixed(2) +
                          "</p>",
                      )
                      .join("") +
                    "<p>Paid days: " +
                    x.paid_days +
                    " / " +
                    x.working_days +
                    "</p><p>Status: " +
                    escapeHtml(x.status) +
                    "</p></body></html>",
                )
                  .catch(setError)
                  .finally(() => setBusy(false));
              }}
            />
          </>
        )}
      </QueryState>
      {error != null && <ErrorState error={error} />}
    </Screen>
  );
}
