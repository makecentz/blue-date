import { revalidatePath } from "next/cache";
import { coachConfig, coachUsage, configured, enabled, featureActions, models } from "@/lib/ai-controls";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

async function changeProvider(form: FormData) {
  "use server";
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || needsMfa || staff.staff_role !== "owner") throw new Error("Access denied");
  const feature = form.get("feature");
  const target = form.get("action");
  if ((feature !== "coach" && feature !== "photo") || (target !== "pause" && target !== "resume")) return;
  if (!configured(feature)) return;
  await createServiceClient().from("staff_log").insert({
    actor: staff.id, operation: featureActions[feature], target,
  }).throwOnError();
  revalidatePath("/admin");
}

export async function ProviderControls() {
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || needsMfa || staff.staff_role !== "owner") return null;
  const config = coachConfig();
  const [coach, photo, usage] = await Promise.all([
    enabled("coach"), enabled("photo"), config ? coachUsage() : null,
  ]);
  const rates = config && models[config.model];
  const sample = config && rates
    ? (config.allowance * (1000 * rates.input + 320 * rates.output) / 1000000).toFixed(4)
    : null;
  return (
    <details className="rounded-2xl border border-line bg-white p-4 text-sm">
      <summary className="cursor-pointer font-bold">AI settings and usage</summary>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        {(["coach", "photo"] as const).map((feature) => {
          const live = feature === "coach" ? coach : photo;
          return (
            <form key={feature} action={changeProvider} className="space-y-2">
              <h3 className="font-bold">{feature === "coach" ? "Dating coach" : "Profile photo checks"}</h3>
              <p className="text-steel">
                {live ? "Enabled with member consent" : configured(feature) ? "Paused or unavailable" : "Off in this deployment"}
              </p>
              {feature === "coach" && config && (
                <>
                  <p>{config.model} · {usage ?? "Unknown"} of {config.allowance} requests reserved today (UTC).</p>
                  <p className="text-xs leading-relaxed text-steel">
                    Failed attempts count. Daily limits are 4 for Free, 12 for Deluxe and 25 for VIP.
                    At 1,000 input and 320 output tokens per request, a full day would cost about ${sample} USD.
                    Actual usage and rates vary.{" "}
                    <a className="underline" href={"https://developers.openai.com/api/docs/models/" + config.model}
                       target="_blank" rel="noreferrer">Check pricing</a>
                  </p>
                </>
              )}
              {feature === "photo" && <p>Optional OpenAI checks only flag profile photos for staff. Every decision stays with a moderator.</p>}
              {configured(feature) && (
                <>
                  <input type="hidden" name="feature" value={feature} />
                  <button className="rounded-xl bg-ice px-4 py-2 font-bold text-blue" name="action" value={live ? "pause" : "resume"}>
                    {live ? "Pause" : "Resume"}
                  </button>
                </>
              )}
            </form>
          );
        })}
      </div>
    </details>
  );
}
