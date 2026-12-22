import { PROMPTS } from "@/lib/plans";

export const slots = [
  "Weekday mornings",
  "Weekday afternoons",
  "Weekday evenings",
  "Weekend mornings",
  "Weekend afternoons",
  "Weekend evenings",
];
export const interests = [
  "Live music",
  "Cooking",
  "Hiking",
  "Road trips",
  "Fitness",
  "Coffee",
  "Sports",
  "Dogs",
  "Dancing",
  "Reading",
  "Gaming",
  "Gardening",
  "Camping",
  "Travel",
  "Art",
  "Movies",
  "Fishing",
  "DIY",
  "Photography",
  "Volunteering",
];
export const prompts = [
  ...PROMPTS,
  "My perfect day off",
  "The best first date would be",
  "A green flag I look for",
  "The quickest way to win me over",
];
export const fields = {
  occupation: "Occupation",
  industry: "Industry",
  education: "Education",
  children: "Children",
  pets: "Pets",
  smoking: "Smoking",
  drinking: "Drinking",
  religion: "Religion or beliefs",
  music: "Favorite music",
  movies: "Favorite movies",
  personality: "I’m happiest when",
};
export const choices: Partial<Record<keyof typeof fields, string[]>> = {
  children: ["Have children", "No children"],
  smoking: ["Never", "Sometimes", "Regularly"],
  drinking: ["Never", "Socially", "Regularly"],
  education: ["High school", "Apprenticeship", "Trade school", "Some college", "College", "Graduate degree"],
};
export type Details = Record<keyof typeof fields, string | null> & {
  user_id: string;
  height_cm: number | null;
  languages: string[];
  interests: string[];
  captions: Record<string, string>;
  poll: string[];
};
export type MediaKind = "photo" | "private" | "voice" | "video";
export type Media = { id: string; kind: MediaKind; url: string; status: "pending" | "approved" | "rejected" };
export const mediaLabels = {
  photo: "Profile photo",
  private: "Private photo",
  voice: "Voice introduction",
  video: "Video introduction",
};
export const mediaTypes = {
  photo: ["image/jpeg", "image/png", "image/webp"],
  private: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm"],
  voice: ["audio/mpeg", "audio/mp4", "audio/webm", "audio/wav"],
};

export function completion(
  p: {
    photos: string[];
    bio: string | null;
    prompts: Record<string, string>;
    relationship_goal: string | null;
    schedule: string | null;
    availability: string[];
  },
  d: Details | null,
) {
  const tasks = [
    [p.photos.length, "Upload a clear portrait"],
    [p.photos.length >= 3, "Use at least three photos"],
    [p.bio, "Write a short bio"],
    [Object.keys(p.prompts ?? {}).length, "Answer a prompt"],
    [p.relationship_goal, "Choose a dating goal"],
    [p.schedule, "Set your work schedule"],
    [p.availability?.length, "Share your free time"],
    [d?.interests?.length, "Pick a few interests"],
  ] as const;
  return {
    score: Math.round((100 * tasks.filter(([done]) => done).length) / tasks.length),
    next: tasks.find(([done]) => !done)?.[1],
  };
}

export function publicPhoto(path: string) {
  return process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/public/photos/" + path;
}
