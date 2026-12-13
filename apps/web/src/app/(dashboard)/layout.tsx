import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getWorkspaceContext } from "@/lib/data/workspace";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getWorkspaceContext();

  if (ctx.configured && !ctx.user) {
    redirect("/login");
  }

  return (
    <DashboardShell
      userEmail={ctx.user?.email ?? null}
      businessName={ctx.business?.name ?? "Nirman Studio"}
      supabaseConfigured={ctx.configured}
    >
      {children}
    </DashboardShell>
  );
}
