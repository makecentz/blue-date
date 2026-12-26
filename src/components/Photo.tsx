"use client";

import { useState } from "react";

type PhotoProps = {
  src?: string | null;
  name?: string | null;
  className?: string;
  blur?: boolean;
};

export function Photo({ src, name, className = "", blur }: PhotoProps) {
  return (
    <div className={`relative overflow-hidden bg-blue-gradient ${className}`}>
      <PhotoContent key={src} src={src} name={name} blur={blur} />
    </div>
  );
}

function PhotoContent({ src, name, blur }: PhotoProps) {
  const [failed, setFailed] = useState(false);
  const label = blur ? "Hidden member" : name?.trim() || "Member";

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={label}
        className={`size-full object-cover ${blur ? "blur-face" : ""}`}
        onError={() => setFailed(true)}
        ref={(image) => {
          // Cached errors can occur before React attaches the error handler.
          if (image?.complete && !image.naturalWidth) setFailed(true);
        }}
      />
    );
  }

  const initials = name?.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("").toUpperCase();
  return (
    <div role="img" aria-label={label} className="grid size-full place-items-center [container-type:inline-size]">
      {!blur && <span className="text-[clamp(12px,34cqi,72px)] leading-none font-extrabold tracking-tight text-white">{initials || "?"}</span>}
    </div>
  );
}
