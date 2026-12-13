import { useLocalSearchParams } from "expo-router";
import { BillingEditorScreen } from "@/modules/billing/screens/BillingEditorScreen";
export default function BillingNewRoute() {
  const { kind, editId } = useLocalSearchParams<{
    kind?: string;
    editId?: string;
  }>();
  const docKind = kind === "quotation" ? "quotation" : "invoice";
  return <BillingEditorScreen kind={docKind} editId={editId} />;
}
