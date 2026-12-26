import type { ReactNode } from "react";
import { Logo } from "./ui";

// Keep the utility pages visually related to the public site without showing
// signup prompts or exposing any staff-only navigation on the public header.
export function Workspace({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="bd-workspace min-h-dvh text-ink">
      <header className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-[32px] border border-white bg-white/95 px-5 py-2.5 text-sm font-bold text-blue shadow-card sm:px-8">
        <Logo />
        {actions && <div className="flex flex-wrap items-center gap-x-5 gap-y-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}
