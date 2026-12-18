import { startIdVerification } from "@/app/verify/actions";
import { ShieldIcon, btn } from "./ui";

export function VerifyIdButton({ variant = "primary", className = "" }: { variant?: keyof typeof btn; className?: string }) {
  return (
    <form action={startIdVerification} className={className}>
      <button className={`${btn[variant]} w-full`}>
        <ShieldIcon className="size-5" /> Verify my ID
      </button>
    </form>
  );
}
