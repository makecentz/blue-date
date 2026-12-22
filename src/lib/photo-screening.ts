import "server-only";
import { after } from "next/server";
import { configured, enabled } from "@/lib/ai-controls";
import { isStagedPhoto } from "@/lib/profile-media";
import { createServiceClient } from "@/lib/supabase/server";

type Stage = "signup" | "review";
type Outcome = "flag" | "clear" | "manual";
type Submission = { member: string; stage: Stage; paths: string[] };

const stageKey = (path: string) => path.split("/")[1].slice(0, -4);

// Only a successful, authenticated submission can schedule these optional checks.
// The result cannot modify an application, an approval or storage visibility.
export function scheduleChecks(consent: unknown, submission: Submission) {
  if (consent !== true || !configured("photo")) return;
  const { member, stage, paths } = submission;
  if (!paths.length || paths.length > (stage === "signup" ? 9 : 1) ||
    !paths.every((path) => isStagedPhoto(member, path, stage))) return;
  after(async () => {
    try {
      if (!(await enabled("photo"))) return;
      const db = createServiceClient();
      // Never send reported material, private albums, proof, messages or introductions.
      const reports = await db.from("reports").select("id").eq("reported", member).limit(1);
      if (reports.error || !reports.data || reports.data.length) return;
      if (stage === "signup") {
        const { data } = await db.from("profiles").select("photos")
          .eq("id", member).eq("status", "pending").maybeSingle();
        if (!data || !paths.every((path) => data.photos.includes(path))) return;
      } else {
        const { data } = await db.from("blue_date_profile_media").select("id")
          .eq("member", member).eq("status", "pending").eq("kind", "photo").eq("path", paths[0]).maybeSingle();
        if (!data) return;
      }

      // The consent audit stores an opaque file identifier, never an image, URL or provider payload.
      const audit = paths.map((path) => ({ actor: member, target: stageKey(path), operation: "photoCheckRequest" }));
      const { error } = await db.from("staff_log").insert(audit);
      if (error) return;
      const since = new Date().toISOString().slice(0, 10) + "T00:00:00Z";
      const count = () => db.from("staff_log").select("id", { count: "exact", head: true })
        .eq("operation", "photoCheckRequest").gte("created_at", since);
      const [all, own] = await Promise.all([count(), count().eq("actor", member)]);
      if (all.error || own.error || !own.count || !all.count || all.count > 500 || own.count > 18) return;
      // At most two in flight. Timeouts and dropped callbacks leave the manual queue unchanged.
      const signal = AbortSignal.timeout(18000);
      for (let i = 0; i < paths.length && !signal.aborted; i += 2) {
        if (i && !(await enabled("photo"))) return;
        const results = await Promise.all(paths.slice(i, i + 2).map(async (path) => ({
          actor: member, target: stageKey(path), operation: "photoCheckResult",
          note: await screen(path, signal),
        })));
        await db.from("staff_log").insert(results);
      }
    } catch {
      // Provider and audit problems must never delay or reject someone’s application.
    }
  });
}

async function screen(path: string, signal: AbortSignal): Promise<Outcome> {
  try {
    const key = process.env.OPENAI_API_KEY?.trim();
    if (!key || signal.aborted) return "manual";
    const { data } = await createServiceClient().storage.from("blue-date-profiles").download(path);
    if (!data || data.type !== "image/jpeg" || data.size < 4 || data.size > 5 * 1024 ** 2) return "manual";
    const bytes = Buffer.from(await data.arrayBuffer());
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 || signal.aborted) return "manual";
    const response = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST", cache: "no-store", redirect: "error", signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: "omni-moderation-latest",
        input: [{ type: "image_url", image_url: { url: "data:image/jpeg;base64," + bytes.toString("base64") } }],
      }),
    });
    if (!response.ok) return "manual";
    const flagged = (await response.json())?.results?.[0]?.flagged;
    return flagged === true ? "flag" : flagged === false ? "clear" : "manual";
  } catch {
    return "manual";
  }
}

// Staff pages supply the pending paths only after an owner/moderator check.
export async function reviewHints(paths: string[]) {
  const hints = new Map<string, Outcome>();
  const keys = paths.filter((path) => {
    const member = path.split("/")[0];
    return isStagedPhoto(member, path, "signup") || isStagedPhoto(member, path, "review");
  });
  if (keys.length) {
    try {
      const db = createServiceClient();
      for (let i = 0; i < keys.length; i += 60) {
        const batch = keys.slice(i, i + 60);
        const { data } = await db.from("staff_log").select("target,note,actor")
          .eq("operation", "photoCheckResult").in("target", batch.map(stageKey));
        for (const path of batch) {
          const note = data?.find((entry) => entry.target === stageKey(path) && entry.actor === path.split("/")[0])?.note;
          if (note === "flag" || note === "clear" || note === "manual") hints.set(path, note);
        }
      }
    } catch {
      // Missing hints always mean human review.
    }
  }
  return hints;
}
