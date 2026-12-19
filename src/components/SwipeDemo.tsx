"use client";
import { useState } from "react";
import { CheckIcon, HardHatIcon, HeartIcon, MapPinIcon, StarIcon, XIcon } from "./ui";

const SAMPLES = [
  { name: "Marcus", age: 34, trade: "Electrician, IBEW", city: "Atlanta, GA", line: "Up at 5, home by 6. Sundays are for family dinner.", hue: "from-[#2f74ff] to-[#0b2a66]" },
  { name: "Andre", age: 31, trade: "HVAC technician", city: "Houston, TX", line: "I keep folks cool in July. Looking for my person.", hue: "from-[#4fa8ff] to-[#174ad1]" },
  { name: "Tyrell", age: 38, trade: "Firefighter", city: "Charlotte, NC", line: "24 on, 48 off. Raised by my grandma, so I cook.", hue: "from-[#1e5eff] to-[#0a1b3d]" },
  { name: "Luis", age: 29, trade: "Welder", city: "Phoenix, AZ", line: "Trade school grad. Building a house and a future.", hue: "from-[#6fb6ff] to-[#1e5eff]" },
];

export function SwipeDemo() {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<null | "left" | "right" | "up">(null);
  const [liked, setLiked] = useState(0);

  const act = (dir: "left" | "right" | "up") => {
    if (leaving) return;
    setLeaving(dir);
    if (dir !== "left") setLiked((n) => n + 1);
    setTimeout(() => {
      setIndex((i) => (i + 1) % SAMPLES.length);
      setLeaving(null);
    }, 320);
  };

  const current = SAMPLES[index];
  const next = SAMPLES[(index + 1) % SAMPLES.length];
  const transform =
    leaving === "left" ? "translateX(-130%) rotate(-18deg)" : leaving === "right" ? "translateX(130%) rotate(18deg)" : leaving === "up" ? "translateY(-130%)" : "none";

  return (
    <div className="relative mx-auto w-[300px] select-none">
      <div className="relative h-[420px]">
        <DemoCard p={next} className="scale-95 opacity-70" />
        <div className="absolute inset-0 transition-transform duration-300 ease-out" style={{ transform }}>
          <DemoCard p={current} />
          {leaving === "right" && <Stamp text="LIKE" className="left-5 rotate-[-12deg] border-sky text-sky" />}
          {leaving === "left" && <Stamp text="PASS" className="right-5 rotate-[12deg] border-white text-white" />}
          {leaving === "up" && <Stamp text="SUPER" className="left-1/2 -translate-x-1/2 border-amber text-amber" />}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-4">
        <RoundBtn label="Pass" onClick={() => act("left")} className="size-14 bg-white text-steel"><XIcon /></RoundBtn>
        <RoundBtn label="Super like" onClick={() => act("up")} className="size-12 bg-white text-amber"><StarIcon className="size-5" /></RoundBtn>
        <RoundBtn label="Like" onClick={() => act("right")} className="size-16 bg-blue text-white"><HeartIcon className="size-7" /></RoundBtn>
      </div>
      <p className="mt-3 text-center text-xs font-medium text-white/70">
        Try it. Example profiles · {liked} liked
      </p>
    </div>
  );
}

function DemoCard({ p, className = "" }: { p: (typeof SAMPLES)[number]; className?: string }) {
  return (
    <div className={`absolute inset-0 overflow-hidden rounded-[2rem] bg-gradient-to-br ${p.hue} shadow-card transition ${className}`}>
      <div className="absolute inset-0 grid place-items-center">
        <HardHatIcon className="size-36 text-white/15" />
      </div>
      <span className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-blue">
        <CheckIcon className="size-3" /> Trade Verified
      </span>
      <div className="bg-photo-fade absolute inset-x-0 bottom-0 p-5 pt-24 text-white">
        <p className="text-2xl font-extrabold">
          {p.name}, {p.age}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-sky">
          <HardHatIcon className="size-4" /> {p.trade}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-white/75">
          <MapPinIcon className="size-3.5" /> {p.city}
        </p>
        <p className="mt-3 text-sm leading-snug text-white/90">&ldquo;{p.line}&rdquo;</p>
      </div>
    </div>
  );
}

function Stamp({ text, className }: { text: string; className: string }) {
  return <span className={`absolute top-8 rounded-xl border-4 px-3 py-1 text-2xl font-black tracking-widest ${className}`}>{text}</span>;
}

function RoundBtn({ label, onClick, className, children }: { label: string; onClick: () => void; className: string; children: React.ReactNode }) {
  return (
    <button aria-label={label} onClick={onClick} className={`grid place-items-center rounded-full shadow-card transition hover:scale-105 active:scale-90 ${className}`}>
      {children}
    </button>
  );
}
