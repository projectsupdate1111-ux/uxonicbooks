import { DocumentDetailScreen } from "./DocumentScreens";
export function InvoiceDetailScreen({ id }: { id: string }) {
  return <DocumentDetailScreen kind="invoice" id={id} />;
}
