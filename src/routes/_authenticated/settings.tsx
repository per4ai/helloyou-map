import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { useServerFn } from "@tanstack/react-start";
import { updateProfile } from "@/lib/contacts.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Together" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [form, setForm] = useState({ display_name: "", home_address: "" });
  const [loading, setLoading] = useState(false);
  const save = useServerFn(updateProfile);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("profiles").select("display_name, home_address").maybeSingle();
      if (data) setForm({ display_name: data.display_name ?? "", home_address: data.home_address ?? "" });
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await save({ data: form });
      toast.success("Saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="Settings">
      <form onSubmit={submit} className="mx-auto max-w-lg space-y-5 rounded-3xl bg-card p-6 shadow">
        <label className="block">
          <span className="mb-1 block text-base font-semibold">Your name</span>
          <input
            value={form.display_name}
            onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-base font-semibold">Your home address (for the map)</span>
          <input
            value={form.home_address}
            onChange={(e) => setForm({ ...form, home_address: e.target.value })}
            className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary"
            placeholder="Street, City, Country"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="min-h-16 w-full rounded-2xl bg-primary px-6 py-4 text-xl font-bold text-primary-foreground disabled:opacity-60"
        >
          {loading ? "Saving..." : "Save"}
        </button>
      </form>
    </AppShell>
  );
}