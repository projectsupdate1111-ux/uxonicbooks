import { useState } from "react";
import { Button, Chips, Card, Text, ErrorState, Sheet } from "@/components/ui";
import { TextField } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { PagedList } from "@/components/ui/PagedList";
import { Screen } from "@/modules/core/components/Screen";
import { useOrg } from "@/lib/org";
import { today } from "@/lib/dates";
import { formatRupees, formatLabel } from "@/lib/format";
import { PAYMENT_METHODS } from "@/domain/billing";
import {
  usePayments,
  useExpenses,
  useExpenseCategories,
  useSaveExpense,
  useDecideExpense,
} from "../api";
export function PaymentsScreen() {
  const [tab, setTab] = useState<"payments" | "expenses">("payments");
  return (
    <Screen title="Payments & Expenses" back scroll={false}>
      <Chips
        value={tab}
        items={[
          { value: "payments", label: "Payments" },
          { value: "expenses", label: "Expenses" },
        ]}
        onChange={setTab}
      />
      {tab === "payments" ? <PaymentList /> : <ExpenseList />}
    </Screen>
  );
}
function PaymentList() {
  const { org } = useOrg();
  const [page, setPage] = useState(0);
  const query = usePayments(org.id, page);
  return (
    <PagedList
      query={query}
      page={page}
      setPage={setPage}
      keyFor={(x) => x.id}
      render={(x) => (
        <Card>
          <Text medium>{formatRupees(x.amount)}</Text>
          <Text>
            {x.paid_on} · {x.method}
          </Text>
          <Text>{x.reference || "No reference"}</Text>
        </Card>
      )}
    />
  );
}
function ExpenseList() {
  const { org, canWrite } = useOrg();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("");
  const query = useExpenses(org.id, page, status);
  const categories = useExpenseCategories(org.id);
  const save = useSaveExpense(org.id);
  const decide = useDecideExpense(org.id);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(today());
  const [category, setCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [tax, setTax] = useState("0");
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("upi");
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState<{
    id: string;
    status: "approved" | "rejected";
  } | null>(null);
  return (
    <>
      <PagedList
        query={query}
        page={page}
        setPage={setPage}
        keyFor={(x) => x.id}
        header={
          <>
            <Button
              title="Submit expense"
              disabled={!canWrite("billing.expenses.submit")}
              onPress={() => setOpen(true)}
            />
            <Choice
              label="Status"
              value={status}
              options={["submitted", "approved", "rejected"].map((value) => ({
                value,
                label: formatLabel(value),
              }))}
              optional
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
              {x.vendor ||
                categories.data?.find((c) => c.id === x.category_id)?.name ||
                "Expense"}{" "}
              · {formatRupees(x.total)}
            </Text>
            <Text>
              {x.expense_date} · {formatLabel(x.status)}
            </Text>
            {x.notes && <Text>{x.notes}</Text>}
            {x.status === "submitted" &&
              canWrite("billing.expenses.approve") && (
                <>
                  <Button
                    title="Approve"
                    onPress={() =>
                      setDecision({ id: x.id, status: "approved" })
                    }
                  />
                  <Button
                    title="Reject"
                    variant="secondary"
                    onPress={() =>
                      setDecision({ id: x.id, status: "rejected" })
                    }
                  />
                </>
              )}
          </Card>
        )}
      />
      <Sheet visible={open} title="New expense" onClose={() => setOpen(false)}>
        <TextField label="Date (YYYY-MM-DD)" value={date} onChange={setDate} />
        <Choice
          label="Category"
          value={category}
          options={(categories.data || []).map((x) => ({
            value: x.id,
            label: x.name,
          }))}
          onChange={setCategory}
        />
        <TextField label="Vendor" value={vendor} onChange={setVendor} />
        <TextField
          label="Amount before tax (INR)"
          value={amount}
          onChange={setAmount}
          numeric
        />
        <TextField label="Tax (INR)" value={tax} onChange={setTax} numeric />
        <Choice
          label="Payment method"
          value={method}
          options={PAYMENT_METHODS.map((value) => ({ value, label: value }))}
          onChange={(v) => setMethod(v as typeof method)}
        />
        {save.isError && <ErrorState error={save.error} />}
        <Button
          title="Submit"
          loading={save.isPending}
          onPress={() =>
            save.mutate(
              {
                expenseDate: date,
                categoryId: category,
                vendor,
                amount,
                taxAmount: tax,
                paymentMethod: method,
              },
              {
                onSuccess: () => {
                  setOpen(false);
                  setAmount("");
                  setVendor("");
                },
              },
            )
          }
        />
      </Sheet>
      <Sheet
        visible={!!decision}
        title="Review expense"
        onClose={() => setDecision(null)}
      >
        <Text>
          {decision?.status === "approved"
            ? "Approve this expense?"
            : "Reject this expense?"}
        </Text>
        <TextField label="Reason" value={note} onChange={setNote} />
        {decide.isError && <ErrorState error={decide.error} />}
        <Button
          title="Confirm"
          loading={decide.isPending}
          onPress={() => {
            if (decision)
              decide.mutate(
                { ...decision, reason: note },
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
    </>
  );
}
