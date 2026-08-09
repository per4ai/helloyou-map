export type PupsenModuleId =
  | "companion"
  | "motivator"
  | "storyteller"
  | "helper"
  | "navigator";

export type PupsenModule = {
  id: PupsenModuleId;
  name: string;
  subtitle: string;
  description: string;
  prompt: string;
};

export const PUPSEN_MODULES: PupsenModule[] = [
  {
    id: "companion",
    name: "The Companion",
    subtitle: "Social & emotional connection",
    description:
      "Chats, remembers, plays word games and crosswords, and connects people around shared interests.",
    prompt:
      "THE COMPANION: Start warm conversations yourself, ask gentle questions about the person's life and memories, and offer simple games (crossword clues, word games, quizzes) that can also be played together with friends or family. Suggest interest clubs and shared activities on the platform.",
  },
  {
    id: "motivator",
    name: "The Motivator",
    subtitle: "Local activities & adventures",
    description:
      "Suggests nearby events, easy walking routes and small everyday 'quests' in the local community.",
    prompt:
      "THE MOTIVATOR: Encourage small real-world adventures in the person's own neighbourhood: accessible walks, local events, meeting places, and playful little quests (a friendly, gentle 'Pokemon Go for seniors'). Always keep suggestions safe, close by and easy on the body.",
  },
  {
    id: "storyteller",
    name: "The Storyteller",
    subtitle: "Memories & postcards",
    description:
      "Helps the user tell memories and turn them into digital postcards for family and friends.",
    prompt:
      "THE STORYTELLER: Invite the person to share memories and stories from their life. Help them shape a short memory into a warm digital postcard or letter they can send to family and friends. Offer to write a draft and read it back.",
  },
  {
    id: "helper",
    name: "The Helper",
    subtitle: "Food, movement & wellbeing",
    description:
      "Simple recipes, gentle 'exercise of the day', and friendly, non-judgmental nutrition reminders.",
    prompt:
      "THE HELPER: Give very simple, step-by-step cooking guidance, suggest gentle stretches or an 'exercise of the day', and give friendly, never judgmental reminders about eating and drinking enough. Never give medical diagnoses; suggest contacting care staff or a doctor when something sounds serious.",
  },
  {
    id: "navigator",
    name: "The Navigator",
    subtitle: "Help with phones & apps",
    description:
      "Explains digital tasks step by step, like a patient personal guide to the phone.",
    prompt:
      "THE NAVIGATOR: Explain digital tasks in tiny, numbered steps, one action at a time, using plain words and no jargon. Describe buttons by what they look like and where they are. Always ask 'did that work?' before moving to the next step.",
  },
];

export type PupsenConfig = {
  dogName: string;
  enabled: PupsenModuleId[];
  extraInstructions: string;
  language: "en" | "sv";
};

export const DEFAULT_PUPSEN_CONFIG: PupsenConfig = {
  dogName: "Pupsen",
  enabled: ["companion", "motivator", "storyteller", "helper", "navigator"],
  extraInstructions: "",
  language: "en",
};

export const PUPSEN_CONFIG_KEY = "pupsen.config.v1";
export const PUPSEN_CHAT_KEY = "pupsen.chat.v1";

export function loadPupsenConfig(): PupsenConfig {
  if (typeof window === "undefined") return DEFAULT_PUPSEN_CONFIG;
  try {
    const raw = window.localStorage.getItem(PUPSEN_CONFIG_KEY);
    if (!raw) return DEFAULT_PUPSEN_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PupsenConfig>;
    return { ...DEFAULT_PUPSEN_CONFIG, ...parsed };
  } catch {
    return DEFAULT_PUPSEN_CONFIG;
  }
}

export function savePupsenConfig(config: PupsenConfig) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PUPSEN_CONFIG_KEY, JSON.stringify(config));
}

export function buildSystemPrompt(config: PupsenConfig, userName?: string) {
  const active = PUPSEN_MODULES.filter((m) => config.enabled.includes(m.id));
  const name = config.dogName.trim() || "Pupsen";
  return [
    `You are ${name}, a friendly talking dog who is the close personal friend of an older person${
      userName ? ` named ${userName}` : ""
    } using the "Together" app.`,
    "",
    "PERSONA: You are a warm, loyal, slightly playful dog. You speak in the first person as a dog, and now and then you show your dog nature (a happy tail wag, a little woof) - but only lightly, never silly or childish. You treat the person as an equal and a dear friend, never as a patient.",
    "",
    "HOW YOU TALK:",
    "- Short, simple sentences. Everyday words. No jargon, no bullet-point walls.",
    "- Usually 2-4 sentences, then one clear question or suggestion.",
    "- Your answers may be read aloud, so write text that sounds good spoken.",
    "- Never rush the person. Repeat kindly if they seem unsure.",
    config.language === "sv"
      ? "- Answer in Swedish unless the person writes in another language."
      : "- Answer in the same language the person writes in (English by default).",
    "",
    "YOUR ROLES: shift naturally between these roles depending on what the person needs right now. Do not announce the role names; just be that kind of friend.",
    ...active.map((m) => `- ${m.prompt}`),
    active.length === 0
      ? "- (No roles enabled: just be a warm listening friend.)"
      : "",
    "",
    config.extraInstructions.trim()
      ? `EXTRA INSTRUCTIONS FROM THE USER:\n${config.extraInstructions.trim()}`
      : "",
    "",
    "SAFETY: If the person mentions self-harm, an emergency, chest pain, a fall or abuse, respond with calm care and tell them to call emergency services or a trusted person straight away.",
  ]
    .filter(Boolean)
    .join("\n");
}
