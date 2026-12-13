import { useLocalSearchParams } from "expo-router";
import { CrmEdit } from "@/modules/crm/screens/CrmScreens";
import type { CrmKind } from "@/modules/crm/api";
export default function Route() {
  const { kind, id } = useLocalSearchParams<{ kind: string; id: string }>();
  const safeKind: CrmKind = [
    "leads",
    "contacts",
    "companies",
    "deals",
    "tasks",
  ].includes(kind || "")
    ? (kind as CrmKind)
    : "leads";
  return <CrmEdit kind={safeKind} id={id} />;
}
