import { fetchLeads, getWorkspaceContext } from "@/lib/data/workspace";
import {
  fetchKnowledgeEntries,
  fetchPitchTemplates,
} from "@/lib/data/knowledge";
import { KnowledgeWorkspace } from "@/components/knowledge/knowledge-workspace";

export default async function KnowledgeBasePage() {
  const ctx = await getWorkspaceContext();

  const [entries, pitches, leads] = ctx.business
    ? await Promise.all([
        fetchKnowledgeEntries(ctx.business.id),
        fetchPitchTemplates(ctx.business.id),
        fetchLeads(ctx.business.id),
      ])
    : [[], [], []];

  return (
    <KnowledgeWorkspace
      initialEntries={entries}
      initialPitches={pitches}
      leads={leads}
      supabaseConfigured={ctx.configured}
    />
  );
}
