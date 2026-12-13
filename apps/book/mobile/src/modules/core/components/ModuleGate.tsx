import type { PropsWithChildren } from "react";
import type { ModuleKey } from "@/lib/access";
import { useOrg } from "@/lib/org";
import { EmptyState } from "@/components/ui";
import { Screen } from "./Screen";
export function ModuleGate({
  module,
  children,
}: PropsWithChildren<{ module: ModuleKey }>) {
  const { hasModule } = useOrg();
  return hasModule(module) ? (
    children
  ) : (
    <Screen title="App unavailable" back>
      <EmptyState
        title="This app is not in your plan"
        description="Ask your workspace administrator about upgrading."
      />
    </Screen>
  );
}
