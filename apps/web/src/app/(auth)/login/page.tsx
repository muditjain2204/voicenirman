import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@nirman/shared";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const params = await searchParams;
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.12),_transparent_55%),#060913] px-4 py-10">
      <AuthForm
        supabaseConfigured={supabaseConfigured}
        redirectTo={params.redirectTo ?? "/"}
      />
      <p className="mt-6 text-center text-xs text-slate-500">
        Nirman Studio • Compliant Outbound Voice Operations • India
      </p>
    </main>
  );
}
