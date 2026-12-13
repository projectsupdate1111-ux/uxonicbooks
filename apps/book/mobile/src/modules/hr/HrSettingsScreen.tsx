import { useState } from "react";
import { Alert, View } from "react-native";
import * as Location from "expo-location";
import { useOrg } from "@/lib/org";
import { friendlyError } from "@/lib/errors";
import { Screen } from "@/modules/core/components/Screen";
import { Button, Card, ErrorState, Input, Skeleton, Text, useToast } from "@/components/ui";
import { Choice } from "@/components/ui/Choice";
import { DateTimeField } from "@/components/ui/DateTimeField";
import { Toggle } from "@/components/ui/FormFields";
import type { LeaveTypeRow, ShiftRow } from "@/lib/database.types";
import { useHrSettings, useHrSettingAction } from "./api";

function ShiftEditor({ shift, writable }: { shift: ShiftRow; writable: boolean }) {
  const { org } = useOrg();
  const save = useHrSettingAction(org.id);
  const toast = useToast();
  const [name, setName] = useState(shift.name);
  const [start, setStart] = useState(shift.start_time.slice(0, 5));
  const [end, setEnd] = useState(shift.end_time.slice(0, 5));
  const [grace, setGrace] = useState(String(shift.grace_minutes));
  return <Card>
    <Text medium>{shift.name}{shift.is_default ? " · Default" : ""}</Text>
    <Text size="caption" tone="muted">{shift.start_time.slice(0, 5)}–{shift.end_time.slice(0, 5)} · {shift.grace_minutes} min grace</Text>
    {writable && <>
      <Input accessibilityLabel="Shift name" value={name} onChangeText={setName} placeholder="Shift name" />
      <DateTimeField label="Start Time" value={start} onChange={setStart} timeOnly />
      <DateTimeField label="End Time" value={end} onChange={setEnd} timeOnly />
      <Input accessibilityLabel="Grace minutes" value={grace} onChangeText={setGrace} keyboardType="number-pad" placeholder="Grace minutes" />
      <Button title="Save shift" variant="secondary" loading={save.isPending} onPress={() => { void save.mutateAsync({ kind: "shift", id: shift.id, name, start, end, grace: Number(grace) }).then(() => toast("Shift saved")).catch((error) => toast(friendlyError(error))); }} />
    </>}
  </Card>;
}

function LeaveTypeEditor({ leaveType, writable }: { leaveType: LeaveTypeRow; writable: boolean }) {
  const { org } = useOrg();
  const save = useHrSettingAction(org.id);
  const toast = useToast();
  const [quota, setQuota] = useState(String(leaveType.annual_quota));
  return <Card>
    <Text medium>{leaveType.name} ({leaveType.code}){leaveType.is_paid ? "" : " · Unpaid"}</Text>
    <Text size="caption" tone="muted">Days per year · 0 means no limit</Text>
    <Input accessibilityLabel={`${leaveType.name} days per year`} value={quota} onChangeText={setQuota} keyboardType="decimal-pad" editable={writable} />
    <Toggle label="Active" value={leaveType.is_active} disabled={!writable} onChange={(active) => { void save.mutateAsync({ kind: "leaveType", id: leaveType.id, active }).catch((error) => toast(friendlyError(error))); }} />
    {writable && <Button title="Save allowance" variant="secondary" loading={save.isPending} onPress={() => {
      const value = Number(quota);
      if (!Number.isFinite(value) || value < 0 || value > 365) { toast("Enter 0 to 365 days."); return; }
      void save.mutateAsync({ kind: "leaveType", id: leaveType.id, quota: value }).then(() => toast("Allowance saved")).catch((error) => toast(friendlyError(error)));
    }} />}
  </Card>;
}

