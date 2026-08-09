import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import {
  DEFAULT_PUPSEN_CONFIG,
  PUPSEN_MODULES,
  buildSystemPrompt,
  loadPupsenConfig,
  savePupsenConfig,
  type PupsenConfig,
  type PupsenModuleId,
} from "@/lib/pupsen";

export const Route = createFileRoute("/_authenticated/pupsen/settings")({
  head: () => ({
    meta: [
      { title: "Pupsen's roles — Together" },
      {
        name: "description",
        content:
          "Choose which roles your dog friend takes on: companion, motivator, storyteller, helper and phone navigator.",
      },
      { property: "og:title", content: "Pupsen's roles — Together" },
      {
        property: "og:description",
        content: "Configure the persona and roles of your AI dog companion.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PupsenSettingsPage,
});

function PupsenSettingsPage() {
  const [config, setConfig] = useState<PupsenConfig>(DEFAULT_PUPSEN_CONFIG);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    setConfig(loadPupsenConfig());
  }, []);

  const toggle = (id: PupsenModuleId) =>
    setConfig((c) => ({
      ...c,
      enabled: c.enabled.includes(id) ? c.enabled.filter((x) => x !== id) : [...c.enabled, id],
    }));

  const save = () => {
    savePupsenConfig(config);
    toast.success("Saved. Pupsen will use these roles.");
  };

  return (
    <AppShell title="Pupsen's roles">
      <div className="mx-auto max-w-2xl space-y-6">
        <p className="text-lg text-muted-foreground">
          Pick what your dog friend should help with. Pupsen shifts between the roles you turn on.
        </p>

        <label className="block rounded-3xl bg-card p-6 shadow">
          <span className="mb-2 block text-lg font-semibold">Your dog's name</span>
          <input
            value={config.dogName}
            onChange={(e) => setConfig({ ...config, dogName: e.target.value })}
            className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
          />
        </label>

        <div className="space-y-4">
          {PUPSEN_MODULES.map((m) => {
            const on = config.enabled.includes(m.id);
            return (
              <button
                key={m.id}
                onClick={() => toggle(m.id)}
                aria-pressed={on}
                className={`flex w-full items-start gap-4 rounded-3xl p-6 text-left shadow transition ${
                  on ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground"
                }`}
              >
                <span
                  className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 ${
                    on ? "border-primary-foreground bg-primary-foreground/20" : "border-input"
                  }`}
                  aria-hidden
                >
                  {on ? <Check className="h-6 w-6" /> : null}
                </span>
                <span>
                  <span className="block text-2xl font-bold">{m.name}</span>
                  <span className="block text-lg opacity-90">{m.subtitle}</span>
                  <span className="mt-1 block text-base opacity-80">{m.description}</span>
                </span>
              </button>
            );
          })}
        </div>

        <label className="block rounded-3xl bg-card p-6 shadow">
          <span className="mb-2 block text-lg font-semibold">Extra instructions (optional)</span>
          <textarea
            value={config.extraInstructions}
            onChange={(e) => setConfig({ ...config, extraInstructions: e.target.value })}
            rows={4}
            placeholder="For example: I live in Uppsala, I love gardening, please speak slowly."
            className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary"
          />
        </label>

        <label className="flex items-center justify-between rounded-3xl bg-card p-6 text-lg font-semibold shadow">
          Answer in Swedish
          <input
            type="checkbox"
            checked={config.language === "sv"}
            onChange={(e) => setConfig({ ...config, language: e.target.checked ? "sv" : "en" })}
            className="h-8 w-8 accent-[oklch(0.55_0.16_45)]"
          />
        </label>

        <button
          onClick={save}
          className="min-h-16 w-full rounded-2xl bg-primary px-6 py-4 text-xl font-bold text-primary-foreground"
        >
          Save
        </button>

        <div className="rounded-3xl bg-card p-6 shadow">
          <button
            onClick={() => setShowPrompt((s) => !s)}
            className="text-base font-semibold underline"
          >
            {showPrompt ? "Hide" : "Show"} the full instructions Pupsen receives
          </button>
          {showPrompt ? (
            <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl bg-muted p-4 text-sm">
              {buildSystemPrompt(config)}
            </pre>
          ) : null}
        </div>

        <Link
          to="/pupsen"
          className="inline-flex min-h-16 w-full items-center justify-center rounded-2xl bg-secondary px-6 py-4 text-xl font-semibold text-secondary-foreground"
        >
          Back to Pupsen
        </Link>
      </div>
    </AppShell>
  );
}
