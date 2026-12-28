"use client";
import { useActionState } from "react";
import { Button, Field, inputCls } from "@/components/ui";
import { applyAsCreator } from "./actions";

export function CreatorForm() {
  const [state, action, pending] = useActionState(applyAsCreator, null);
  if (state?.ok) return <p role="status" className="pop-in rounded-3xl bg-ice p-6 text-center font-bold text-blue">{state.message}</p>;
  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name"><input name="name" autoComplete="name" required className={inputCls} /></Field>
        <Field label="Email"><input name="email" type="email" autoComplete="email" required className={inputCls} /></Field>
        <Field label="Main platform">
          <select name="platform" className={inputCls}>
            <option>TikTok</option><option>Instagram</option><option>YouTube</option><option>Facebook</option><option>Podcast</option><option>Other</option>
          </select>
        </Field>
        <Field label="Handle or link"><input name="handle" required className={inputCls} placeholder="@yourname" /></Field>
      </div>
      <Field label="Followers (about)"><input name="followers" className={inputCls} placeholder="25K" /></Field>
      <Field label="Anything else?"><textarea name="message" className={`${inputCls} min-h-24`} /></Field>
      {state && !state.ok && <p role="alert" className="text-sm font-semibold text-red-600">{state.message}</p>}
      <Button className="w-full" disabled={pending}>{pending ? "Sending…" : "Apply to partner"}</Button>
    </form>
  );
}
