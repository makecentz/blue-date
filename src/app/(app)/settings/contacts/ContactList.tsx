"use client";

import { useActionState } from "react";
import { btn, Field, inputCls } from "@/components/ui";
import { changeExclusions } from "./actions";

export function ContactList({ items, unavailable }: { unavailable: boolean; items: { id: string; label: string; created_at: string }[] }) {
  const [state, action, pending] = useActionState(changeExclusions, { done: false, message: "" });
  return (
    <>
      {state.message && (
        <p
          role={state.done ? "status" : "alert"}
          className={state.done ? "font-semibold text-blue" : "font-semibold text-red-700"}
        >
          {state.message}
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form action={action} className="space-y-4 sm:rounded-3xl sm:border sm:border-line sm:bg-white sm:p-6">
          <h2 className="sr-only">Add a contact</h2>
          <input type="hidden" name="operation" value="add" />
          <Field label="Their email address">
            <input
              name="email"
              autoComplete="off"
              required
              type="email"
              maxLength={254}
              className={inputCls}
              placeholder="someone@example.com"
            />
          </Field>
          <Field
            label="Private label"
            hint="Use a nickname you’ll recognize. The email won’t appear in your list."
          >
            <input
              name="label"
              required
              autoComplete="off"
              pattern="[^@]+"
              maxLength={45}
              className={inputCls}
              placeholder="Old coworker"
            />
          </Field>
          <button disabled={pending || unavailable || items.length >= 100} className={btn.primary + " w-full"}>
            Hide contact ＋
          </button>
          <p className="rounded-2xl bg-ice p-4 text-sm text-navy">
            {unavailable ? "Contact hiding and your private list are available in the hosted beta." : "We won’t notify anyone or confirm if they have an account."}
          </p>
          {items.length >= 100 && <p className="text-sm">Remove a contact to add another.</p>}
        </form>
        {!unavailable && <section className="min-w-0 space-y-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">
            Your private list <span className="text-sm text-steel">{items.length} / 100</span>
          </h2>
          {items.length === 0 ? (
            <p className="text-sm leading-relaxed text-steel">
              No contacts saved. Add a private label and address to get started.
            </p>
          ) : (
            <>
              <ul className="max-h-96 divide-y divide-line overflow-auto">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold">{i.label}</p>
                      <p className="text-xs text-steel">Added {i.created_at.slice(0, 10)}</p>
                    </div>
                    <form
                      action={action}
                      onSubmit={(e) => {
                        if (!window.confirm("Stop hiding this contact? You could see each other again."))
                          e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="operation" value="remove" />
                      <input type="hidden" name="id" value={i.id} />
                      <button disabled={pending} className="py-2 text-sm font-bold text-blue">
                        Remove
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
              <details className="border-t border-line pt-3 text-sm">
                <summary className="cursor-pointer font-bold text-red-700">Clear my list</summary>
                <form action={action} className="mt-3 space-y-3">
                  <input type="hidden" name="operation" value="clear" />
                  <label className="flex items-start gap-2">
                    <input type="checkbox" required name="confirm" value="clear" className="mt-1" />
                    Stop hiding every address on this list. Our profiles may become visible again.
                  </label>
                  <button disabled={pending} className="font-bold text-red-700">
                    Clear all entries
                  </button>
                </form>
              </details>
            </>
          )}
        </section>}
      </div>
    </>
  );
}
