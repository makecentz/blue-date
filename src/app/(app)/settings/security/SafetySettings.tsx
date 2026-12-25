"use client";
import { useActionState } from "react";
import { btn } from "@/components/ui";
import { mediaPreferences } from "./actions";

export function SafetySettings({ accepts }: { accepts: boolean }) {
  const [message, action, busy] = useActionState(mediaPreferences, "");
  return (
    <>
      <form action={action} className="space-y-3">
        <input type="hidden" name="action" value="calls" />
        <label className="flex items-center gap-2 font-bold">
          <input type="checkbox" name="calls" value="yes" defaultChecked={accepts} /> Receive audio and video calls
        </label>
        <p>Turn this off to stop new incoming calls from your matches. It won’t disconnect an ongoing call.</p>
        <button disabled={busy} className={btn.primary}>
          Save call preference
        </button>
      </form>
      <details className="border-t border-line pt-4">
        <summary className="cursor-pointer font-bold">Reset media permissions</summary>
        <form action={action} className="mt-3 space-y-3">
          <input type="hidden" name="action" value="reset" />
          <p>
            Stop incoming attachments in every chat and revoke all access to your private album. You can allow
            sharing again for individual matches.
          </p>
          <p>
            Existing chat attachments and previously saved copies remain. Private album links can stay valid for up
            to ten minutes.
          </p>
          <label className="flex items-start gap-2">
            <input type="checkbox" name="confirm" required value="yes" className="mt-1" />
            Reset all media permissions
          </label>
          <button disabled={busy} className="font-bold text-red-700">
            Confirm reset
          </button>
        </form>
      </details>
      {message && (
        <p role="status" className="font-semibold text-blue">
          {message}
        </p>
      )}
    </>
  );
}
