import { DocumentDetailScreen } from "./DocumentScreens";
export function QuotationDetailScreen({ id }: { id: string }) {
  return <DocumentDetailScreen kind="quotation" id={id} />;
}
