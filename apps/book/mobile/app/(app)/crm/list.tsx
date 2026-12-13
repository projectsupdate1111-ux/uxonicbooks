import { useLocalSearchParams } from "expo-router";
import { CrmList } from "@/modules/crm/screens/CrmScreens";
import type { CrmKind } from "@/modules/crm/api";
export default function Route() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const safeKind: CrmKind = [
    "leads",
    "contacts",
    "companies",
    "deals",
    "tasks",
  ].includes(kind || "")
    ? (kind as CrmKind)
    : "leads";
  return <CrmList kind={safeKind} />;
}
