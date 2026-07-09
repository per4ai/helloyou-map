import { Link, useRouter } from "@tanstack/react-router";
import { Home, HelpCircle, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { VoiceAssistantButton } from "./VoiceAssistantButton";
import type { ReactNode } from "react";

export function AppShell({
  title,
  children,
  showHome = true,
}: {
  title: string;
  children: ReactNode;
  showHome?: boolean;
}) {
  const router = useRouter();
  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3">
          {showHome ? (
            <Link
              to="/home"
              className="inline-flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-lg font-semibold text-secondary-foreground hover:bg-secondary/80"
              aria-label="Go home"
            >
              <Home className="h-6 w-6" aria-hidden />
              <span className="hidden sm:inline">Home</span>
            </Link>
          ) : (
            <span />
          )}
          <h1 className="truncate text-center text-2xl font-bold sm:text-3xl">{title}</h1>
          <button
            onClick={signOut}
            className="inline-flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-lg font-semibold text-secondary-foreground hover:bg-secondary/80"
            aria-label="Sign out"
          >
            <LogOut className="h-6 w-6" aria-hidden />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 pb-32">{children}</main>
      <VoiceAssistantButton pageTitle={title} />
    </div>
  );
}

export function BigButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...props}
      className={
        "inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-primary px-6 py-4 text-xl font-semibold text-primary-foreground shadow-lg transition hover:brightness-95 disabled:opacity-60 " +
        (props.className ?? "")
      }
    >
      {children}
    </button>
  );
}

export function HelpButton({ text }: { text: string }) {
  return (
    <button
      onClick={() => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      }}
      className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-base font-semibold text-accent-foreground hover:brightness-95"
      aria-label="Read this page aloud"
    >
      <HelpCircle className="h-5 w-5" aria-hidden />
      Read aloud
    </button>
  );
}