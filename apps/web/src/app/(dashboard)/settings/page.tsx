import { getWorkspaceContext } from "@/lib/data/workspace";
import { fetchAgentSettingsPublic } from "@/lib/data/knowledge";
import { SettingsWorkspace } from "@/components/settings/settings-workspace";

export default async function SettingsPage() {
  const ctx = await getWorkspaceContext();
  const initialSettings = await fetchAgentSettingsPublic(ctx.business?.id ?? "");

  return (
    <SettingsWorkspace
      initialSettings={initialSettings}
      supabaseConfigured={ctx.configured}
    />
  );
}
