"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, AlertCircle } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AuthFormProps {
  supabaseConfigured: boolean;
  redirectTo?: string;
}

export function AuthForm({ supabaseConfigured, redirectTo = "/" }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured) return;

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        router.push(redirectTo);
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() || undefined },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push(redirectTo);
          router.refresh();
        } else {
          setNotice(
            "Account created. Check your inbox to confirm your email before signing in."
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md border-[#d4af37]/25 bg-[#0b1120]/95">
      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/15 text-[#e8c967]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-lg text-white">Nirman Studio</CardTitle>
            <CardDescription>AI Voice Sales Calling Workspace</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!supabaseConfigured ? (
          <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Supabase Environment Required
            </div>
            <p className="mt-1.5 leading-relaxed text-amber-100/80">
              Add <code className="text-amber-200">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="text-amber-200">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
              <code className="text-amber-200">apps/web/.env.local</code> and apply the SQL
              migrations in <code className="text-amber-200">packages/database/migrations</code>{" "}
              to enable authentication.
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-2 rounded-lg border border-slate-800 bg-[#070b14] p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`rounded-md py-1.5 font-medium transition-colors cursor-pointer ${
              mode === "signin"
                ? "bg-[#d4af37] text-[#060913]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`rounded-md py-1.5 font-medium transition-colors cursor-pointer ${
              mode === "signup"
                ? "bg-[#d4af37] text-[#060913]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "signup" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Operator Name</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mudit Sharma"
                disabled={!supabaseConfigured || loading}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@nirmanstudio.app"
                className="pl-9"
                disabled={!supabaseConfigured || loading}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="pl-9"
                disabled={!supabaseConfigured || loading}
              />
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          ) : null}

          {notice ? (
            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {notice}
            </div>
          ) : null}

          <Button
            type="submit"
            className="w-full"
            disabled={!supabaseConfigured || loading}
          >
            {loading
              ? "Please wait..."
              : mode === "signin"
              ? "Sign In to Dashboard"
              : "Create Operator Account"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
