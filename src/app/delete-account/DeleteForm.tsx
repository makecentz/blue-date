"use client";

import { useActionState, useState } from "react";
import { Field, btn, inputCls } from "@/components/ui";
import { confirmDeletion } from "./actions";

export function DeleteForm() {
  const [error, submit, pending] = useActionState(confirmDeletion, "");
  const [typed, setTyped] = useState("");
  return (
    <form action={submit} className="space-y-4">
      <Field label="Type DELETE to confirm">
        <input
          name="confirm"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          disabled={pending}
          className={inputCls}
        />
      </Field>
      <button
        disabled={pending || typed.trim().toUpperCase() !== "DELETE"}
        className={btn.primary + " w-full bg-red-700! shadow-none hover:bg-red-800!"}
      >
        {pending ? "Deleting…" : "Delete my account"}
      </button>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
    </form>
  );
}
