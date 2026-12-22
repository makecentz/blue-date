"use client";

import { useFormStatus } from "react-dom";
import { btn } from "@/components/ui";

export function CheckoutButton({ label, variant }: { label: string; variant: keyof typeof btn }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={btn[variant] + " w-full !px-3 text-center"}>
      {pending ? "Opening Stripe…" : label}
    </button>
  );
}
