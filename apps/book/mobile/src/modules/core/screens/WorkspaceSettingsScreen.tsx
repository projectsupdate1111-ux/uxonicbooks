import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen } from "../components/Screen";
import { Button, Card, Field, Input, Text, useToast } from "@/components/ui";
import { QueryState } from "@/components/ui/QueryState";
import { TextField, Toggle } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { db, read, result } from "@/lib/data";
import { queryClient } from "@/lib/query";
import { friendlyError } from "@/lib/errors";
import { formatLabel } from "@/lib/format";
import { businessTypes } from "../contracts";
import { INDIAN_STATES } from "@/domain/india";
import { useBillingReferences } from "@/modules/billing/api";
import { ArrowLeft, Building2, ChevronRight, CreditCard, LockKeyhole, MoreVertical, Package, SlidersHorizontal } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";

const features = [
  ["instant_bill", "Instant Bill"], ["variants", "Sizes & Colours"], ["auto_barcode", "Create Barcodes"],
  ["labels", "Barcode & Price Labels"], ["mrp", "MRP"], ["batch_expiry", "Batch & Expiry"],
  ["loose_weight", "Loose Items by Weight"], ["serial_numbers", "Serial / IMEI Numbers"],
  ["unit_conversion", "Box to Piece Units"], ["track_stock", "Track Stock by Default"],
] as const;

function OrganisationSettings() {
  const { org, canWrite } = useOrg();
  const toast = useToast();
  const query = useBillingReferences(org.id);
  const [draft, setForm] = useState<{ name: string; email: string; phone: string; state: string; gstin: string; timezone: string; line1: string; line2: string; city: string; pincode: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const x = query.data?.organization;
  const form = draft ?? { name: x?.name ?? "", email: x?.email ?? "", phone: x?.phone ?? "", state: x?.state_code ?? "", gstin: x?.gstin ?? "", timezone: x?.timezone ?? "", line1: x?.address.line1 ?? "", line2: x?.address.line2 ?? "", city: x?.address.city ?? "", pincode: x?.address.pincode ?? "" };
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });
  const editable = canWrite("org.settings.manage");
  return <QueryState query={query}>{() => <Card><Text medium size="title">Organisation Profile</Text><Text tone="muted">Only admins can change these details.</Text>
    <TextField label="Business Name" value={form.name} onChange={set("name")} disabled={!editable} />
    <TextField label="Business Email" value={form.email} onChange={set("email")} disabled={!editable} />
    <TextField label="Phone" value={form.phone} onChange={set("phone")} disabled={!editable} />
    <Choice label="State" value={form.state} options={INDIAN_STATES.map(([value, label]) => ({ value, label }))} onChange={set("state")} disabled={!editable} />
    <TextField label="GSTIN" value={form.gstin} onChange={set("gstin")} disabled={!editable} />
    <Choice label="Time Zone" value={form.timezone} options={["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York"].map((value) => ({ value, label: value }))} onChange={set("timezone")} disabled={!editable} />
    <TextField label="Address" value={form.line1} onChange={set("line1")} disabled={!editable} />
    <TextField label="Address Line 2" value={form.line2} onChange={set("line2")} disabled={!editable} />
    <TextField label="City" value={form.city} onChange={set("city")} disabled={!editable} />
    <TextField label="PIN Code" value={form.pincode} onChange={set("pincode")} disabled={!editable} />
    <Text tone="muted">Currency: Indian Rupee (INR)</Text>
    <Button title="Save Changes" disabled={!editable || busy || !form.name.trim() || !form.state || !form.timezone} loading={busy} onPress={() => { setBusy(true); void (async () => { try { const rows = read(await db().from("organizations").update({ name: form.name.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null, state_code: form.state.trim() || null, gstin: form.gstin.trim() || null, timezone: form.timezone.trim(), address: { line1: form.line1.trim(), line2: form.line2.trim(), city: form.city.trim(), pincode: form.pincode.trim() } }).eq("id", org.id).select()); if (!rows.length) throw new Error("forbidden"); await queryClient.invalidateQueries({ queryKey: ["workspaces"] }); await query.refetch(); setForm(null); toast("Organisation saved"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } })(); }} />
  </Card>}</QueryState>;
}

