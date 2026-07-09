import { useCallback, useRef, useState } from "react";
import { Mic, Loader2 } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { assistantTurn } from "@/lib/ai.functions";

type State = "idle" | "recording" | "thinking" | "speaking";

export function VoiceAssistantButton({ pageTitle }: { pageTitle: string }) {
  const [state, setState] = useState<State>("idle");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const router = useRouter();

  const speak = (text: string) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {}
  };

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("thinking");
        try {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
          const buf = await blob.arrayBuffer();
          const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
          const result = await assistantTurn({
            data: { audioBase64: b64, mime: rec.mimeType || "audio/webm", pageTitle },
          });
          if (result.reply) {
            setState("speaking");
            speak(result.reply);
            setTimeout(() => setState("idle"), Math.min(6000, 800 + result.reply.length * 60));
          } else {
            setState("idle");
          }
          if (result.action?.type === "navigate" && result.action.to) {
            router.navigate({ to: result.action.to });
          }
          if (result.transcript) toast(`"${result.transcript}"`);
        } catch (err) {
          console.error(err);
          toast.error("I couldn't hear that. Please try again.");
          setState("idle");
        }
      };
      rec.start();
      mediaRef.current = rec;
      setState("recording");
    } catch {
      toast.error("Microphone not available.");
    }
  }, [pageTitle, router]);

  const stop = () => {
    mediaRef.current?.stop();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4">
      <button
        onPointerDown={state === "idle" ? start : undefined}
        onPointerUp={state === "recording" ? stop : undefined}
        onPointerLeave={state === "recording" ? stop : undefined}
        disabled={state === "thinking" || state === "speaking"}
        className="pointer-events-auto inline-flex min-h-20 items-center justify-center gap-3 rounded-full bg-primary px-8 py-5 text-xl font-bold text-primary-foreground shadow-2xl ring-4 ring-primary/30 transition active:scale-95 disabled:opacity-70"
        aria-label="Hold to talk to the helper"
      >
        {state === "thinking" ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin" aria-hidden />
            Thinking...
          </>
        ) : state === "recording" ? (
          <>
            <Mic className="h-7 w-7 animate-pulse" aria-hidden />
            Listening... release to send
          </>
        ) : state === "speaking" ? (
          <>Speaking...</>
        ) : (
          <>
            <Mic className="h-7 w-7" aria-hidden />
            Hold to talk
          </>
        )}
      </button>
    </div>
  );
}