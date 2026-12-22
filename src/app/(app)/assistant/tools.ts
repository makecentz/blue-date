export const topics = {
  bio: {
    label: "Profile writer",
    description: "Show a little of your everyday life and give someone an easy question to ask.",
  },
  icebreaker: {
    label: "First message",
    description: "Start with a shared interest and a question that’s easy to answer.",
  },
  date: { label: "Date ideas", description: "Find something simple to do together in a public place." },
  coach: {
    label: "Dating advice",
    description: "Find words for taking the next step, setting a boundary or stepping back.",
  },
  insight: {
    label: "Match insights",
    description: "Look for common ground and talk about the details that matter to you.",
  },
  translate: {
    label: "Translate",
    description: "Use the phrasebook or translate a short message you wrote.",
  },
  photo: { label: "Photo check", description: "Check framing, resolution and lighting on this device." },
  safety: {
    label: "Message check",
    description: "Look for common signs of money requests or pressure to leave Blue Date.",
  },
} as const;
export type Topic = keyof typeof topics;

export function sensitiveText(text: string) {
  return /@|(?:https?:|www\.)|(?:\d[\s().-]*){7}|\b(?:cash\s?app|venmo|bank account|routing number|password|passcode|security code|social security|verification code)\b/i.test(
    text.normalize("NFKC"),
  );
}

export const phrases = [
  ["Nice to meet you!", "¡Mucho gusto!", "Enchanté de faire ta connaissance !", "Prazer em conhecer você!"],
  [
    "What do you like to do on a day off?",
    "¿Qué te gusta hacer en un día libre?",
    "Qu’est-ce que tu aimes faire pendant tes jours de repos ?",
    "O que você gosta de fazer no seu dia de folga?",
  ],
  [
    "Would you like to meet for coffee?",
    "¿Te gustaría tomar un café conmigo?",
    "Ça te dirait de prendre un café ensemble ?",
    "Quer tomar um café comigo?",
  ],
  [
    "I’d prefer to keep chatting here.",
    "Preferiría seguir hablando por aquí.",
    "Je préfère continuer à discuter ici.",
    "Prefiro continuar conversando por aqui.",
  ],
  [
    "I need to reschedule.",
    "Necesito cambiar la fecha.",
    "Je dois reporter notre rendez-vous.",
    "Preciso remarcar.",
  ],
  [
    "Thanks, but I’m not interested.",
    "Gracias, pero no me interesa.",
    "Merci, mais ça ne m’intéresse pas.",
    "Agradeço, mas não tenho interesse.",
  ],
];
export const languages = ["English", "Spanish", "French", "Portuguese"];

export const guidance = {
  "Ask for a date": [
    "Offer one specific plan and give them room to decline.",
    "I’ve enjoyed chatting. Would you be up for coffee on Sunday afternoon?",
  ],
  "Change plans": [
    "Tell them as soon as you can. Suggest a new time only if you want to meet.",
    "I’m sorry, my shift changed. Would Saturday morning still work for you?",
  ],
  "Set a boundary": [
    "You can decline without explaining. If pressure continues, stop replying and consider blocking.",
    "I’d like to keep our conversation on Blue Date for now.",
  ],
  "End a conversation": [
    "Be kind and clear. You don’t owe anyone a continued conversation.",
    "I enjoyed getting to know you, but I don’t feel a connection. I wish you well.",
  ],
  "Meet in person": [
    "Choose a busy public place, arrange your own transportation and tell a trusted person your plans.",
    "Let’s meet inside the café. I’ll make my own way there.",
  ],
};

export const dates = {
  "Before a shift": [
    "Meet for a short walk at a busy farmers market. Pick out something you’ve never cooked before.",
    "Compare favorite pastries at a neighborhood café. Allow extra time to get to work.",
  ],
  "Lunch break": [
    "Take a daylight walk around a busy public plaza. Pick a mural and guess its story.",
    "Choose a food hall with plenty of seating. Each pick a different lunch spot and compare notes.",
  ],
  "After work": [
    "Browse a public library display together. Find a book that reminds you of home.",
    "Try a dessert counter together and rate your picks. Check closing time before you go.",
  ],
  "A free weekend": [
    "Take a self-guided photo walk through a busy arts district. Look for the best storefront.",
    "Try a public mini-golf course and make up one funny rule. Confirm admission prices first.",
  ],
};

export function icebreakers(raw: string) {
  const topic = raw.trim().replace(/[.?!]+$/, "") || "weekend adventures";
  return [
    "How did you first get into " + topic + "?",
    "If you had a whole day for " + topic + ", what would you plan?",
    "What’s one thing about " + topic + " I wouldn’t guess?",
  ];
}

export function insight(mine: string, theirs: string) {
  const list = (value: string) => [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  const a = list(mine),
    b = list(theirs);
  const shared = a.filter((i) => b.includes(i));
  if (!a.length || !b.length) return "";
  if (shared.length)
    return (
      "On both lists — " +
      shared.join(", ") +
      ".\n\nTry asking, “What’s your favorite way to make time for " +
      shared[0] +
      "?”"
    );
  return "No exact overlap yet. You could ask, “I’m curious about " + b[0] + ". What do you enjoy about it?”";
}

export function bio(activity: string, joy: string, hope: string) {
  const clean = (value: string) => value.trim().replace(/[.?!]+$/, "");
  return [
    activity && "After work, you’ll find me " + clean(activity) + ".",
    joy && "My idea of a great day off is " + clean(joy) + ".",
    hope && "I’d love to meet someone who " + clean(hope) + ".",
  ]
    .filter(Boolean)
    .join(" ");
}