function BusinessSettings() {
  const { org, canWrite } = useOrg();
  const toast = useToast();
  const query = useQuery({ queryKey: ["org-business", org.id], queryFn: async () => result(await db().rpc("org_business", { p_org: org.id })) });
  const [busy, setBusy] = useState(false);
  const editable = canWrite("org.settings.manage");
  const run = async (action: Promise<unknown>) => { setBusy(true); try { await action; await query.refetch(); toast("Settings saved"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } };
  return <QueryState query={query}>{(value) => {
    const flags = value?.features && typeof value.features === "object" && !Array.isArray(value.features) ? value.features as Record<string, boolean> : {};
    return <View style={{ gap: 12 }}><Card><Text medium size="title">Type of Business</Text><Choice label="Business Type" value={value?.business_type ?? ""} options={businessTypes.map(([code, label]) => ({ value: code, label }))} disabled={!editable || busy} onChange={(type) => { void run((async () => { read(await db().rpc("set_business_type", { p_org: org.id, p_type: type })); })()); }} /></Card>
      <Card><Text medium size="title">Product Features</Text>{features.map(([key, label]) => <Toggle key={key} label={label} value={flags[key] === true} disabled={!editable || busy} onChange={(on) => { void run((async () => { read(await db().rpc("save_product_features", { p_org: org.id, p_features: { ...flags, [key]: on } })); })()); }} />)}</Card></View>;
  }}</QueryState>;
}

function BillingDefaultsSettings() {
  const { org, canWrite } = useOrg();
  const toast = useToast();
  const query = useBillingReferences(org.id);
  const [draft, setForm] = useState<{ invoicePrefix: string; quotePrefix: string; terms: string; tax: string; quoteDays: string; remindDays: string; upi: string; notes: string; conditions: string } | null>(null);
  const [autoDraft, setAuto] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const x = query.data?.settings;
  const form = draft ?? { invoicePrefix: x?.invoice_prefix ?? "", quotePrefix: x?.quote_prefix ?? "", terms: String(x?.default_terms_days ?? ""), tax: String(x?.default_tax_rate ?? ""), quoteDays: String(x?.quote_valid_days ?? ""), remindDays: String(x?.reminder_every_days ?? ""), upi: x?.upi_id ?? "", notes: x?.invoice_notes ?? "", conditions: x?.invoice_terms ?? "" };
  const auto = autoDraft ?? x?.auto_reminders ?? false;
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });
  const editable = canWrite("billing.settings.manage");
  return <QueryState query={query}>{() => <Card><Text medium size="title">Billing Defaults</Text><Text tone="muted">Used when you create quotations and invoices.</Text>
    <TextField label="Invoice Prefix" value={form.invoicePrefix} onChange={set("invoicePrefix")} disabled={!editable} />
    <TextField label="Quotation Prefix" value={form.quotePrefix} onChange={set("quotePrefix")} disabled={!editable} />
    <TextField label="Payment Terms (Days)" value={form.terms} onChange={set("terms")} numeric disabled={!editable} />
    <TextField label="Default GST Rate (%)" value={form.tax} onChange={set("tax")} numeric disabled={!editable} />
    <TextField label="Quotations Valid For (Days)" value={form.quoteDays} onChange={set("quoteDays")} numeric disabled={!editable} />
    <TextField label="Remind Every (Days)" value={form.remindDays} onChange={set("remindDays")} numeric disabled={!editable} />
    <Toggle label="Email Overdue Customers Automatically" value={auto} onChange={setAuto} disabled={!editable} />
    <TextField label="UPI ID" value={form.upi} onChange={set("upi")} disabled={!editable} />
    <TextField label="Notes on Invoices" value={form.notes} onChange={set("notes")} multiline disabled={!editable} />
    <TextField label="Terms and Conditions" value={form.conditions} onChange={set("conditions")} multiline disabled={!editable} />
    <Button title="Save Billing Defaults" disabled={!editable || busy} loading={busy} onPress={() => { setBusy(true); void (async () => { try { const rows = read(await db().from("org_settings").update({ invoice_prefix: form.invoicePrefix.trim(), quote_prefix: form.quotePrefix.trim(), default_terms_days: Number(form.terms), default_tax_rate: Number(form.tax), quote_valid_days: Number(form.quoteDays), reminder_every_days: Number(form.remindDays), auto_reminders: auto, upi_id: form.upi.trim() || null, invoice_notes: form.notes.trim() || null, invoice_terms: form.conditions.trim() || null }).eq("org_id", org.id).select()); if (!rows.length) throw new Error("forbidden"); await query.refetch(); setForm(null); setAuto(null); toast("Billing defaults saved"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } })(); }} />
  </Card>}</QueryState>;
}

