import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function Logo({ light = false, className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`}>
      <span className={`grid size-9 place-items-center rounded-xl ${light ? "bg-white text-blue" : "bg-blue-gradient text-white"} shadow-soft`}>
        <HeartIcon className="size-5" />
      </span>
      <span className={`text-xl ${light ? "text-white" : "text-ink"}`}>
        Blue<span className={light ? "text-sky" : "text-blue"}>Date</span>
      </span>
    </Link>
  );
}

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-bold transition active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none";
export const btn = {
  primary: `${btnBase} bg-blue text-white shadow-[0_10px_24px_-10px_rgb(30_94_255/0.8)] hover:bg-blue-600`,
  outline: `${btnBase} border-2 border-blue text-blue bg-white hover:bg-ice`,
  white: `${btnBase} bg-white text-blue hover:bg-ice`,
  ghost: `${btnBase} text-blue hover:bg-ice`,
  glass: `${btnBase} bg-white/15 text-white backdrop-blur border border-white/30 hover:bg-white/25`,
};

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: keyof typeof btn }) {
  return <button {...props} className={`${btn[variant]} ${className}`} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[var(--radius-card)] bg-white shadow-card ${className}`}>{children}</div>;
}

export function Chip({ children, active = false, className = "" }: { children: ReactNode; active?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${
        active ? "bg-blue text-white" : "bg-ice text-navy"
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-navy">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-steel">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-2xl border border-line bg-white px-4 py-3.5 text-[15px] outline-none transition placeholder:text-steel/70 focus:border-blue focus:ring-4 focus:ring-blue/15";

/** A member photo, or a blue gradient with initials when there is none. */
export function Photo({
  src,
  name,
  className = "",
  blur = false,
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
  blur?: boolean;
}) {
  const initials = (name ?? "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={`relative overflow-hidden bg-blue-gradient ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={blur ? "Hidden member" : (name ?? "Member")} className={`size-full object-cover ${blur ? "blur-face" : ""}`} />
      ) : (
        <div className={`grid size-full place-items-center text-3xl font-extrabold text-white/90 ${blur ? "blur-face" : ""}`}>
          {blur ? "" : initials}
        </div>
      )}
    </div>
  );
}

export function VerifiedBadge({ trade = false }: { trade?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky/90 px-2 py-0.5 text-[11px] font-bold text-white">
      <CheckIcon className="size-3" /> {trade ? "Trade Verified" : "ID Verified"}
    </span>
  );
}

export function CoinIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#ffb020" />
      <circle cx="12" cy="12" r="7" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".7" />
      <path d="M12 8.5l1.1 2.3 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z" fill="#fff" />
    </svg>
  );
}

type IconProps = { className?: string };
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const HeartIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <path d="M12 21c-.4 0-.8-.1-1.1-.4C6.1 16.4 3 13.6 3 9.6 3 6.9 5.1 5 7.6 5c1.8 0 3.3.9 4.4 2.3C13.1 5.9 14.6 5 16.4 5 18.9 5 21 6.9 21 9.6c0 4-3.1 6.8-7.9 11-.3.3-.7.4-1.1.4z" />
  </svg>
);
export const CheckIcon = ({ className = "size-5" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={3} aria-hidden><path d="M5 12l5 5L20 7" /></svg>
);
export const XIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2.5} aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const StarIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg>
);
export const EyeIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
);
export const ChatIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1121 12z" /></svg>
);
export const CompassIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></svg>
);
export const UserIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);
export const BoltIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
);
export const UndoIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2.5} aria-hidden><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></svg>
);
export const ShieldIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
);
export const HardHatIcon = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><path d="M2 18.5h20M4.5 18.5c0-4.6 3.4-8.5 7.5-8.5s7.5 3.9 7.5 8.5M9.5 10.4V7.5h5v2.9M12 7.5v3" /></svg>
);
export const MapPinIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
);
export const ClockIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const ChevronLeft = ({ className = "size-6" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} {...stroke} strokeWidth={2.5} aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
);
export const SendIcon = ({ className = "size-5" }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M3 20l18-8L3 4l2 7 9 1-9 1z" /></svg>
);
