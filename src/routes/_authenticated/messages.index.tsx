import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, HelpButton } from "@/components/app/AppShell";
import { MessageCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/messages/")({
  head: () => ({ meta: [{ title: "Messages — Together" }] }),
  component: MessagesList,
});

function MessagesList() {
  const { data: contacts } = useQuery({
    queryKey: ["contacts", "for-messages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("id, display_name, photo_url")
        .order("display_name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <AppShell title="Messages">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-lg text-muted-foreground">Choose a person to open the chat.</p>
        <HelpButton text="Choose a person to open your conversation with them." />
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {contacts?.map((c) => (
          <li key={c.id}>
            <Link
              to="/messages/$contactId"
              params={{ contactId: c.id }}
              className="flex min-h-20 items-center gap-4 rounded-2xl bg-card p-4 shadow hover:brightness-95"
            >
              {c.photo_url ? (
                <img src={c.photo_url} className="h-14 w-14 rounded-full object-cover" alt="" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
                  {c.display_name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="flex-1 text-xl font-semibold">{c.display_name}</span>
              <MessageCircle className="h-6 w-6 text-primary" />
            </Link>
          </li>
        ))}
        {contacts && contacts.length === 0 && (
          <li className="rounded-2xl bg-card p-6 text-center text-muted-foreground">
            Add someone in My People first.
          </li>
        )}
      </ul>
    </AppShell>
  );
}