export function MyProfileSettings() {
  const { session } = useAuth();
  const toast = useToast();
  const query = useQuery({ queryKey: ["settings-profile", session?.user.id], enabled: !!session?.user.id, queryFn: async () => read(await db().from("profiles").select("full_name,phone,email").eq("id", session!.user.id).single()) });
  const [nameDraft, setName] = useState<string | null>(null); const [phoneDraft, setPhone] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const name = nameDraft ?? query.data?.full_name ?? "";
  const phone = phoneDraft ?? query.data?.phone ?? "";
  return <QueryState query={query}>{(profile) => <Card><Text medium size="title">My Profile</Text><Text tone="muted">Your name is shown to your team.</Text>
    <TextField label="Full Name" value={name} onChange={setName} /><TextField label="Phone" value={phone} onChange={setPhone} />
    <TextField label="Email" value={profile.email ?? ""} onChange={() => {}} disabled /><Text tone="muted">Contact support to change your sign-in email.</Text>
    <Button title="Save Changes" disabled={busy || !name.trim()} loading={busy} onPress={() => { setBusy(true); void (async () => { try { read(await db().from("profiles").update({ full_name: name.trim(), phone: phone.trim() || null }).eq("id", session!.user.id).select().single()); await query.refetch(); setName(null); setPhone(null); await queryClient.invalidateQueries({ queryKey: ["profile"] }); toast("Profile saved"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } })(); }} />
  </Card>}</QueryState>;
}

function SecuritySettings() {
  const toast = useToast(); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [busy, setBusy] = useState(false);
  return <View style={{ gap: 12 }}><Card><Text medium size="title">Change Password</Text><Text tone="muted">At least 8 characters, with a letter and a number.</Text>
    <Field label="New Password"><Input accessibilityLabel="New Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" /></Field>
    <Field label="Confirm Password"><Input accessibilityLabel="Confirm Password" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" /></Field>
    <Button title="Update Password" disabled={busy || password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || password !== confirm} loading={busy} onPress={() => { setBusy(true); void (async () => { try { const { error } = await db().auth.updateUser({ password }); if (error) throw error; setPassword(""); setConfirm(""); toast("Password updated"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } })(); }} />
  </Card><Card><Text medium size="title">Signed-in Devices</Text><Text tone="muted">Sign out of sessions on other devices.</Text><Button title="Sign Out Other Devices" variant="secondary" disabled={busy} onPress={() => Alert.alert("Sign out other devices?", "Your current session will stay signed in.", [{ text: "Cancel", style: "cancel" }, { text: "Sign Out", onPress: () => { setBusy(true); void (async () => { try { const { error } = await db().auth.signOut({ scope: "others" }); if (error) throw error; toast("Other devices signed out"); } catch (error) { toast(friendlyError(error)); } finally { setBusy(false); } })(); } }])} /></Card></View>;
}

const settingsMenu = [
  { value: "organisation", label: "Organisation", description: "Business name, address and GSTIN", icon: Building2 },
  { value: "business", label: "Business & Features", description: "Business type and product features", icon: SlidersHorizontal },
  { value: "billing", label: "Billing Defaults", description: "Invoice, payment and GST settings", icon: CreditCard },
  { value: "subscription", label: "Subscription", description: "Current plan and billing history", icon: Package },
  { value: "security", label: "Security", description: "Password and signed-in devices", icon: LockKeyhole },
] as const;

export function SettingsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { org } = useOrg();
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 42 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: colors.surface2, minHeight: 164, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 18, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={{ width: 36, height: 36, justifyContent: "center" }}>
              <ArrowLeft color={colors.text} size={24} strokeWidth={2} />
            </Pressable>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Help" onPress={() => router.push("/(app)/support")} style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 6 }}>
                <Text medium style={{ color: colors.violet, fontSize: 13 }}>Help</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push("/(app)/profile")} style={{ padding: 5 }}>
                <MoreVertical color={colors.text} size={22} />
              </Pressable>
            </View>
          </View>
          <View style={{ gap: 2 }}>
            <Text medium style={{ color: colors.text, fontSize: 23, lineHeight: 32 }}>Settings</Text>
            <Text style={{ color: colors.body, fontSize: 14 }} numberOfLines={1}>{org.name}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 16 }}>
          <View style={{ borderColor: colors.border, borderWidth: 1, borderRadius: 22, paddingHorizontal: 14, overflow: "hidden" }}>
        {settingsMenu.map((item, index) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              onPress={() => router.push({ pathname: "/(app)/settings-detail", params: { section: item.value } })}
              style={({ pressed }) => ({
                minHeight: 55,
                flexDirection: "row",
                alignItems: "center",
                gap: 15,
                borderBottomWidth: index === settingsMenu.length - 1 ? 0 : 1,
                borderBottomColor: colors.border,
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Icon color={colors.text} size={21} strokeWidth={1.8} />
              <View style={{ flex: 1 }}><Text style={{ color: colors.body, fontSize: 14 }}>{item.label}</Text></View>
              <ChevronRight color={colors.muted} size={18} />
            </Pressable>
          );
        })}
          </View>
          <Text tone="muted" style={{ fontSize: 12, textAlign: "center" }}>Manage your workspace and account</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function SettingsDetailScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const { access } = useOrg();
  const router = useRouter();
  const { colors } = useTheme();
  const current = settingsMenu.find((item) => item.value === section);
  if (!current) {
    return <Screen title="Settings" back compact><Text>Setting not found.</Text></Screen>;
  }
  const Icon = current.icon;
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to settings" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/settings")} style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.65 : 1 })}>
          <ArrowLeft color={colors.text} size={22} strokeWidth={1.8} />
        </Pressable>
        <Text medium style={{ color: colors.body, fontSize: 13 }}>Account settings</Text>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 48, gap: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16, minHeight: 74 }}>
            <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}><Icon color={colors.text} size={27} strokeWidth={1.7} /></View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text accessibilityRole="header" medium style={{ color: colors.text, fontSize: 26, lineHeight: 32, letterSpacing: -0.8 }}>{current.label}</Text>
              <Text style={{ color: colors.body, fontSize: 13, lineHeight: 19 }}>{current.description}</Text>
            </View>
          </View>
          {section === "organisation" && <OrganisationSettings />}
          {section === "business" && <BusinessSettings />}
          {section === "billing" && <BillingDefaultsSettings />}
          {section === "subscription" && <Card><Text medium size="title">{access.subscription.plan_name}</Text><Text>{formatLabel(access.subscription.status)}</Text><Text tone="muted">See plans and billing history in Orders.</Text><Button title="View Plans & Billing History" onPress={() => router.push("/(app)/(tabs)/orders")} /></Card>}
          {section === "security" && <SecuritySettings />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
