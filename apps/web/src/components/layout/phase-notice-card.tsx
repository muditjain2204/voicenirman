import Link from "next/link";
import { Layers, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface PhaseNoticeProps {
  title: string;
  phase: string;
  summary: string;
  deliverables: string[];
}

export function PhaseNoticeCard({ title, phase, summary, deliverables }: PhaseNoticeProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
            <Badge variant="default">{phase}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-400">{summary}</p>
        </div>
        <Link href="/leads">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Leads
          </Button>
        </Link>
      </div>

      <Card className="border-[#d4af37]/25">
        <CardHeader>
          <div className="flex items-center gap-2 text-[#e8c967]">
            <Layers className="h-5 w-5" />
            <CardTitle>Module Scheduled for {phase}</CardTitle>
          </div>
          <CardDescription>
            Per project rules, placeholder UI controls and simulated results are omitted until
            the underlying backend and tests are implemented.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-300">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Planned Deliverables
          </p>
          <ul className="list-inside list-disc space-y-1.5 text-slate-300">
            {deliverables.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
