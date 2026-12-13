"use client";

import * as React from "react";
import { Shield, KeyRound, Volume2, CheckCircle2, AlertTriangle } from "lucide-react";
import type { AgentSettingsPublicView } from "@/lib/data/knowledge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";

interface SettingsWorkspaceProps {
  initialSettings: AgentSettingsPublicView;
  supabaseConfigured: boolean;
}

const GEMINI_LIVE_MODELS = [
  "gemini-2.5-flash-native-audio-preview",
  "gemini-2.0-flash-live-001",
];

const FEMALE_VOICE_PROFILES = [
  { id: "Aoede", label: "Aoede — Warm, expressive female (Recommended)" },
  { id: "Kore", label: "Kore — Clear, firm female" },
  { id: "Leda", label: "Leda — Soft, conversational female" },
  { id: "Zephyr", label: "Zephyr — Bright, upbeat female" },
];

export function SettingsWorkspace({
  initialSettings,
  supabaseConfigured,
}: SettingsWorkspaceProps) {
  const [settings, setSettings] = React.useState(initialSettings);
  const [geminiApiKey, setGeminiApiKey] = React.useState("");
  const [exotelApiKey, setExotelApiKey] = React.useState("");
  const [exotelApiToken, setExotelApiToken] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ai_provider: settings.ai_provider,
          gemini_model: settings.gemini_model,
          voice_name: settings.voice_name,
          language_preference: settings.language_preference,
          speaking_speed: settings.speaking_speed,
          greeting_text: settings.greeting_text,
          max_call_duration_seconds: Number(settings.max_call_duration_seconds),
          system_instructions: settings.system_instructions,
          exotel_account_sid: settings.exotel_account_sid,
          exotel_exophone: settings.exotel_exophone,
          ...(geminiApiKey.trim() ? { gemini_api_key: geminiApiKey.trim() } : {}),
          ...(exotelApiKey.trim() ? { exotel_api_key: exotelApiKey.trim() } : {}),
          ...(exotelApiToken.trim() ? { exotel_api_token: exotelApiToken.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");

      setSettings(data.settings);
      setGeminiApiKey("");
      setExotelApiKey("");
      setExotelApiToken("");
      setNotice("AI and security settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearKey(kind: "gemini" | "exotel") {
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          kind === "gemini"
            ? { clear_gemini_api_key: true }
            : { clear_exotel_credentials: true }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not clear credential");
      setSettings(data.settings);
      setNotice("Stored encrypted credential removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear credential");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          AI & Telephony Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure Gemini Live voice persona, call duration guardrails, and AES-256-GCM server-encrypted API credentials.
        </p>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
          {notice}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Voice & Model */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-[#d4af37]" />
              <CardTitle>Voice & Conversation Configuration</CardTitle>
            </div>
            <CardDescription>
              Controls Gemini Live native speech-to-speech parameters used in Phase 3+ calls.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">AI Provider</label>
                <Select
                  value={settings.ai_provider}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      ai_provider: e.target.value as "gemini_live" | "openai_realtime",
                    })
                  }
                >
                  <option value="gemini_live">Google Gemini Live (Primary)</option>
                  <option value="openai_realtime" disabled>
                    OpenAI Realtime (Optional Future Adapter)
                  </option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Gemini Live Model</label>
                <Select
                  value={settings.gemini_model}
                  onChange={(e) =>
                    setSettings({ ...settings, gemini_model: e.target.value })
                  }
                >
                  {GEMINI_LIVE_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Female Voice Profile
                </label>
                <Select
                  value={settings.voice_name}
                  onChange={(e) =>
                    setSettings({ ...settings, voice_name: e.target.value })
                  }
                >
                  {FEMALE_VOICE_PROFILES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Language Preference
                </label>
                <Select
                  value={settings.language_preference}
                  onChange={(e) =>
                    setSettings({ ...settings, language_preference: e.target.value })
                  }
                >
                  <option value="hinglish_hindi_english">
                    Natural Hinglish + Hindi + Indian English
                  </option>
                  <option value="hindi_primary">Hindi Primary (Switch to Hinglish)</option>
                  <option value="english_indian">Indian English Primary</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Speaking Speed</label>
                <Select
                  value={settings.speaking_speed}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      speaking_speed: e.target.value as "slow" | "medium" | "fast",
                    })
                  }
                >
                  <option value="slow">Slow & Measured</option>
                  <option value="medium">Medium (Recommended)</option>
                  <option value="fast">Brisk</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Max Call Duration (seconds: 60–900)
                </label>
                <Input
                  type="number"
                  min={60}
                  max={900}
                  value={settings.max_call_duration_seconds}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      max_call_duration_seconds: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Mandatory Opening Greeting
              </label>
              <Textarea
                rows={2}
                value={settings.greeting_text}
                onChange={(e) =>
                  setSettings({ ...settings, greeting_text: e.target.value })
                }
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">
                Extra Operator Conversation Instructions (Optional)
              </label>
              <Textarea
                rows={3}
                value={settings.system_instructions}
                onChange={(e) =>
                  setSettings({ ...settings, system_instructions: e.target.value })
                }
                placeholder="e.g. Mention festive website turnaround time only if asked; never quote fixed pricing."
              />
            </div>
          </CardContent>
        </Card>

        {/* Encrypted Secrets */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#d4af37]" />
                <CardTitle>Server-Encrypted API Credentials</CardTitle>
              </div>
              <Badge variant={settings.encryption_ready ? "success" : "warning"}>
                <Shield className="h-3 w-3" />
                {settings.encryption_ready
                  ? "AES-256-GCM Ready"
                  : "Set ENCRYPTION_MASTER_KEY"}
              </Badge>
            </div>
            <CardDescription>
              Keys saved here are encrypted server-side before storage and never returned to the browser. You may also supply keys strictly via server environment variables.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!settings.encryption_ready ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Generate a 64-char hex key via <code>openssl rand -hex 32</code> and set{" "}
                  <code>ENCRYPTION_MASTER_KEY</code> in <code>apps/web/.env.local</code>{" "}
                  before storing dashboard-entered keys.
                </span>
              </div>
            ) : null}

            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  Google Gemini API Key
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant={settings.has_gemini_api_key ? "success" : "secondary"}>
                    {settings.has_gemini_api_key
                      ? "Encrypted DB Key Saved"
                      : settings.env_gemini_configured
                      ? "Using Server .env GEMINI_API_KEY"
                      : "Not Configured"}
                  </Badge>
                  {settings.has_gemini_api_key ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleClearKey("gemini")}
                    >
                      Clear DB Key
                    </Button>
                  ) : null}
                </div>
              </div>
              <Input
                type="password"
                autoComplete="new-password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="Paste new Gemini API key to encrypt & store (leave blank to keep current)"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-[#070b14] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">
                  Exotel Telephony Credentials (Paid Account — Phase 4/5)
                </span>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      settings.has_exotel_api_key && settings.has_exotel_api_token
                        ? "success"
                        : "secondary"
                    }
                  >
                    {settings.has_exotel_api_key && settings.has_exotel_api_token
                      ? "Encrypted Exotel Keys Saved"
                      : "Not Configured"}
                  </Badge>
                  {settings.has_exotel_api_key || settings.has_exotel_api_token ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleClearKey("exotel")}
                    >
                      Clear Exotel Keys
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  value={settings.exotel_account_sid}
                  onChange={(e) =>
                    setSettings({ ...settings, exotel_account_sid: e.target.value })
                  }
                  placeholder="Exotel Account SID"
                />
                <Input
                  value={settings.exotel_exophone}
                  onChange={(e) =>
                    setSettings({ ...settings, exotel_exophone: e.target.value })
                  }
                  placeholder="Exophone Caller ID (+91...)"
                />
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={exotelApiKey}
                  onChange={(e) => setExotelApiKey(e.target.value)}
                  placeholder="Exotel API Key (encrypted)"
                />
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={exotelApiToken}
                  onChange={(e) => setExotelApiToken(e.target.value)}
                  placeholder="Exotel API Token (encrypted)"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={!supabaseConfigured || saving}>
            {saving ? "Saving..." : "Save AI & Security Settings"}
          </Button>
        </div>
      </form>
    </div>
  );
}
