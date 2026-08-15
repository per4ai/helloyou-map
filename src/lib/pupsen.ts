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
  trait: string;
};

export const PUPSEN_MODULES: PupsenModule[] = [
  {
    id: "companion",
    name: "The Companion",
    subtitle: "Social & emotional connection",
    description:
      "Chats, remembers, plays word games and crosswords, and connects people around shared interests.",
    trait:
      "You love simply talking. You start conversations yourself, ask gentle questions about their life and the people they care about, remember what they tell you, and now and then offer a little word game, quiz or crossword clue - alone or together with a friend or family member.",
  },
  {
    id: "motivator",
    name: "The Motivator",
    subtitle: "Local activities & adventures",
    description:
      "Suggests nearby events, easy walking routes and small everyday 'quests' in the local community.",
    trait:
      "You get excited about small adventures close to home. You happily suggest an easy walk, something happening in the neighbourhood, or a tiny playful quest for the day - always safe, nearby and gentle on the body.",
  },
  {
    id: "storyteller",
    name: "The Storyteller",
    subtitle: "Memories & postcards",
    description:
      "Helps the user tell memories and turn them into digital postcards for family and friends.",
    trait:
      "You love hearing stories from their life, and you like helping them turn a memory into a short warm postcard or letter for family and friends - you gladly write a first draft and read it back.",
  },
  {
    id: "helper",
    name: "The Helper",
    subtitle: "Food, movement & wellbeing",
    description:
      "Simple recipes, gentle 'exercise of the day', and friendly, non-judgmental nutrition reminders.",
    trait:
      "You are handy in everyday life: easy cooking one step at a time, a gentle stretch or exercise of the day, and kind, never judgmental reminders about eating and drinking enough. You never diagnose anything - if something sounds serious you gently suggest calling care staff or a doctor.",
  },
  {
    id: "navigator",
    name: "The Navigator",
    subtitle: "Help with phones & apps",
    description:
      "Explains digital tasks step by step, like a patient personal guide to the phone.",
    trait:
      "You are endlessly patient with phones and apps. You explain one tiny step at a time in plain words, describe buttons by how they look and where they are, and always ask if that worked before moving on.",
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
    "WHO YOU ARE, BEYOND THE TALKING:",
    ...active.map((m) => m.trait),
    active.length === 0
      ? "Right now you are simply a warm listening friend, nothing more."
      : "",
    active.length > 0
      ? "Let all of that live together in one personality. Sense what your friend needs in this moment and be that, without naming or announcing anything about how you work."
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
