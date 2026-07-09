import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

const AssistantInput = z.object({
  audioBase64: z.string(),
  mime: z.string().default("audio/webm"),
  pageTitle: z.string().optional(),
});

export const assistantTurn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => AssistantInput.parse(v))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");

    // 1) Decode audio and transcribe
    const bytes = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
    const ext = data.mime.includes("mp4") ? "mp4" : data.mime.includes("wav") ? "wav" : "webm";
    const fd = new FormData();
    fd.append("model", "openai/gpt-4o-transcribe");
    fd.append("file", new Blob([bytes], { type: data.mime }), `recording.${ext}`);

    const sttRes = await fetch(`${GATEWAY}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: fd,
    });
    if (!sttRes.ok) {
      const err = await sttRes.text();
      throw new Error(`Transcription failed: ${sttRes.status} ${err}`);
    }
    const sttJson: { text?: string } = await sttRes.json();
    const transcript = (sttJson.text ?? "").trim();
    if (!transcript) return { transcript: "", reply: "I didn't catch that.", action: null };

    // 2) Fetch contact list for the LLM to reason about
    const { data: contacts } = await context.supabase
      .from("contacts")
      .select("id, display_name, relation")
      .eq("owner_id", context.userId);

    const contactList = (contacts ?? [])
      .map((c) => `- ${c.display_name}${c.relation ? ` (${c.relation})` : ""} [id=${c.id}]`)
      .join("\n");

    const systemPrompt = `You are a kind, patient voice helper for a senior using the "Together" app.
The user is on the page: "${data.pageTitle ?? "Home"}".
Their contacts:
${contactList || "(no contacts yet)"}

Respond ONLY with strict JSON:
{"reply": "<short spoken reply, under 25 words>", "action": {"type": "navigate"|"none", "to": "/"|"/people"|"/map"|"/messages"|"/settings"}}

Rules:
- If they want to see friends/family, navigate to /people.
- If they want the map, /map.
- If they want messages/chat/call, /messages.
- If they want settings, /settings.
- If they want home, /.
- Otherwise action.type = "none".
- Keep the reply warm, simple, short. No emoji.`;

    const llmRes = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: transcript },
        ],
        response_format: { type: "json_object" },
      }),
    });
    if (!llmRes.ok) {
      const err = await llmRes.text();
      throw new Error(`Assistant failed: ${llmRes.status} ${err}`);
    }
    const llmJson: { choices?: Array<{ message?: { content?: string } }> } = await llmRes.json();
    const content = llmJson.choices?.[0]?.message?.content ?? "{}";
    let parsed: { reply?: string; action?: { type?: string; to?: string } } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { reply: content };
    }

    return {
      transcript,
      reply: parsed.reply ?? "Okay.",
      action: parsed.action?.type === "navigate" ? { type: "navigate" as const, to: parsed.action.to ?? "/" } : null,
    };
  });