import Link from "next/link";
import {
  Users,
  PhoneOutgoing,
  CheckCircle2,
  Sparkles,
  Clock,
  CalendarCheck,
  ShieldBan,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { fetchOverviewMetrics, getWorkspaceContext } from "@/lib/data/workspace";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function OverviewPage() {
  const ctx = await getWorkspaceContext();
  const metrics = ctx.business
    ? await fetchOverviewMetrics(ctx.business.id)
    : {
        totalLeads: 0,
        callsAttempted: 0,
        callsCompleted: 0,
        interestedLeads: 0,
        followUpsRequired: 0,
        meetingsRequested: 0,
        optedOutLeads: 0,
      };

  const kpis = [
    { label: "Total Leads", value: metrics.totalLeads, icon: Users, accent: "text-slate-100" },
    {
      label: "Calls Attempted",
      value: metrics.callsAttempted,
      icon: PhoneOutgoing,
      accent: "text-sky-300",
    },
    {
      label: "Calls Completed",
      value: metrics.callsCompleted,
      icon: CheckCircle2,
      accent: "text-emerald-300",
    },
    {
      label: "Interested Leads",
      value: metrics.interestedLeads,
      icon: Sparkles,
      accent: "text-[#e8c967]",
    },
    {
      label: "Follow-ups Required",
      value: metrics.followUpsRequired,
      icon: Clock,
      accent: "text-amber-300",
    },
    {
      label: "Meetings Requested",
      value: metrics.meetingsRequested,
      icon: CalendarCheck,
      accent: "text-emerald-300",
    },
    {
      label: "Opted-out Leads",
      value: metrics.optedOutLeads,
      icon: ShieldBan,
      accent: "text-red-300",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Live database metrics for Nirman Studio outbound sales pipeline.
          </p>
        </div>
        <Link href="/leads">
          <Button>
            Manage Leads
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {!ctx.configured ? (
        <Card className="border-amber-500/35 bg-amber-500/5">
          <CardHeader>
            <div className="flex items-center gap-2 text-amber-300">
              <AlertTriangle className="h-5 w-5" />
              <CardTitle className="text-amber-200">
                Connect Supabase to Activate Live Data
              </CardTitle>
            </div>
            <CardDescription className="text-amber-100/75">
              Zero fake numbers are shown. Configure your Supabase project credentials in{" "}
              <code className="text-amber-200">apps/web/.env.local</code> and run the SQL
              migrations in <code className="text-amber-200">packages/database/migrations</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-slate-300">
            <ol className="list-inside list-decimal space-y-1.5">
              <li>Create a free Supabase project and copy Project URL + Anon Key.</li>
              <li>
                Run <code className="text-[#e8c967]">0001_initial_schema.sql</code> and{" "}
                <code className="text-[#e8c967]">0002_rls_policies.sql</code> in the Supabase
                SQL Editor.
              </li>
              <li>Restart the Next.js server and sign in on /login.</li>
            </ol>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                  <Icon className="h-4 w-4 text-[#d4af37]" />
                </div>
                <p className={`mt-3 text-3xl font-semibold tracking-tight ${kpi.accent}`}>
                  {kpi.value}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Active Capabilities (Phases 1 & 2)</CardTitle>
            <CardDescription>
              Completed modules ready for production lead intake and AI prompt management.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-slate-300">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>Supabase Auth, RLS & Lead Management</span>
              <Badge variant="success">Ready</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>Knowledge Base, Pitch Templates & Prompt Assembler</span>
              <Badge variant="success">Ready</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>AI Settings & Server-Encrypted Credentials</span>
              <Badge variant="success">Ready</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Build Phases</CardTitle>
            <CardDescription>
              Voice AI, Browser Tester, and Exotel telephony remain gated until implemented and tested.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-slate-300">
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>Phase 3 — Gemini Live & Browser Hinglish Voice Tester</span>
              <Badge variant="default">Next</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>Phase 4/5 — Exotel Adapter & Approved Outbound Calling</span>
              <Badge variant="secondary">Planned</Badge>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070b14] px-3 py-2">
              <span>Phase 6 — Call Transcripts, Summaries & Follow-ups</span>
              <Badge variant="secondary">Planned</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
