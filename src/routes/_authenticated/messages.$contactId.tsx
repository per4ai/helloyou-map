import { createFileRoute, useParams } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { Send, Volume2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/messages/$contactId")({
  head: () => ({ meta: [{ title: "Chat — Together" }] }),
  component: ChatPage,
});

type Msg = { id: string; body: string; sender_id: string; created_at: string };

function ChatPage() {
  const { contactId } = useParams({ from: "/_authenticated/messages/$contactId" });
  const [contact, setContact] = useState<{ display_name: string; contact_user_id: string | null } | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [me, setMe] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;
      setMe(user.user.id);

      const { data: c } = await supabase
        .from("contacts")
        .select("display_name, contact_user_id")
        .eq("id", contactId)
        .single();
      if (!active || !c) return;
      setContact(c);
      if (!c.contact_user_id) return;

      const { data: existing } = await supabase
        .from("conversations")
        .select("id")
        .eq("owner_id", user.user.id)
        .eq("contact_user_id", c.contact_user_id)
        .maybeSingle();
      let convId = existing?.id ?? null;
      if (!convId) {
        const { data: inserted, error } = await supabase
          .from("conversations")
          .insert({ owner_id: user.user.id, contact_user_id: c.contact_user_id })
          .select("id")
          .single();
        if (error) return;
        convId = inserted.id;
      }
      setConversationId(convId);

      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", convId)
        .order("created_at");
      setMessages((msgs ?? []) as Msg[]);
    })();
    return () => {
      active = false;
    };
  }, [contactId]);

  useEffect(() => {
    if (!conversationId) return;
    const channel = supabase
      .channel(`msgs-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => setMessages((prev) => [...prev, payload.new as Msg]),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !conversationId || !me) return;
    const body = text.trim();
    setText("");
    const { error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: me, body });
    if (error) toast.error(error.message);
  };

  const speak = (t: string) => {
    const u = new SpeechSynthesisUtterance(t);
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  return (
    <AppShell title={contact?.display_name ?? "Chat"}>
      {contact && !contact.contact_user_id ? (
        <div className="rounded-3xl bg-card p-8 text-center text-lg text-muted-foreground shadow">
          {contact.display_name} hasn't joined Together yet. You can still call them from My People.
        </div>
      ) : (
        <>
          <div className="mb-4 space-y-3">
            {messages.map((m) => {
              const mine = m.sender_id === me;
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`group relative max-w-[80%] rounded-3xl px-5 py-3 text-xl shadow ${
                      mine ? "bg-primary text-primary-foreground" : "bg-card"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <button
                      onClick={() => speak(m.body)}
                      aria-label="Read aloud"
                      className="mt-2 inline-flex items-center gap-1 rounded-full bg-black/10 px-2 py-1 text-xs opacity-80 hover:opacity-100"
                    >
                      <Volume2 className="h-4 w-4" /> Read aloud
                    </button>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={send} className="sticky bottom-24 flex gap-2 rounded-3xl bg-card p-3 shadow-xl">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message..."
              className="min-w-0 flex-1 rounded-2xl border-2 border-input bg-background px-4 py-3 text-xl outline-none focus:border-primary"
            />
            <button
              type="submit"
              className="inline-flex min-h-14 min-w-14 items-center justify-center rounded-2xl bg-primary px-4 py-3 text-primary-foreground disabled:opacity-60"
              aria-label="Send"
            >
              <Send className="h-6 w-6" />
            </button>
          </form>
        </>
      )}
    </AppShell>
  );
}