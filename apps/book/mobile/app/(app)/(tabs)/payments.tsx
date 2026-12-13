import { ModuleGate } from "@/modules/core/components/ModuleGate";
import { PaymentsScreen } from "@/modules/billing/screens/PaymentsScreen";
export default function Payments() {
  return (
    <ModuleGate module="billing">
      <PaymentsScreen />
    </ModuleGate>
  );
}
