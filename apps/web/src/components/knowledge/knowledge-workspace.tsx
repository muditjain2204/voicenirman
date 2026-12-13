"use client";

import * as React from "react";
import {
  Plus,
  Sparkles,
  BookOpen,
  Megaphone,
  Terminal,
  Trash2,
  Pencil,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import {
  SHOP_CATEGORIES,
  SHOP_CATEGORY_LABELS,
  type ShopCategory,
} from "@nirman/shared";
import type { LeadRow } from "@nirman/database";
import {
  findDefaultPitchTemplate,
  KNOWLEDGE_ENTRY_LABELS,
  KNOWLEDGE_ENTRY_TYPES,
  type KnowledgeBaseEntry,
  type KnowledgeEntryType,
} from "@nirman/sales-knowledge";
import type { PitchTemplateRow } from "@/lib/data/knowledge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface KnowledgeWorkspaceProps {
  initialEntries: KnowledgeBaseEntry[];
  initialPitches: PitchTemplateRow[];
  leads: LeadRow[];
  supabaseConfigured: boolean;
}

export function KnowledgeWorkspace({
  initialEntries,
  initialPitches,
  leads,
  supabaseConfigured,
}: KnowledgeWorkspaceProps) {
  const [tab, setTab] = React.useState<"knowledge" | "pitches" | "preview">("knowledge");
  const [entries, setEntries] = React.useState<KnowledgeBaseEntry[]>(initialEntries);
  const [pitches, setPitches] = React.useState<PitchTemplateRow[]>(initialPitches);
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [seeding, setSeeding] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Knowledge modal state
  const [kbModalOpen, setKbModalOpen] = React.useState(false);
  const [editingEntry, setEditingEntry] = React.useState<KnowledgeBaseEntry | null>(null);
  const [entryType, setEntryType] = React.useState<KnowledgeEntryType>("service");
  const [entryTitle, setEntryTitle] = React.useState("");
  const [entryContent, setEntryContent] = React.useState("");
  const [entryUrl, setEntryUrl] = React.useState("");
  const [entryActive, setEntryActive] = React.useState(true);
  const [savingEntry, setSavingEntry] = React.useState(false);

  // Pitch editor state
  const [selectedCategory, setSelectedCategory] = React.useState<ShopCategory>("saree_shop");
  const [pitchTitle, setPitchTitle] = React.useState("");
  const [openingHook, setOpeningHook] = React.useState("");
  const [benefitsText, setBenefitsText] = React.useState("");
  const [samplePitch, setSamplePitch] = React.useState("");
  const [objectionTips, setObjectionTips] = React.useState("");
  const [pitchActive, setPitchActive] = React.useState(true);
  const [savingPitch, setSavingPitch] = React.useState(false);

  // Preview state
  const [previewLeadId, setPreviewLeadId] = React.useState<string>("");
  const [previewCategory, setPreviewCategory] = React.useState<ShopCategory>("saree_shop");
  const [previewPrompt, setPreviewPrompt] = React.useState<string>("");
  const [loadingPreview, setLoadingPreview] = React.useState(false);

  const loadCategoryIntoEditor = React.useCallback(
    (category: ShopCategory, sourcePitches: PitchTemplateRow[]) => {
      const existing = sourcePitches.find((p) => p.shop_category === category);
      const fallback = findDefaultPitchTemplate(category);
      const tpl = existing ?? fallback;
      setPitchTitle(tpl.title);
      setOpeningHook(tpl.opening_hook);
      setBenefitsText(tpl.key_benefits.join("\n"));
      setSamplePitch(tpl.sample_pitch);
      setObjectionTips(tpl.objection_tips ?? "");
      setPitchActive(tpl.is_active);
    },
    []
  );

  React.useEffect(() => {
    loadCategoryIntoEditor(selectedCategory, pitches);
  }, [selectedCategory, pitches, loadCategoryIntoEditor]);

  async function refreshAll() {
    const [kbRes, pitchRes] = await Promise.all([
      fetch("/api/knowledge"),
      fetch("/api/pitches"),
    ]);
    if (kbRes.ok) {
      const kbData = await kbRes.json();
      setEntries(kbData.entries ?? []);
    }
    if (pitchRes.ok) {
      const pitchData = await pitchRes.json();
      setPitches(pitchData.templates ?? []);
    }
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/knowledge/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to seed defaults");
      await refreshAll();
      setNotice(
        `Seeded ${data.seededKnowledge} knowledge entries and ${data.seededPitches} category pitch templates.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to seed defaults");
    } finally {
      setSeeding(false);
    }
  }

  function openNewEntry() {
    setEditingEntry(null);
    setEntryType("service");
    setEntryTitle("");
    setEntryContent("");
    setEntryUrl("");
    setEntryActive(true);
    setKbModalOpen(true);
  }

  function openEditEntry(entry: KnowledgeBaseEntry) {
    setEditingEntry(entry);
    setEntryType(entry.entry_type);
    setEntryTitle(entry.title);
    setEntryContent(entry.content);
    setEntryUrl(entry.url ?? "");
    setEntryActive(entry.is_active);
    setKbModalOpen(true);
  }

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    setSavingEntry(true);
    setError(null);
    try {
      const res = await fetch(
        editingEntry?.id ? `/api/knowledge/${editingEntry.id}` : "/api/knowledge",
        {
          method: editingEntry?.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entry_type: entryType,
            title: entryTitle,
            content: entryContent,
            url: entryUrl || null,
            is_active: entryActive,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save knowledge entry");
      setKbModalOpen(false);
      await refreshAll();
      setNotice("Knowledge entry saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save knowledge entry");
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    setError(null);
    const res = await fetch(`/api/knowledge/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshAll();
      setNotice("Knowledge entry removed.");
    }
  }

  async function handleSavePitch(e: React.FormEvent) {
    e.preventDefault();
    setSavingPitch(true);
    setError(null);
    setNotice(null);
    try {
      const benefits = benefitsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch("/api/pitches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shop_category: selectedCategory,
          title: pitchTitle,
          opening_hook: openingHook,
          key_benefits: benefits,
          sample_pitch: samplePitch,
          objection_tips: objectionTips || null,
          is_active: pitchActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save pitch template");
      await refreshAll();
      setNotice(`Saved pitch template for ${SHOP_CATEGORY_LABELS[selectedCategory]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save pitch template");
    } finally {
      setSavingPitch(false);
    }
  }

  async function handleAssemblePreview() {
    setLoadingPreview(true);
    setError(null);
    try {
      const res = await fetch("/api/knowledge/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          previewLeadId
            ? { leadId: previewLeadId }
            : { shopCategory: previewCategory }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not assemble prompt");
      setPreviewPrompt(data.prompt ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setLoadingPreview(false);
    }
  }

  const filteredEntries =
    typeFilter === "all"
      ? entries
      : entries.filter((e) => e.entry_type === typeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Knowledge Base & Sales Scripts
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Update Nirman Studio services, objection handling, and category pitches without retraining the model.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={handleSeedDefaults}
            disabled={!supabaseConfigured || seeding}
          >
            <Sparkles className="h-4 w-4 text-[#d4af37]" />
            {seeding ? "Seeding..." : "Seed Nirman Studio Defaults"}
          </Button>
          <Button onClick={openNewEntry} disabled={!supabaseConfigured}>
            <Plus className="h-4 w-4" />
            Add Knowledge Entry
          </Button>
        </div>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <Button
          variant={tab === "knowledge" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("knowledge")}
        >
          <BookOpen className="h-4 w-4" />
          Knowledge Modules ({entries.length})
        </Button>
        <Button
          variant={tab === "pitches" ? "default" : "outline"}
          size="sm"
          onClick={() => setTab("pitches")}
        >
          <Megaphone className="h-4 w-4" />
          Category Pitches ({pitches.length}/{SHOP_CATEGORIES.length})
        </Button>
        <Button
          variant={tab === "preview" ? "default" : "outline"}
          size="sm"
          onClick={() => {
            setTab("preview");
            if (!previewPrompt && supabaseConfigured) handleAssemblePreview();
          }}
        >
          <Terminal className="h-4 w-4" />
          Live Prompt Preview
        </Button>
      </div>

      {tab === "knowledge" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="max-w-xs"
            >
              <option value="all">All Knowledge Types</option>
              {KNOWLEDGE_ENTRY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {KNOWLEDGE_ENTRY_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>

          {filteredEntries.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-400">
                No knowledge entries saved yet. Click{" "}
                <strong className="text-[#e8c967]">Seed Nirman Studio Defaults</strong> to
                populate services, pricing rules, FAQs, and objection handling.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredEntries.map((entry) => (
                <Card key={entry.id ?? entry.title}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="default">
                            {KNOWLEDGE_ENTRY_LABELS[entry.entry_type]}
                          </Badge>
                          <Badge variant={entry.is_active ? "success" : "secondary"}>
                            {entry.is_active ? "Active" : "Paused"}
                          </Badge>
                        </div>
                        <CardTitle className="pt-1 text-base">{entry.title}</CardTitle>
                      </div>
                      {entry.id ? (
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditEntry(entry)}
                            title="Edit entry"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteEntry(entry.id!)}
                            title="Delete entry"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-400" />
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-slate-300">
                    <p className="leading-relaxed">{entry.content}</p>
                    {entry.url ? (
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#e8c967] hover:underline"
                      >
                        {entry.url}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === "pitches" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Business Categories</CardTitle>
              <CardDescription>
                Select a shop category to customize its Hinglish sales script.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {SHOP_CATEGORIES.map((cat) => {
                const customized = pitches.some((p) => p.shop_category === cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "border border-[#d4af37]/40 bg-[#d4af37]/15 text-[#e8c967]"
                        : "text-slate-300 hover:bg-[#162038]"
                    }`}
                  >
                    <span>{SHOP_CATEGORY_LABELS[cat]}</span>
                    <Badge variant={customized ? "success" : "secondary"}>
                      {customized ? "Saved" : "Default"}
                    </Badge>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{SHOP_CATEGORY_LABELS[selectedCategory]} Script</CardTitle>
              <CardDescription>
                Tailors Step 4 (Personalized Pitch) whenever calling leads in this category.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePitch} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Template Title</label>
                    <Input
                      required
                      value={pitchTitle}
                      onChange={(e) => setPitchTitle(e.target.value)}
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pitchActive}
                        onChange={(e) => setPitchActive(e.target.checked)}
                        className="h-4 w-4 accent-[#d4af37]"
                      />
                      Active for AI calls
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Opening Hook</label>
                  <Textarea
                    required
                    value={openingHook}
                    onChange={(e) => setOpeningHook(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Key Benefits (one per line)
                  </label>
                  <Textarea
                    required
                    rows={5}
                    value={benefitsText}
                    onChange={(e) => setBenefitsText(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Sample Conversational Pitch (Hindi / Hinglish)
                  </label>
                  <Textarea
                    required
                    rows={4}
                    value={samplePitch}
                    onChange={(e) => setSamplePitch(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">
                    Category Objection Tips
                  </label>
                  <Textarea
                    rows={2}
                    value={objectionTips}
                    onChange={(e) => setObjectionTips(e.target.value)}
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={!supabaseConfigured || savingPitch}>
                    {savingPitch ? "Saving..." : "Save Category Template"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "preview" ? (
        <Card>
          <CardHeader>
            <CardTitle>Assembled AI System Instruction Preview</CardTitle>
            <CardDescription>
              Inspect the exact prompt sent to Gemini Live by combining AI Settings, Knowledge Base, Category Pitch, and Lead context.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                value={previewLeadId}
                onChange={(e) => setPreviewLeadId(e.target.value)}
              >
                <option value="">Use sample shop by category</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.shop_name} ({SHOP_CATEGORY_LABELS[l.shop_category]})
                  </option>
                ))}
              </Select>

              <Select
                value={previewCategory}
                onChange={(e) => setPreviewCategory(e.target.value as ShopCategory)}
                disabled={Boolean(previewLeadId)}
              >
                {SHOP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {SHOP_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </Select>

              <Button
                type="button"
                onClick={handleAssemblePreview}
                disabled={!supabaseConfigured || loadingPreview}
              >
                {loadingPreview ? "Assembling..." : "Refresh Prompt Preview"}
              </Button>
            </div>

            <pre className="max-h-[540px] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#070b14] p-4 font-mono text-xs leading-relaxed text-slate-200">
              {previewPrompt || "Click 'Refresh Prompt Preview' to view the assembled prompt."}
            </pre>
          </CardContent>
        </Card>
      ) : null}

      {/* Add/Edit Knowledge Entry Modal */}
      <Modal
        open={kbModalOpen}
        onClose={() => setKbModalOpen(false)}
        title={editingEntry ? "Edit Knowledge Entry" : "Add Knowledge Entry"}
        description="Inject Nirman Studio company facts, FAQs, services, or objection responses."
      >
        <form onSubmit={handleSaveEntry} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Entry Type</label>
              <Select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as KnowledgeEntryType)}
              >
                {KNOWLEDGE_ENTRY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {KNOWLEDGE_ENTRY_LABELS[t]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex items-end pb-1.5">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={entryActive}
                  onChange={(e) => setEntryActive(e.target.checked)}
                  className="h-4 w-4 accent-[#d4af37]"
                />
                Include in active AI prompt
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Title *</label>
            <Input
              required
              value={entryTitle}
              onChange={(e) => setEntryTitle(e.target.value)}
              placeholder="e.g. Retail Saree Shop Case Study"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Content *</label>
            <Textarea
              required
              rows={4}
              value={entryContent}
              onChange={(e) => setEntryContent(e.target.value)}
              placeholder="Clear factual points the AI assistant can cite..."
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Reference URL (Optional)
            </label>
            <Input
              value={entryUrl}
              onChange={(e) => setEntryUrl(e.target.value)}
              placeholder="https://nirmanstudio.app/..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setKbModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEntry}>
              {savingEntry ? "Saving..." : "Save Entry"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
