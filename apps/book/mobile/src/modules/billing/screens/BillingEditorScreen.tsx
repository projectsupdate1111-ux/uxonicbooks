import { useState } from "react";
import { useRouter } from "expo-router";
import { Button, ErrorState } from "@/components/ui";
import { TextField } from "@/components/ui/FormFields";
import { Choice } from "@/components/ui/Choice";
import { QueryState } from "@/components/ui/QueryState";
import { Screen } from "@/modules/core/components/Screen";
import {
  ProductPicker,
  CustomerPicker,
} from "@/modules/core/components/RecordPickers";
import { useOrg } from "@/lib/org";
import { today } from "@/lib/dates";
import type { BillTo } from "@/lib/database.types";
import { INDIAN_STATES } from "@/domain/india";
import { computeTotals, isInterState } from "@/domain/billing";
import { useWarehouses } from "@/modules/erp/api";
import {
  useDocument,
  useBillingReferences,
  useSaveDocument,
  type DocKind,
} from "../api";
import {
  ItemEditor,
  itemDraft,
  itemInput,
  fromItem,
} from "../components/ItemEditor";
import { DocumentTotals } from "../components/DocumentTotals";
type Initial = NonNullable<ReturnType<typeof useDocument>["data"]>;
export function BillingEditorScreen({
  kind,
  editId,
}: {
  kind: DocKind;
  editId?: string;
}) {
  const { org } = useOrg();
  const query = useDocument(org.id, kind, editId);
  const refs = useBillingReferences(org.id);
  return (
    <Screen title={editId ? "Edit draft" : "New " + kind} back>
      <QueryState query={refs}>
        {(data) =>
          editId ? (
            <QueryState query={query}>
              {(initial) => (
                <Editor
                  key={editId}
                  kind={kind}
                  initial={initial}
                  sellerState={data.organization.state_code || ""}
                />
              )}
            </QueryState>
          ) : (
            <Editor
              kind={kind}
              sellerState={data.organization.state_code || ""}
            />
          )
        }
      </QueryState>
    </Screen>
  );
}
function Editor({
  kind,
  initial,
  sellerState,
}: {
  kind: DocKind;
  initial?: Initial;
  sellerState: string;
}) {
  const { org, hasModule, access } = useOrg();
  const router = useRouter();
  const save = useSaveDocument(org.id, kind);
  const warehouses = useWarehouses(org.id, hasModule("erp"));
  const [billTo, setBillTo] = useState<BillTo>(
    initial?.doc.bill_to || { name: "" },
  );
  const [contactId, setContact] = useState(initial?.doc.contact_id || "");
  const [companyId, setCompany] = useState(initial?.doc.company_id || "");
  const [place, setPlace] = useState(
    initial?.doc.place_of_supply || sellerState,
  );
  const [issue, setIssue] = useState(initial?.doc.issue_date || today());
  const [due, setDue] = useState(initial?.doc.end_date || today());
  const [notes, setNotes] = useState(initial?.doc.notes || "");
  const [terms, setTerms] = useState(initial?.doc.terms || "");
  const [warehouse, setWarehouse] = useState(
    initial && "warehouse_id" in initial.doc
      ? initial.doc.warehouse_id || ""
      : "",
  );
  const [items, setItems] = useState(
    initial?.items.map(fromItem) || [itemDraft()],
  );
  const totals = computeTotals(
    items.map(itemInput),
    isInterState(sellerState, place),
  );
  return (
    <>
      <CustomerPicker
        onChoose={(v) => {
          setBillTo(v.billTo);
          setContact(v.contactId || "");
          setCompany(v.companyId || "");
          if (v.billTo.state_code) setPlace(v.billTo.state_code);
        }}
      />
      {(
        [
          "name",
          "email",
          "phone",
          "gstin",
          "line1",
          "line2",
          "city",
          "pincode",
        ] as const
      ).map((key) => (
        <TextField
          key={key}
          label={
            {
              name: "Customer name",
              email: "Email",
              phone: "Phone",
              gstin: "GSTIN",
              line1: "Address line 1",
              line2: "Address line 2",
              city: "City",
              pincode: "PIN code",
            }[key]
          }
          value={billTo[key] || ""}
          onChange={(v) => setBillTo({ ...billTo, [key]: v })}
        />
      ))}
      <Choice
        label="Place of supply"
        value={place}
        options={INDIAN_STATES.map(([value, label]) => ({ value, label }))}
        onChange={setPlace}
      />
      <TextField
        label="Issue date (YYYY-MM-DD)"
        value={issue}
        onChange={setIssue}
      />
      <TextField
        label={
          (kind === "invoice" ? "Due date" : "Valid until") + " (YYYY-MM-DD)"
        }
        value={due}
        onChange={setDue}
      />
      {hasModule("erp") && (
        <Choice
          label="Warehouse"
          value={warehouse}
          options={(warehouses.data || []).map((x) => ({
            value: x.id,
            label: x.name,
          }))}
          optional
          onChange={setWarehouse}
        />
      )}
      {items.map((item, index) => (
        <ItemEditor
          key={item.key}
          item={item}
          index={index}
          onChange={(value) =>
            setItems(items.map((x) => (x.key === item.key ? value : x)))
          }
          onRemove={() => setItems(items.filter((x) => x.key !== item.key))}
        />
      ))}
      <ProductPicker
        onChoose={(product) => setItems([...items, itemDraft(product)])}
      />
      <Button
        title="Add custom line"
        variant="secondary"
        onPress={() => setItems([...items, itemDraft()])}
      />
      <DocumentTotals totals={totals} />
      <TextField label="Notes" value={notes} onChange={setNotes} multiline />
      <TextField label="Terms" value={terms} onChange={setTerms} multiline />
      {save.isError && <ErrorState error={save.error} />}
      <Button
        title="Save draft"
        loading={save.isPending}
        disabled={!access.writable}
        onPress={() =>
          save.mutate(
            {
              id: initial?.doc.id,
              values: {
                billTo: { ...billTo, name: billTo.name || "" },
                contactId,
                companyId,
                placeOfSupply: place,
                issueDate: issue,
                dueDate: due,
                notes,
                terms,
                warehouseId: warehouse,
                items: items.map(itemInput),
              },
            },
            {
              onSuccess: (id) =>
                router.replace({
                  pathname:
                    kind === "invoice"
                      ? "/(app)/billing/invoice/[id]"
                      : "/(app)/billing/quote/[id]",
                  params: { id },
                }),
            },
          )
        }
      />
    </>
  );
}
