import { Stack } from "expo-router";
import { AuthGuard, WorkspaceGuard } from "@/modules/core/components/Guards";
import { NavigationShell } from "@/modules/core/components/NavigationShell";
import { useWorkspacesContext } from "@/lib/org";
function WorkspaceContent() {
  const { workspace } = useWorkspacesContext();
  return (
    <WorkspaceGuard>
      <NavigationShell key={workspace?.id}>
        <Stack screenOptions={{ headerShown: false }} />
      </NavigationShell>
    </WorkspaceGuard>
  );
}
export default function Layout() {
  return (
    <AuthGuard>
      <WorkspaceContent />
    </AuthGuard>
  );
}
