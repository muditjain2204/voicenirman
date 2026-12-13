import { fetchLeads, getWorkspaceContext } from "@/lib/data/workspace";
import { LeadsWorkspace } from "@/components/leads/leads-workspace";

export default async function LeadsPage() {
  const ctx = await getWorkspaceContext();
  const initialLeads = ctx.business ? await fetchLeads(ctx.business.id) : [];

  return (
    <LeadsWorkspace
      initialLeads={initialLeads}
      supabaseConfigured={ctx.configured}
    />
  );
}