export function HrSettingsScreen() {
  const { org, can, canWrite } = useOrg();
  const allowed = can("hr.employees.manage");
  const writable = canWrite("hr.employees.manage");
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const settings = useHrSettings(org.id, year);
  const save = useHrSettingAction(org.id);
  const [newShift, setNewShift] = useState({ name: "", start: "09:30", end: "18:30", grace: "10" });
  const [newLeave, setNewLeave] = useState({ name: "", code: "", quota: "12" });
  const [department, setDepartment] = useState("");
  const [holiday, setHoliday] = useState({ date: "", name: "" });
  const [office, setOffice] = useState({ name: "", lat: "", lng: "", radius: "150" });
  const [locating, setLocating] = useState(false);
  const run = async (action: Parameters<typeof save.mutateAsync>[0], message: string, after?: () => void) => {
    try { await save.mutateAsync(action); toast(message); after?.(); } catch (error) { toast(friendlyError(error)); }
  };
  const confirmDelete = (title: string, action: Parameters<typeof save.mutateAsync>[0]) => Alert.alert(title, "This cannot be undone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: () => { void run(action, "Deleted"); } },
  ]);
  return <Screen title="HR settings" back>
    {!allowed ? <Text tone="muted">You do not have permission to manage HR settings.</Text> : <>
      <Text tone="body">Shifts, leave types, holidays, departments and check-in location.</Text>
      {settings.isPending ? <Skeleton /> : settings.isError ? <ErrorState error={settings.error} onRetry={() => void settings.refetch()} /> : <>
        <Card><Text size="title" medium>Shifts</Text><Text size="caption" tone="muted">Check-ins after the start time plus grace are marked late.</Text>
          {settings.data?.shifts.map((shift) => <ShiftEditor key={shift.id} shift={shift} writable={writable} />)}
          {writable && <Card>
            <Text medium>New shift</Text>
            <Input accessibilityLabel="New shift name" placeholder="Shift name" value={newShift.name} onChangeText={(name) => setNewShift({ ...newShift, name })} />
            <DateTimeField label="Start Time" value={newShift.start} onChange={(start) => setNewShift({ ...newShift, start })} timeOnly />
            <DateTimeField label="End Time" value={newShift.end} onChange={(end) => setNewShift({ ...newShift, end })} timeOnly />
            <Input accessibilityLabel="New shift grace" placeholder="Grace minutes" keyboardType="number-pad" value={newShift.grace} onChangeText={(grace) => setNewShift({ ...newShift, grace })} />
            <Button title="Add shift" disabled={!newShift.name.trim()} loading={save.isPending} onPress={() => { void run({ kind: "shift", name: newShift.name, start: newShift.start, end: newShift.end, grace: Number(newShift.grace) }, "Shift added", () => setNewShift({ name: "", start: "09:30", end: "18:30", grace: "10" })); }} />
          </Card>}
        </Card>
        <Card><Text size="title" medium>Leave types</Text>
          {settings.data?.leaveTypes.map((leaveType) => <LeaveTypeEditor key={leaveType.id} leaveType={leaveType} writable={writable} />)}
          {writable && <Card>
            <Text medium>New leave type</Text>
            <Input accessibilityLabel="Leave type name" placeholder="Name" value={newLeave.name} onChangeText={(name) => setNewLeave({ ...newLeave, name })} />
            <Input accessibilityLabel="Leave type code" placeholder="Code, e.g. EL" value={newLeave.code} onChangeText={(code) => setNewLeave({ ...newLeave, code: code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) })} />
            <Input accessibilityLabel="Leave days per year" placeholder="Days per year" keyboardType="decimal-pad" value={newLeave.quota} onChangeText={(quota) => setNewLeave({ ...newLeave, quota })} />
            <Button title="Add leave type" disabled={!newLeave.name.trim() || !newLeave.code} loading={save.isPending} onPress={() => { void run({ kind: "leaveType", name: newLeave.name, code: newLeave.code, quota: Number(newLeave.quota) }, "Leave type added", () => setNewLeave({ name: "", code: "", quota: "12" })); }} />
          </Card>}
        </Card>
        <Card><Text size="title" medium>Holidays</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={{ flex: 1 }}><Button title="Previous year" variant="secondary" onPress={() => setYear(year - 1)} /></View>
            <Text medium>{year}</Text>
            <View style={{ flex: 1 }}><Button title="Next year" variant="secondary" onPress={() => setYear(year + 1)} /></View>
          </View>
          {settings.data?.holidays.length ? settings.data.holidays.map((item) => <Card key={item.id}><Text>{item.date} · {item.name}</Text>{writable && <Button title="Delete holiday" variant="danger" onPress={() => confirmDelete(`Delete ${item.name}?`, { kind: "deleteHoliday", id: item.id })} />}</Card>) : <Text tone="muted">No holidays for this year.</Text>}
          {writable && <>
            <DateTimeField label="Holiday Date" value={holiday.date} onChange={(date) => setHoliday({ ...holiday, date })} />
            <Input accessibilityLabel="Holiday name" placeholder="Holiday name" value={holiday.name} onChangeText={(name) => setHoliday({ ...holiday, name })} />
            <Button title="Add holiday" disabled={!holiday.date || !holiday.name.trim()} loading={save.isPending} onPress={() => { void run({ kind: "holiday", ...holiday }, "Holiday added", () => setHoliday({ date: "", name: "" })); }} />
          </>}
        </Card>
        <Card><Text size="title" medium>Departments</Text>
          {settings.data?.departments.length ? settings.data.departments.map((item) => <Card key={item.id}><Text>{item.name}</Text>{writable && <Button title="Delete department" variant="danger" onPress={() => confirmDelete(`Delete ${item.name}?`, { kind: "deleteDepartment", id: item.id })} />}</Card>) : <Text tone="muted">No departments yet.</Text>}
          {writable && <><Input accessibilityLabel="New department" placeholder="New department" value={department} onChangeText={setDepartment} maxLength={60} /><Button title="Add department" disabled={!department.trim()} loading={save.isPending} onPress={() => { void run({ kind: "department", name: department }, "Department added", () => setDepartment("")); }} /></>}
        </Card>
        <Card><Text size="title" medium>Check-in location</Text><Text size="caption" tone="muted">Choose what happens when staff check in away from an office.</Text>
          <Choice label="Away from office" value={settings.data?.policy?.geofence ?? "off"} disabled={!writable} options={[{ value: "off", label: "Allow and save location" }, { value: "warn", label: "Warn" }, { value: "block", label: "Block" }]} onChange={(mode) => { void run({ kind: "geofence", mode: mode as "off" | "warn" | "block" }, "Check-in policy saved"); }} />
          {settings.data?.locations.length ? settings.data.locations.map((item) => <Card key={item.id}><Text medium>{item.name}</Text><Text size="caption" tone="muted">{item.lat.toFixed(5)}, {item.lng.toFixed(5)} · {item.radius_m} m radius</Text>{writable && <Button title="Remove office" variant="danger" onPress={() => confirmDelete(`Remove ${item.name}?`, { kind: "deleteLocation", id: item.id })} />}</Card>) : <Text tone="muted">No offices added yet.</Text>}
          {writable && <>
            <Input accessibilityLabel="Office name" placeholder="Office name" value={office.name} onChangeText={(name) => setOffice({ ...office, name })} />
            <Input accessibilityLabel="Office latitude" placeholder="Latitude" keyboardType="decimal-pad" value={office.lat} onChangeText={(lat) => setOffice({ ...office, lat })} />
            <Input accessibilityLabel="Office longitude" placeholder="Longitude" keyboardType="decimal-pad" value={office.lng} onChangeText={(lng) => setOffice({ ...office, lng })} />
            <Input accessibilityLabel="Office radius" placeholder="Radius in metres" keyboardType="number-pad" value={office.radius} onChangeText={(radius) => setOffice({ ...office, radius })} />
            <Button title="Use current location" variant="secondary" loading={locating} onPress={() => { void (async () => { setLocating(true); try { const permission = await Location.requestForegroundPermissionsAsync(); if (permission.status !== "granted") throw new Error("location_permission_denied"); const point = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }); setOffice((current) => ({ ...current, lat: point.coords.latitude.toFixed(6), lng: point.coords.longitude.toFixed(6) })); } catch (error) { toast(friendlyError(error)); } finally { setLocating(false); } })(); }} />
            <Button title="Add office" disabled={!office.name.trim() || !office.lat || !office.lng} loading={save.isPending} onPress={() => { void run({ kind: "location", name: office.name, lat: Number(office.lat), lng: Number(office.lng), radius: Number(office.radius) }, "Office added", () => setOffice({ name: "", lat: "", lng: "", radius: "150" })); }} />
          </>}
        </Card>
      </>}
    </>}
  </Screen>;
}
