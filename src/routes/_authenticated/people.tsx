import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, BigButton, HelpButton } from "@/components/app/AppShell";
import { upsertContact, deleteContact } from "@/lib/contacts.functions";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2, Phone, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/people")({
  head: () => ({ meta: [{ title: "My people — Together" }] }),
  component: PeoplePage,
});

type Contact = {
  id: string;
  display_name: string;
  relation: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  photo_url: string | null;
};

function PeoplePage() {
  const [editing, setEditing] = useState<Contact | null>(null);
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();
  const del = useServerFn(deleteContact);

  const { data: contacts } = useQuery({
    queryKey: ["contacts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contacts").select("*").order("display_name");
      if (error) throw error;
      return data as Contact[];
    },
  });

  const remove = async (id: string, name: string) => {
    if (!confirm(`Remove ${name} from your people?`)) return;
    await del({ data: { id } });
    qc.invalidateQueries({ queryKey: ["contacts"] });
    toast.success("Removed.");
  };

  return (
    <AppShell title="My people">
      <div className="mb-6 flex items-center justify-between gap-3">
        <HelpButton text="These are your people. Tap Add person to add a friend or family member. Tap Message or Call to reach them." />
        <BigButton
          className="max-w-xs"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus className="h-6 w-6" /> Add person
        </BigButton>
      </div>

      {contacts && contacts.length === 0 ? (
        <div className="rounded-3xl bg-card p-8 text-center text-lg text-muted-foreground shadow">
          You haven't added anyone yet. Tap <b>Add person</b> to add a friend or a family member.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {contacts?.map((c) => (
            <li key={c.id} className="flex items-center gap-4 rounded-3xl bg-card p-5 shadow">
              <Avatar name={c.display_name} url={c.photo_url} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-2xl font-bold">{c.display_name}</div>
                {c.relation ? <div className="text-base text-muted-foreground">{c.relation}</div> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    to="/messages/$contactId"
                    params={{ contactId: c.id }}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-base font-semibold text-primary-foreground"
                  >
                    <MessageCircle className="h-5 w-5" /> Message
                  </Link>
                  {c.phone ? (
                    <a
                      href={`tel:${c.phone}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-base font-semibold text-accent-foreground"
                    >
                      <Phone className="h-5 w-5" /> Call
                    </a>
                  ) : null}
                  <button
                    onClick={() => { setEditing(c); setShowForm(true); }}
                    className="rounded-xl bg-secondary px-4 py-2 text-base font-semibold text-secondary-foreground"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(c.id, c.display_name)}
                    aria-label="Remove"
                    className="rounded-xl bg-destructive/10 p-2 text-destructive"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showForm ? (
        <ContactForm
          contact={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ["contacts"] });
          }}
        />
      ) : null}
    </AppShell>
  );
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) return <img src={url} alt="" className="h-16 w-16 rounded-full object-cover" />;
  return (
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

const fieldCls =
  "w-full rounded-2xl border-2 border-input bg-background px-4 py-3 text-lg outline-none focus:border-primary";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-base font-semibold">{label}</span>
      {children}
    </label>
  );
}

function ContactForm({
  contact,
  onClose,
  onSaved,
}: {
  contact: Contact | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    display_name: contact?.display_name ?? "",
    relation: contact?.relation ?? "",
    phone: contact?.phone ?? "",
    email: contact?.email ?? "",
    address: contact?.address ?? "",
    photo_url: contact?.photo_url ?? "",
  });
  const [saving, setSaving] = useState(false);
  const save = useServerFn(upsertContact);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await save({
        data: {
          id: contact?.id,
          display_name: form.display_name,
          relation: form.relation || null,
          phone: form.phone || null,
          email: form.email || null,
          address: form.address || null,
          photo_url: form.photo_url || null,
        },
      });
      toast.success("Saved.");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const path = `${user.id}/${crypto.randomUUID()}-${file.name}`;
    const { error } = await supabase.storage.from("photos").upload(path, file);
    if (error) return toast.error(error.message);
    const { data } = await supabase.storage.from("photos").createSignedUrl(path, 60 * 60 * 24 * 365);
    if (data?.signedUrl) setForm((f) => ({ ...f, photo_url: data.signedUrl }));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
      <form onSubmit={submit} className="max-h-[90dvh] w-full max-w-lg overflow-auto rounded-3xl bg-card p-6 shadow-2xl">
        <h2 className="text-2xl font-bold">{contact ? "Edit person" : "Add a person"}</h2>
        <div className="mt-4 space-y-4">
          <Field label="Name">
            <input required value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} className={fieldCls} />
          </Field>
          <Field label="Relation (e.g. Daughter, Friend)">
            <input value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })} className={fieldCls} />
          </Field>
          <Field label="Phone">
            <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={fieldCls} />
          </Field>
          <Field label="Email (so they can join the app)">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldCls} />
          </Field>
          <Field label="Home address (for the map)">
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={fieldCls} placeholder="Street, City, Country" />
          </Field>
          <Field label="Photo">
            <div className="flex items-center gap-3">
              <Avatar name={form.display_name || "?"} url={form.photo_url || null} />
              <input type="file" accept="image/*" onChange={onPhoto} className="text-base" />
            </div>
          </Field>
        </div>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onClose} className="min-h-14 flex-1 rounded-2xl bg-secondary px-4 py-3 text-lg font-semibold">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="min-h-14 flex-1 rounded-2xl bg-primary px-4 py-3 text-lg font-bold text-primary-foreground disabled:opacity-60">
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}