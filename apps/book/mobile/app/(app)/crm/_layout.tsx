import { Slot } from "expo-router";
import { ModuleGate } from "@/modules/core/components/ModuleGate";
export default function Layout() {
  return (
    <ModuleGate module="crm">
      <Slot />
    </ModuleGate>
  );
}
