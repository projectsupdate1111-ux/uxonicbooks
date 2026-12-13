import { useState } from "react";
import { useRouter } from "expo-router";
import {
  Button,
  Card,
  Text,
  Input,
  Sheet,
  ErrorState,
  ListItem,
} from "@/components/ui";
import { Choice } from "@/components/ui/Choice";
import { TextField } from "@/components/ui/FormFields";
import { QueryState } from "@/components/ui/QueryState";
import { PagedList } from "@/components/ui/PagedList";
import { Screen } from "@/modules/core/components/Screen";
import { useOrg } from "@/lib/org";
import { useAuth } from "@/lib/auth";
import { formatRupees, formatLabel } from "@/lib/format";
import { today } from "@/lib/dates";
import {
  INVOICE_STATUSES,
  QUOTE_STATUSES,
  PAYMENT_METHODS,
} from "@/domain/billing";
import {
  useDocuments,
  useDocument,
  useDocumentAction,
  useRecordPayment,
  useBillingReferences,
  type DocKind,
} from "../api";
import { DocumentTotals } from "../components/DocumentTotals";
import { shareBillingPdf } from "../pdf";
export function DocumentListScreen({ kind }: { kind: DocKind }) {
  const { org, canWrite } = useOrg();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const query = useDocuments(org.id, kind, page, search, status);
  return (
    <Screen
      title={kind === "invoice" ? "Invoices" : "Quotations"}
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
              title="Create draft"
              disabled={!canWrite("billing.documents.create")}
              onPress={() =>
                router.push({
                  pathname: "/(app)/billing/new",
                  params: { kind },
                })
              }
            />
            <Input
              accessibilityLabel="Search documents"
              placeholder="Number or customer"
              value={search}
              onChangeText={(v) => {
                setSearch(v);
                setPage(0);
              }}
            />
            <Choice
              label="Status"
              value={status}
              optional
              options={(kind === "invoice"
                ? INVOICE_STATUSES
                : QUOTE_STATUSES
              ).map((value) => ({ value, label: value.replaceAll("_", " ") }))}
              onChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            />
          </>
        }
        render={(x) => (
          <ListItem
            title={x.number || "Draft"}
            description={
              x.bill_to.name + " · " + formatRupees(x.total) + " · " + formatLabel(x.status)
            }
            onPress={() =>
              router.push({
                pathname:
                  kind === "invoice"
                    ? "/(app)/billing/invoice/[id]"
                    : "/(app)/billing/quote/[id]",
                params: { id: x.id },
              })
            }
          />
        )}
      />
    </Screen>
  );
}
export function DocumentDetailScreen({
  kind,
  id,
}: {
  kind: DocKind;
  id: string;
}) {
  const { org, canWrite } = useOrg();
  const { session } = useAuth();
  const router = useRouter();
  const query = useDocument(org.id, kind, id);
  const refs = useBillingReferences(org.id);
  const action = useDocumentAction(org.id, kind);
  const payment = useRecordPayment(org.id);
  const [confirm, setConfirm] = useState<
    "issue" | "void" | "accept" | "reject" | "convert" | null
  >(null);
  const [reason, setReason] = useState("");
  const [pay, setPay] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("upi");
  const [reference, setReference] = useState("");
  const [pdfError, setPdfError] = useState<unknown>(null);
  const [sharing, setSharing] = useState(false);
  return (
    <Screen title={kind === "invoice" ? "Invoice" : "Quotation"} back>
      <QueryState query={query}>
        {({ doc, items }) => {
          const editable = canWrite(
            doc.owner_id === session?.user.id
              ? "billing.documents.create"
              : "billing.documents.manage",
          );
          return (
            <>
              <Card>
                <Text size="title" medium>
                  {doc.number || "Draft"}
                </Text>
                <Text>{doc.status.replaceAll("_", " ")}</Text>
                <Text>{doc.bill_to.name}</Text>
                <Text>
                  {[doc.bill_to.line1, doc.bill_to.city, doc.bill_to.pincode]
                    .filter(Boolean)
                    .join(", ")}
                </Text>
                <Text>GSTIN: {doc.bill_to.gstin || "—"}</Text>
                <Text>
                  Issued {doc.issue_date} ·{" "}
                  {kind === "invoice" ? "Due" : "Valid until"} {doc.end_date}
                </Text>
              </Card>
              {items.map((x) => (
                <ListItem
                  key={x.id}
                  title={x.description}
                  description={
                    x.quantity +
                    " " +
                    (x.unit || "") +
                    " × " +
                    formatRupees(x.rate) +
                    " · GST " +
                    x.tax_rate +
                    "% · " +
                    formatRupees(x.amount)
                  }
                />
              ))}
              <DocumentTotals
                totals={doc}
                balance={"balance" in doc ? doc.balance : undefined}
              />
              {doc.notes && <Text>{doc.notes}</Text>}
              {doc.terms && <Text>{doc.terms}</Text>}
              <Button
                title="Share PDF"
                loading={sharing}
                disabled={!refs.data}
                onPress={() => {
                  setSharing(true);
                  setPdfError(null);
                  void shareBillingPdf(doc, items, refs.data!.organization)
                    .catch(setPdfError)
                    .finally(() => setSharing(false));
                }}
              />
              {pdfError != null && <ErrorState error={pdfError} />}
              {doc.status === "draft" && editable && (
                <>
                  <Button
                    title="Edit draft"
                    variant="secondary"
                    onPress={() =>
                      router.push({
                        pathname: "/(app)/billing/new",
                        params: { kind, editId: id },
                      })
                    }
                  />
                  <Button
                    title="Issue document"
                    onPress={() => setConfirm("issue")}
                  />
                </>
              )}
              {kind === "quotation" && doc.status === "sent" && editable && (
                <>
                  <Button
                    title="Mark accepted"
                    onPress={() => setConfirm("accept")}
                  />
                  <Button
                    title="Mark rejected"
                    variant="secondary"
                    onPress={() => setConfirm("reject")}
                  />
                </>
              )}
              {"converted_invoice_id" in doc && doc.converted_invoice_id ? (
                <Button
                  title="Open converted invoice"
                  onPress={() =>
                    router.push({
                      pathname: "/(app)/billing/invoice/[id]",
                      params: { id: doc.converted_invoice_id! },
                    })
                  }
                />
              ) : (
                kind === "quotation" &&
                doc.status === "accepted" &&
                editable && (
                  <Button
                    title="Convert to invoice"
                    onPress={() => setConfirm("convert")}
                  />
                )
              )}
              {"balance" in doc &&
                doc.balance > 0 &&
                !["draft", "void"].includes(doc.status) &&
                canWrite("billing.payments.record") && (
                  <Button
                    title="Record payment"
                    onPress={() => {
                      setAmount(String(doc.balance));
                      setPay(true);
                    }}
                  />
                )}
              {kind === "invoice" &&
                !["draft", "void"].includes(doc.status) &&
                canWrite("billing.invoices.void") && (
                  <Button
                    title="Void invoice"
                    variant="danger"
                    onPress={() => setConfirm("void")}
                  />
                )}
            </>
          );
        }}
      </QueryState>
      <Sheet
        visible={!!confirm}
        title="Confirm document action"
        onClose={() => {
          if (!action.isPending) setConfirm(null);
        }}
      >
        <Text>
          {confirm === "issue"
            ? "Issuing assigns a document number and applies any stock changes."
            : confirm === "convert"
              ? "Create an invoice from this accepted quotation?"
              : "Apply this status change?"}
        </Text>
        {confirm === "void" && (
          <TextField label="Reason" value={reason} onChange={setReason} />
        )}{" "}
        {action.isError && <ErrorState error={action.error} />}
        <Button
          title="Confirm"
          loading={action.isPending}
          disabled={confirm === "void" && !reason.trim()}
          onPress={() => {
            if (confirm)
              action.mutate(
                { id, action: confirm, reason },
                {
                  onSuccess: (value) => {
                    setConfirm(null);
                    if (confirm === "convert" && typeof value === "string")
                      router.push({
                        pathname: "/(app)/billing/invoice/[id]",
                        params: { id: value },
                      });
                  },
                },
              );
          }}
        />
      </Sheet>
      <Sheet
        visible={pay}
        title="Record received payment"
        onClose={() => {
          if (!payment.isPending) setPay(false);
        }}
      >
        <TextField
          label="Amount (INR)"
          value={amount}
          onChange={setAmount}
          numeric
        />
        <TextField
          label="Paid on (YYYY-MM-DD)"
          value={date}
          onChange={setDate}
        />
        <Choice
          label="Method"
          value={method}
          options={PAYMENT_METHODS.map((value) => ({
            value,
            label: value.replaceAll("_", " "),
          }))}
          onChange={(v) => setMethod(v as typeof method)}
        />
        <TextField
          label="Reference"
          value={reference}
          onChange={setReference}
        />
        {payment.isError && <ErrorState error={payment.error} />}
        <Button
          title="Save payment"
          loading={payment.isPending}
          onPress={() =>
            payment.mutate(
              {
                invoiceId: id,
                values: { amount, paidOn: date, method, reference },
              },
              { onSuccess: () => setPay(false) },
            )
          }
        />
      </Sheet>
    </Screen>
  );
}
