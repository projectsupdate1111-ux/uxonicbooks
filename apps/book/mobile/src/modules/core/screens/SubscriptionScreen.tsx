import { useRef, useState } from "react";
import { Linking, Platform, View, Pressable, ScrollView, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Check, X, MoreVertical } from "lucide-react-native";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { daysRemaining } from "@/lib/access";
import { formatMoney, formatLabel } from "@/lib/format";
import { friendlyError } from "@/lib/errors";
import { useTheme } from "@/theme/ThemeProvider";
import {
  Button,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Sheet,
  Text,
  useToast,
} from "@/components/ui";
import { QueryState } from "@/components/ui/QueryState";
import {
  usePlans,
  useCheckoutStatus,
  usePayForPlan,
  usePendingPayment,
  useRetryPayment,
  useBillingHistory,
} from "../commerce/api";
import type { PlanRow } from "@/lib/database.types";
export function SubscriptionScreen({ embedded = false }: { embedded?: boolean }) {
  const { org, access, can } = useOrg();
  const { session } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 40, 520);
  const [page, setPage] = useState(0);
  const swipeStart = useRef(0);
  const toast = useToast();
  const plans = usePlans();
  const allowed = can("org.billing.manage") && access.org_status === "active";
  const status = useCheckoutStatus(allowed);
  const pay = usePayForPlan(org.id);
  const pending = usePendingPayment(session!.user.id, org.id);
  const retry = useRetryPayment(org.id);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [chosen, setChosen] = useState<PlanRow | null>(null);
  const [historyPage, setHistoryPage] = useState(0);
  const history = useBillingHistory(org.id, allowed && !embedded, historyPage);
  const days = daysRemaining(
    access.subscription.status === "trialing"
      ? access.subscription.trial_ends_at
      : access.subscription.current_period_end,
  );
  const busy = pay.isPending || retry.isPending;
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.surface }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 16, paddingHorizontal: 20, gap: 18, paddingBottom: 36 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace("/(app)/(tabs)/home")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}><ArrowLeft color={colors.text} size={22} /></Pressable>
        <Text medium style={{ fontSize: 15 }}>Subscription Plans</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Plan support" onPress={() => router.push("/(app)/support")} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}><MoreVertical color={colors.text} size={20} /></Pressable>
      </View>
      <View style={{ gap: 5 }}><Text medium style={{ fontSize: 27, lineHeight: 36, letterSpacing: -1 }}>Upgrade with <Text medium style={{ color: colors.violet, fontSize: 27 }}>UXONIC+</Text></Text><Text tone="body" style={{ fontSize: 13, lineHeight: 20 }}>More tools to run and grow your business.</Text></View>
      <View style={{ flexDirection: "row", padding: 4, backgroundColor: colors.bg, borderRadius: 22, alignSelf: "center", minWidth: 235 }}>
        {(["monthly", "yearly"] as const).map((value) => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: cycle === value }} disabled={busy} onPress={() => setCycle(value)} style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 19, borderRadius: 18, alignItems: "center", backgroundColor: cycle === value ? colors.accent : "transparent" }}><Text medium style={{ fontSize: 12, color: cycle === value ? colors.onAccent : colors.body }}>{value === "yearly" ? "Annual" : "Monthly"}</Text></Pressable>)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 5 }}>{(plans.data ?? []).map((plan, index) => <Pressable key={plan.code} accessibilityRole="button" accessibilityLabel={"Show " + plan.name} onPress={() => setPage(index)} style={{ height: 8, width: page === index ? 22 : 8, borderRadius: 4, backgroundColor: page === index ? colors.accent : colors.border }} />)}</View>
      {!embedded && (
        <Card>
          <Text size="heading" medium>
            {access.subscription.plan_name}
          </Text>
          <Badge label={formatLabel(access.subscription.status)} />
          {days !== null && <Text>{days} days remaining</Text>}
        </Card>
      )}
      {!allowed && (
        <Text tone="body">
          Your workspace administrator can change or renew this plan.
        </Text>
      )}
      {pending.data && allowed && (
        <Card>
          <Text medium>Finish payment verification</Text>
          <Text>
            The payment provider returned a payment confirmation. Verify it
            before making another payment.
          </Text>
          <Button
            title="Retry verification"
            loading={retry.isPending}
            onPress={() => {
              void retry
                .mutateAsync()
                .then(() => toast("Payment verified."))
                .catch((error) => toast(friendlyError(error)));
            }}
          />
        </Card>
      )}
      {status.isError && allowed && (
        <ErrorState
          error={status.error}
          onRetry={() => {
            void status.refetch();
          }}
        />
      )}
      {status.data?.enabled === false && allowed && (
        <Card>
          <Text size="title" medium>
            Pay by UPI or bank transfer
          </Text>
          <Text tone="body">
            Contact UXONIC for verified payment instructions and activation for{" "}
            {org.name}.
          </Text>
          <Button
            title="Contact on WhatsApp"
            onPress={() => {
              void Linking.openURL(
                "https://wa.me/919843021717?text=" +
                  encodeURIComponent(
                    "Hi UXONIC, I want to pay for UXONIC Books — workspace: " +
                      org.name,
                  ),
              ).catch(() =>
                toast("Unable to open WhatsApp. Email info@uxonicdigital.com."),
              );
            }}
          />
          <Button
            title="Email info@uxonicdigital.com"
            variant="secondary"
            onPress={() => {
              void Linking.openURL(
                "mailto:info@uxonicdigital.com?subject=" +
                  encodeURIComponent("UXONIC Books payment — " + org.name),
              ).catch(() =>
                toast("Email info@uxonicdigital.com for payment instructions."),
              );
            }}
          />
        </Card>
      )}
      <QueryState query={plans}>
        {(rows) => <>
          {!rows.length && <EmptyState title="No active plans" description="Please contact support." />}
          <View style={{ alignItems: "center" }} onTouchStart={(event) => { swipeStart.current = event.nativeEvent.pageX; }} onTouchEnd={(event) => { const distance = event.nativeEvent.pageX - swipeStart.current; if (Math.abs(distance) > 45) setPage((value) => Math.max(0, Math.min(rows.length - 1, value + (distance < 0 ? 1 : -1)))); }}>
            {rows.filter((_, index) => index === Math.min(page, rows.length - 1)).map((plan) => {
              const current = plan.code === access.subscription.plan_code;
              const features = [
                ...["crm", "billing", "erp", "hr"].map((module) => ({ label: module === "erp" ? "Inventory management" : module.toUpperCase() + " tools", included: plan.modules.includes(module) })),
                { label: plan.max_users + " team members", included: true },
                { label: plan.max_contacts + " contacts", included: true },
                ...Object.entries(plan.features).map(([key, enabled]) => ({ label: formatLabel(key), included: Boolean(enabled) })),
              ];
              return <View key={plan.code} style={{ width: cardWidth, padding: 5, paddingTop: 8, borderRadius: 28, backgroundColor: colors.surface2, borderWidth: 2, borderColor: current ? colors.violet : colors.border }}>

                <View style={{ borderRadius: 23, padding: 18, gap: 17, backgroundColor: colors.surface2 }}>
                  <View style={{ minHeight: 38, justifyContent: "center" }}><Text medium numberOfLines={2} style={{ fontSize: 21, lineHeight: 27 }}>{plan.name}</Text></View>
                  <View style={{ minHeight: 85, justifyContent: "center", gap: 3 }}><Text medium adjustsFontSizeToFit numberOfLines={1} style={{ fontSize: 40, lineHeight: 50, letterSpacing: -1.5 }}>{formatMoney(cycle === "monthly" ? plan.price_monthly_paise : plan.price_yearly_paise)}</Text><Text tone="muted" style={{ fontSize: 12 }}>{cycle === "monthly" ? "Billed monthly" : "Total billed annually"}</Text></View>

                  <View style={{ minHeight: 36 }}><Text tone="body" numberOfLines={2} style={{ fontSize: 12, lineHeight: 18 }}>{plan.tagline || "Choose the right tools for your business."}</Text></View>
                  <Text medium style={{ fontSize: 13, textAlign: "center", color: colors.body }}>────────  Features  ────────</Text>
                  <View style={{ gap: 14 }}>{features.map((feature, index) => <View key={index} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}><View style={{ flexShrink: 0, marginTop: 1, width: 19, height: 19, borderRadius: 10, backgroundColor: feature.included ? colors.accent : "transparent", borderWidth: feature.included ? 0 : 1, borderColor: colors.muted, alignItems: "center", justifyContent: "center" }}>{feature.included ? <Check color={colors.onAccent} size={13} /> : <X color={colors.muted} size={12} />}</View><Text style={{ flex: 1, fontSize: 12, lineHeight: 20, color: feature.included ? colors.text : colors.muted }}>{feature.label}</Text></View>)}</View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={"Upgrade to " + plan.name} onPress={() => setChosen(plan)} style={({ pressed }) => ({ minHeight: 48, marginTop: 10, borderRadius: 22, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 })}><Text medium style={{ color: colors.onInk }}>Upgrade to {plan.name}</Text></Pressable>
              </View>;
            })}
          </View>
        </>}
      </QueryState>
      {!embedded && (
        <Button
          title="Maybe later"
          variant="secondary"
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(app)/(tabs)/home")
          }
        />
      )}
      {allowed && !embedded && (
        <>
          <Text size="title" medium>
            Billing history
          </Text>
          <QueryState query={history}>
            {(data) => (
              <>
                {!data.rows.length && (
                  <EmptyState
                    title="No payments yet"
                    description="Verified subscription payments appear here."
                  />
                )}
                {data.rows.map((payment) => (
                  <Card key={payment.id}>
                    <Text medium>{formatMoney(payment.amount_paise)}</Text>
                    <Text>
                      {payment.plan_code || "Subscription"} · {formatLabel(payment.status)}
                    </Text>
                    <Text tone="body" size="small">
                      {payment.paid_at?.slice(0, 10) ||
                        payment.created_at.slice(0, 10)}{" "}
                      · {payment.method}
                    </Text>
                    {payment.reference && (
                      <Text size="small">{payment.reference}</Text>
                    )}
                  </Card>
                ))}
                {(historyPage > 0 || data.total > 20) && (
                  <>
                    <Button
                      title="Previous payments"
                      variant="secondary"
                      disabled={historyPage === 0}
                      onPress={() => setHistoryPage((value) => value - 1)}
                    />
                    <Button
                      title="More payments"
                      variant="secondary"
                      disabled={(historyPage + 1) * 20 >= data.total}
                      onPress={() => setHistoryPage((value) => value + 1)}
                    />
                  </>
                )}
              </>
            )}
          </QueryState>
        </>
      )}
      <Sheet
        visible={!!chosen}
        title={chosen?.name || "Plan detail"}
        onClose={() => {
          if (!busy) setChosen(null);
        }}
      >
        {chosen && (
          <View style={{ gap: 16 }}>
            <Text>{chosen.tagline}</Text>
            <Text>
              {chosen.modules.map((module) => module.toUpperCase()).join(" · ")}
            </Text>
            <Text>
              {chosen.max_users} members · {chosen.max_contacts} contacts
            </Text>
            {Object.entries(chosen.features)
              .filter(([, enabled]) => enabled)
              .map(([feature]) => (
                <Text key={feature} size="small">
                  ✓ {feature.replaceAll("_", " ")}
                </Text>
              ))}
            <Text>Billing cycle: {cycle}</Text>
            <Text size="heading" medium>
              Total{" "}
              {formatMoney(
                cycle === "monthly"
                  ? chosen.price_monthly_paise
                  : chosen.price_yearly_paise,
              )}
            </Text>
            {Platform.OS === "web" && (
              <Text tone="body">
                Open the Android or iOS app to pay through native checkout.
              </Text>
            )}
            {status.data?.enabled === false && (
              <>
                <Text tone="body">
                  Online payment is unavailable. Contact UXONIC for plan activation.
                </Text>
                <Button
                  title="Contact support"
                  variant="secondary"
                  onPress={() => {
                    setChosen(null);
                    router.push("/(app)/support");
                  }}
                />
              </>
            )}
            {pay.error && <Text tone="danger" accessibilityRole="alert">{__DEV__ ? `Checkout: ${pay.error.message}` : friendlyError(pay.error)}</Text>}
            {!allowed && <Text tone="muted">Only a workspace billing administrator can start checkout.</Text>}
            <Button
              title="Proceed to pay"
              loading={pay.isPending}
              disabled={
                !allowed ||
                !status.data?.enabled ||
                pending.isPending ||
                !!pending.data ||
                Platform.OS === "web"
              }
              onPress={() => {
                void pay
                  .mutateAsync({ plan: chosen.code, cycle })
                  .then(() => {
                    setChosen(null);
                    toast("Payment verified. Your plan is updated.");
                  })
                  .catch((error) => toast(friendlyError(error)));
              }}
            />
          </View>
        )}
      </Sheet>
    </ScrollView>
    </SafeAreaView>
  );
}
