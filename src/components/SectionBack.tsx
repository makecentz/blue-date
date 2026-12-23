"use client";
import { CaretLeftIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";

export function SectionBack() {
  const router = useRouter();
  return (
    <button aria-label="Back" onClick={() => {
      if (window.history.length > 1) router.back();
      else router.replace("/");
    }} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-navy">
      <CaretLeftIcon size={19} weight="bold" />
    </button>
  );
}
