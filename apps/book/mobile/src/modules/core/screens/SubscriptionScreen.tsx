import { useState } from "react";
import { Linking, Platform, View } from "react-native";
import { useRouter } from "expo-router";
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
  Chips,
  EmptyState,
  ErrorState,
  Sheet,
  Text,
  useToast,
} from "@/components/ui";
import { QueryState } from "@/components/ui/QueryState";
import { Screen } from "../components/Screen";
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
    <Screen title={embedded ? "Plans" : "Subscription"} back={!embedded}>
      {embedded && (
        <Card style={{ backgroundColor: colors.ink, borderColor: colors.ink, padding: 19, gap: 9 }}>
          <Text size="title" medium style={{ color: colors.accent }}>UXONIC Books Plans</Text>
          <Text style={{ color: colors.onInk }}>Find the right plan for your business.</Text>
          <View style={{ alignSelf: "flex-start", borderRadius: 15, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.accent }}>
            <Text size="caption" medium style={{ color: colors.onAccent }}>Current: {access.subscription.plan_name}</Text>
          </View>
        </Card>
      )}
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
      {pending.data && allowed && !embedded && (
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
      {status.isError && allowed && !embedded && (
        <ErrorState
          error={status.error}
          onRetry={() => {
            void status.refetch();
          }}
        />
      )}
      {status.data?.enabled === false && allowed && !embedded && (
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
      <Text size="title" medium>
        All subscription plans
      </Text>
      <Chips
        items={[
          { label: "Monthly", value: "monthly" },
          { label: "Yearly", value: "yearly" },
        ]}
        value={cycle}
        onChange={(value) => {
          if (!busy) setCycle(value);
        }}
      />
      <QueryState query={plans}>
        {(rows) => (
          <>
            {!rows.length && (
              <EmptyState
                title="No active plans"
                description="Please contact support."
              />
            )}
            {rows.map((plan) => (
              <Card
                key={plan.code}
                style={{
                  borderColor:
                    plan.code === access.subscription.plan_code
                      ? colors.accent
                      : colors.border,
                }}
              >
                <Text size="title" medium>
                  {plan.name}
                </Text>
                {plan.code === access.subscription.plan_code && (
                  <Badge label="Your plan" />
                )}
                {plan.tagline && <Text tone="body">{plan.tagline}</Text>}
                <Text size="heading" medium>
                  {formatMoney(
                    cycle === "monthly"
                      ? plan.price_monthly_paise
                      : plan.price_yearly_paise,
                  )}
                </Text>
                <Text size="small">
                  {cycle === "monthly" ? "Per month" : "Per year"} ·{" "}
                  {plan.max_users} members
                </Text>
                <Text tone="body">
                  {plan.modules
                    .map((module) => module.toUpperCase())
                    .join(" · ")}
                </Text>
                <Button
                  title="View plan"
                  variant="secondary"
                  onPress={() => setChosen(plan)}
                />
              </Card>
            ))}
          </>
        )}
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
    </Screen>
  );
}
