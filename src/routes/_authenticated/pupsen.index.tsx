import { createFileRoute, Link } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Settings2, Volume2, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  PUPSEN_CHAT_KEY,
  buildSystemPrompt,
  loadPupsenConfig,
  type PupsenConfig,
} from "@/lib/pupsen";
import pupsenLogo from "@/assets/pupsen.png";

export const Route = createFileRoute("/_authenticated/pupsen/")({
  head: () => ({
    meta: [
      { title: "Pupsen, your dog friend — Together" },
      {
        name: "description",
        content:
          "Chat with Pupsen, a warm talking dog who keeps you company, suggests local activities, helps with meals, memories and your phone.",
      },
      { property: "og:title", content: "Pupsen, your dog friend — Together" },
      {
        property: "og:description",
        content: "A friendly AI dog companion for company, activities and everyday help.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PupsenPage,
});

const STARTERS = [
  "Hello Pupsen! How are you today?",
  "I feel a bit lonely today.",
  "What could I do nearby this week?",
  "Help me write a postcard to my grandchild.",
  "Show me a gentle exercise for today.",
];

function loadStoredMessages(): UIMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PUPSEN_CHAT_KEY);
    const parsed = raw ? (JSON.parse(raw) as UIMessage[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function textOf(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();
}

function PupsenPage() {
  const [config, setConfig] = useState<PupsenConfig | null>(null);
  const [initialMessages] = useState<UIMessage[]>(() => loadStoredMessages());
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setConfig(loadPupsenConfig());
  }, []);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);

  const { messages, sendMessage, status, setMessages, stop } = useChat({
    id: "pupsen",
    messages: initialMessages,
    transport,
    onError: (error) =>
      toast.error(
        error.message.includes("429")
          ? "Pupsen is a bit tired. Please try again in a moment."
          : "Pupsen could not answer just now. Please try again.",
      ),
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PUPSEN_CHAT_KEY, JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    if (status === "ready") textareaRef.current?.focus();
  }, [status]);

  const busy = status === "submitted" || status === "streaming";
  const dogName = config?.dogName?.trim() || "Pupsen";

  const send = (text: string) => {
    if (!text.trim() || !config) return;
    setInput("");
    void sendMessage(
      { text: text.trim() },
      { body: { system: buildSystemPrompt(config) } },
    );
  };

  const handleSubmit = (message: PromptInputMessage) => {
    send(message.text ?? input);
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const startOver = () => {
    stop();
    setMessages([]);
    window.localStorage.removeItem(PUPSEN_CHAT_KEY);
  };

  return (
    <AppShell title={dogName}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={pupsenLogo}
            alt={`${dogName}, your friendly dog companion`}
            width={512}
            height={512}
            className="h-16 w-16 rounded-full bg-card object-contain shadow"
          />
          <p className="text-lg text-muted-foreground">
            Your dog friend. Write anything, {dogName} listens.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={startOver}
            className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-3 text-base font-semibold text-secondary-foreground hover:brightness-95"
          >
            <RotateCcw className="h-5 w-5" aria-hidden /> Start over
          </button>
          <Link
            to="/pupsen/settings"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-base font-semibold text-accent-foreground hover:brightness-95"
          >
            <Settings2 className="h-5 w-5" aria-hidden /> {dogName}'s roles
          </Link>
        </div>
      </div>

      <Conversation className="min-h-[45vh] rounded-3xl bg-card p-4 shadow">
        <ConversationContent className="gap-5">
          {messages.length === 0 ? (
            <div className="space-y-4 py-6 text-center">
              <p className="text-xl font-semibold">Say hello to {dogName}</p>
              <div className="mx-auto flex max-w-xl flex-wrap justify-center gap-3">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-2xl bg-secondary px-5 py-4 text-left text-lg font-medium text-secondary-foreground hover:brightness-95"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const text = textOf(message);
              return (
                <Message from={message.role} key={message.id}>
                  <MessageContent className="text-xl">
                    <MessageResponse>{text}</MessageResponse>
                    {message.role === "assistant" && text ? (
                      <button
                        onClick={() => speak(text)}
                        className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-base font-semibold text-accent-foreground"
                        aria-label="Read this answer aloud"
                      >
                        <Volume2 className="h-5 w-5" aria-hidden /> Read aloud
                      </button>
                    ) : null}
                  </MessageContent>
                </Message>
              );
            })
          )}
          {status === "submitted" ? (
            <Shimmer className="text-xl">{`${dogName} is thinking...`}</Shimmer>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <PromptInput onSubmit={handleSubmit} className="mt-4 rounded-3xl">
        <PromptInputTextarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Write to ${dogName}...`}
          className="text-xl"
          autoFocus
        />
        <PromptInputFooter className="justify-end">
          <PromptInputSubmit status={status} disabled={!input.trim() && !busy} onStop={stop} />
        </PromptInputFooter>
      </PromptInput>
    </AppShell>
  );
}
