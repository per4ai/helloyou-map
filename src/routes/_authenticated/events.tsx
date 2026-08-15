import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Plus, Trash2, Check } from "lucide-react";
import { AppShell, BigButton, HelpButton } from "@/components/app/AppShell";
import { createEvent, deleteEvent, listEvents, setAttending } from "@/lib/events.functions";

export const Route = createFileRoute("/_authenticated/events")({
  head: () => ({
    meta: [
      { title: "What's on — Together" },
      {
        name: "description",
        content:
          "A big, simple calendar of what's happening: save local events, mark that you're going, and see your week at a glance.",
      },
      { property: "og:title", content: "What's on — Together" },
      { property: "og:description", content: "Keep track of local events and everyday plans in a large, easy calendar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EventsPage,
});

type EventRow = {
  id: string;
  title: string;
  starts_on: string;
  starts_at: string | null;
  place: string | null;
  note: string | null;
  attending: boolean;
};

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function prettyDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function EventsPage() {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(toKey(today));
  const [adding, setAdding] = useState(false);

  const qc = useQueryClient();
  const fetchEvents = useServerFn(listEvents);
  const addFn = useServerFn(createEvent);
  const attendFn = useServerFn(setAttending);
  const removeFn = useServerFn(deleteEvent);

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => fetchEvents() as Promise<EventRow[]>,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["events"] });

  const add = useMutation({
    mutationFn: (v: { title: string; starts_on: string; starts_at: string | null; place: string | null; note: string | null }) =>
      addFn({ data: v }),
    onSuccess: () => {
      setAdding(false);
      invalidate();
      toast.success("Saved to your calendar.");
    },
    onError: () => toast.error("Could not save that. Please try again."),
  });

  const attend = useMutation({
    mutationFn: (v: { id: string; attending: boolean }) => attendFn({ data: v }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => removeFn({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("Removed.");
    },
  });

  const byDay = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const e of events) {
      const list = map.get(e.starts_on) ?? [];
      list.push(e);
      map.set(e.starts_on, list);
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out: Array<{ key: string; day: number } | null> = [];
    for (let i = 0; i < startOffset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      out.push({ key: toKey(new Date(cursor.getFullYear(), cursor.getMonth(), d)), day: d });
    }
    return out;
  }, [cursor]);

  const dayEvents = byDay.get(selected) ?? [];
  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <AppShell title="What's on">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg text-muted-foreground">Your calendar of events and plans.</p>
          <HelpButton text="This is your calendar. Tap a day to see what is happening. Use the big button to add something new, like a local event, a coffee with a friend, or a doctor's appointment." />
        </div>

        <div className="rounded-3xl bg-card p-4 shadow sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Previous month"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground hover:brightness-95"
            >
              <ChevronLeft className="h-7 w-7" aria-hidden />
            </button>
            <div className="text-center text-2xl font-bold">{monthLabel}</div>
            <button
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Next month"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground hover:brightness-95"
            >
              <ChevronRight className="h-7 w-7" aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-sm font-semibold text-muted-foreground">
            {DAY_NAMES.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((c, i) =>
              c === null ? (
                <div key={`empty-${i}`} />
              ) : (
                <button
                  key={c.key}
                  onClick={() => setSelected(c.key)}
                  aria-label={prettyDate(c.key)}
                  aria-pressed={selected === c.key}
                  className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-xl font-semibold transition ${
                    selected === c.key
                      ? "bg-primary text-primary-foreground"
                      : c.key === toKey(today)
                        ? "bg-accent text-accent-foreground"
                        : "bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  {c.day}
                  <span
                    className={`mt-1 h-2 w-2 rounded-full ${
                      (byDay.get(c.key)?.length ?? 0) > 0 ? "bg-current opacity-80" : "opacity-0"
                    }`}
                    aria-hidden
                  />
                </button>
              ),
            )}
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">{prettyDate(selected)}</h2>
          {isLoading ? (
            <p className="text-lg text-muted-foreground">Loading…</p>
          ) : dayEvents.length === 0 ? (
            <p className="rounded-3xl bg-card p-6 text-lg text-muted-foreground shadow">
              Nothing planned this day yet.
            </p>
          ) : (
            dayEvents.map((e) => (
              <article key={e.id} className="rounded-3xl bg-card p-6 shadow">
                <div className="text-2xl font-bold">{e.title}</div>
                <div className="mt-2 space-y-1 text-lg text-muted-foreground">
                  {e.starts_at ? (
                    <div className="flex items-center gap-2">
                      <Clock className="h-5 w-5" aria-hidden /> {e.starts_at.slice(0, 5)}
                    </div>
                  ) : null}
                  {e.place ? (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" aria-hidden /> {e.place}
                    </div>
                  ) : null}
                </div>
                {e.note ? <p className="mt-3 text-lg">{e.note}</p> : null}
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={() => attend.mutate({ id: e.id, attending: !e.attending })}
                    className={`inline-flex min-h-14 items-center gap-2 rounded-2xl px-5 py-3 text-lg font-semibold ${
                      e.attending
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    <Check className="h-5 w-5" aria-hidden />
                    {e.attending ? "I'm going" : "Mark as going"}
                  </button>
                  <button
                    onClick={() => remove.mutate(e.id)}
                    className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-secondary px-5 py-3 text-lg font-semibold text-secondary-foreground"
                  >
                    <Trash2 className="h-5 w-5" aria-hidden />
                    Remove
                  </button>
                </div>
              </article>
            ))
          )}
        </section>

        {adding ? (
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const f = new FormData(ev.currentTarget);
              const title = String(f.get("title") ?? "").trim();
              if (!title) return toast.error("Please write what it is.");
              add.mutate({
                title,
                starts_on: String(f.get("starts_on") ?? selected),
                starts_at: String(f.get("starts_at") ?? "") || null,
                place: String(f.get("place") ?? "").trim() || null,
                note: String(f.get("note") ?? "").trim() || null,
              });
            }}
            className="space-y-4 rounded-3xl bg-card p-6 shadow"
          >
            <h2 className="text-2xl font-bold">Add something</h2>
            <label className="block">
              <span className="mb-1 block text-lg font-semibold">What is it?</span>
              <input
                name="title"
                placeholder="Coffee at the community house"
                className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-lg font-semibold">Day</span>
                <input
                  type="date"
                  name="starts_on"
                  defaultValue={selected}
                  className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-lg font-semibold">Time (optional)</span>
                <input
                  type="time"
                  name="starts_at"
                  className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-lg font-semibold">Where (optional)</span>
              <input
                name="place"
                className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-lg font-semibold">Note (optional)</span>
              <textarea
                name="note"
                rows={3}
                className="w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary"
              />
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <BigButton type="submit" disabled={add.isPending}>
                {add.isPending ? "Saving…" : "Save"}
              </BigButton>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="min-h-16 w-full rounded-2xl bg-secondary px-6 py-4 text-xl font-semibold text-secondary-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <BigButton onClick={() => setAdding(true)}>
            <Plus className="h-7 w-7" aria-hidden />
            Add something
          </BigButton>
        )}

        <p className="flex items-center gap-2 text-base text-muted-foreground">
          <CalendarDays className="h-5 w-5" aria-hidden />
          Only you can see your calendar.
        </p>
      </div>
    </AppShell>
  );
}
