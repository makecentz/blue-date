"use client";

import Link from "next/link";
import { useState } from "react";
import { BookmarkSimpleIcon, CardsIcon, SealCheckIcon } from "@phosphor-icons/react";
import { Favorite } from "@/components/Favorite";
import { Photo } from "@/components/ui";
import { softPanel } from "../account/MemberUI";

type Saved = {
  id: string;
  name: string;
  age: number;
  photo?: string;
  verified: boolean;
  caption: string;
};

export function FavoriteGallery({ people }: { people: Saved[] }) {
  const [removed, setRemoved] = useState<string[]>([]);
  const visible = people.filter((p) => !removed.includes(p.id));
  return (
    <>
      {visible.length === 0 ? (
        <div className={softPanel + " p-8 text-center"}>
          <span className="bg-blue-gradient mx-auto grid size-16 place-items-center rounded-full text-white shadow-card">
            <BookmarkSimpleIcon size={28} weight="duotone" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold">No favorites yet</h2>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-steel">
            Tap the bookmark on a profile to save it here for later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
          {visible.map(({ id, name, age, photo, verified, caption }) => (
            <article key={id} className="relative overflow-hidden rounded-[22px] shadow-card">
              <Link href={"/profile/" + id} prefetch={false} className="block aspect-[.72] focus-visible:outline-offset-[-4px]">
                <Photo name={name} src={photo} className="size-full" />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#031232] via-[#041432]/65 to-transparent p-3 pt-16 text-white">
                  <h2 className="text-lg leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
                    {name}, {age}{" "}
                    {verified && <SealCheckIcon aria-label="ID verified" weight="fill" size={18} className="inline align-[-2px] text-sky-300" />}
                  </h2>
                  <p className="mt-1 text-xs font-semibold">{caption}</p>
                </div>
              </Link>
              <div className="absolute top-2 right-2">
                <Favorite id={id} initial onRemove={() => setRemoved((old) => [...old, id])} />
              </div>
            </article>
          ))}
        </div>
      )}
      <Link href="/discover" className="mx-auto flex min-h-[54px] w-full max-w-md items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-extrabold hover:bg-ice">
        Explore more profiles <CardsIcon size={19} weight="bold" />
      </Link>
    </>
  );
}
