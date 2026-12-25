import Image from "next/image";
import type { ReactNode } from "react";
import photos from "../home/date-ideas.png";

export function DateCover({ idea, children, className = "" }: { idea: string; children: ReactNode; className?: string }) {
  const position = /coffee|brunch|café|cafe|tea\b|lunch|breakfast/i.test(idea) ? "top-0 right-0"
    : /walk|river|skyline|trail|outdoors|park|tour/i.test(idea) ? "bottom-0 right-0"
      : "bottom-0 left-0";
  return (
    <div className={"relative isolate overflow-hidden rounded-[22px] bg-[#0c2550] text-white " + className}>
      <div className="absolute inset-x-0 top-1/2 -z-20 aspect-square -translate-y-1/2">
        <Image src={photos} alt="" className={"absolute w-[201%] max-w-none " + position}
          sizes="(min-width: 900px) 1100px, 180vw" />
      </div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#021438e8] via-[#04133230] to-[#111c380c]" />
      {children}
    </div>
  );
}
