"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Field, inputCls } from "@/components/ui";
import { useChange, panel, primary, secondary, quiet } from "@/app/(app)/plans/Schedule";
import type { HomepageCopy } from "@/lib/homepage-copy";
import { createClient } from "@/lib/supabase/client";
import { prepareProfilePhoto } from "@/lib/prepare-profile-photo";
import { publicPhoto } from "@/lib/profile-details";
import { checkRevenue, grantPromotion, homepageImageTicket, publish } from "./actions";

export function HomepageEditor({ copy }: { copy: HomepageCopy & { revision: number } }) {
  const [headline, setHeadline] = useState(copy.headline ?? "");
  const [intro, setIntro] = useState(copy.intro ?? "");
  const [announcement, setAnnouncement] = useState(copy.announcement ?? "");
  // undefined keeps the published picture, null goes back to the built-in ones.
  const [picture, setPicture] = useState<{ file: File; url: string } | null>();
  const [pictureError, setPictureError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const { save, pending, status } = useChange();
  const shown = picture ? picture.url : picture === undefined && copy.image ? publicPhoto(copy.image) : null;

  useEffect(() => () => {
    if (picture) URL.revokeObjectURL(picture.url);
  }, [picture]);

  async function choose(file: File) {
    setPreparing(true);
    setPictureError("");
    try {
      const clean = await prepareProfilePhoto(file, 20);
      setPicture({ file: clean, url: URL.createObjectURL(clean) });
    } catch {
      setPictureError("Choose a JPG, PNG or WebP picture up to 20 MB.");
    } finally {
      setPreparing(false);
    }
  }

  async function publishAll() {
    let image = picture === undefined ? copy.image : null;
    if (picture) {
      const failed = "The picture didn’t upload. Try again.";
      const ticket = await homepageImageTicket();
      if (!ticket) return failed;
      const { error } = await createClient()
        .storage.from("photos")
        .uploadToSignedUrl(ticket.path, ticket.token, picture.file, { contentType: picture.file.type });
      if (error) return failed;
      image = ticket.path;
    }
    return publish({ headline, intro, announcement, image }, copy.revision);
  }

  return (
    <form
      className={panel + " space-y-4"}
      onSubmit={(e) => {
        e.preventDefault();
        if (window.confirm("Publish these changes to the Blue Date homepage?")) {
          save(publishAll, "Homepage updated.", () => setPicture(undefined));
        }
      }}
    >
      <h2 className="text-xl font-extrabold tracking-tight">Homepage editor</h2>
      <p className="text-sm leading-6">
        Leave a field empty for the default text. An empty announcement hides the banner.
      </p>
      <Field label="Headline">
        <input
          className={inputCls}
          value={headline}
          maxLength={72}
          onChange={(e) => setHeadline(e.target.value)}
        />
      </Field>
      <Field label="Introduction">
        <textarea
          value={intro}
          className={inputCls}
          rows={3}
          maxLength={260}
          onChange={(e) => setIntro(e.target.value)}
        />
      </Field>
      <Field label="Announcement">
        <input
          value={announcement}
          className={inputCls}
          maxLength={128}
          onChange={(e) => setAnnouncement(e.target.value)}
        />
      </Field>
      <fieldset className="space-y-3">
        <legend className="mb-1.5 text-sm font-semibold text-navy">Picture below the app tour</legend>
        <div className="flex items-end gap-3">
          {[
            { name: "Computer", width: "min-w-0 flex-1", shape: "aspect-[1.02]" },
            { name: "Phone", width: "w-[32%] shrink-0", shape: "aspect-[1.22]" },
          ].map(({ name, width, shape }) => (
            <figure key={name} className={width}>
              <div className={"relative overflow-hidden rounded-2xl bg-ice " + shape}>
                <Image
                  src={shown ?? "/after-work.webp"}
                  alt={name + " preview"}
                  fill
                  unoptimized
                  className="object-cover object-[51%_34%]"
                />
              </div>
              <figcaption className="mt-1 text-xs text-steel">{name}</figcaption>
            </figure>
          ))}
        </div>
        <p className="text-xs leading-5 text-steel">
          {shown
            ? "The edges are cropped to fit, so keep faces near the middle."
            : "This is the built-in picture. Upload your own to replace it on phones and computers."}{" "}
          JPG, PNG or WebP, up to 20 MB.
        </p>
        <div className="flex flex-wrap gap-2">
          <label className={secondary + " cursor-pointer focus-within:ring-2 focus-within:ring-blue"}>
            {preparing ? "Preparing…" : shown ? "Change picture" : "Upload picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={pending || preparing}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void choose(file);
              }}
            />
          </label>
          {shown && (
            <button type="button" className={quiet} disabled={pending || preparing} onClick={() => setPicture(null)}>
              Use built-in picture
            </button>
          )}
        </div>
        {pictureError && <p role="alert" className="text-sm font-semibold text-red-600">{pictureError}</p>}
      </fieldset>
      <div className="rounded-2xl bg-mist p-4 [overflow-wrap:anywhere]">
        <p className="mb-3 text-xs font-bold tracking-wide text-steel uppercase">Text preview</p>
        {announcement.trim() && (
          <p className="mb-3 rounded-xl bg-ice px-3 py-2 text-sm font-bold text-blue">{announcement}</p>
        )}
        <h3 className="text-2xl font-extrabold tracking-tight">
          {headline.trim() || "Find love on your schedule."}
        </h3>
        <p className="mt-2 text-sm leading-6">
          {intro.trim() ||
            "Meet singles who get shift work. Find people in the trades, see when you’re both free, and make time for a real date."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={primary} disabled={pending || preparing}>
          {pending ? "Publishing…" : "Publish changes"}
        </button>
        <button
          type="button"
          className={quiet}
          disabled={pending}
          onClick={() => {
            setHeadline("");
            setIntro("");
            setAnnouncement("");
            setPicture(null);
          }}
        >
          Preview defaults
        </button>
      </div>
      {status}
    </form>
  );
}

export function PromotionForm({
  member,
  opted,
}: {
  member: { id: string; display_name: string };
  opted: boolean;
}) {
  const { pending, status, save } = useChange();
  const [choice, setChoice] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  return (
    <form
      className="space-y-4 border-t border-line pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const feature = choice === "feature";
        if (
          done ||
          pending ||
          !choice ||
          !window.confirm(
            "Award " +
              member.display_name +
              " " +
              (feature ? "a one-hour Discover feature" : choice + " promotional coins") +
              "? This will be logged.",
          )
        )
          return;
        const requestId = crypto.randomUUID();
        save(
          () =>
            grantPromotion(
              member.id,
              feature ? "feature" : "coins",
              feature ? 0 : Number(choice),
              note,
              requestId,
            ),
          "Promotion recorded.",
          () => setDone(true),
        );
      }}
    >
      <p className="font-extrabold [overflow-wrap:anywhere]">
        {member.display_name}
        <span className="mt-1 block text-xs font-medium text-steel">{member.id}</span>
      </p>
      {!done && (
        <>
          <Field
            label="Promotion"
            hint={
              opted
                ? "Featured placement requires a week between awards and no active boost or incognito mode."
                : "This member hasn’t opted in to featured placement."
            }
          >
            <select className={inputCls} required value={choice} onChange={(e) => setChoice(e.target.value)}>
              <option value="">Choose a promotion</option>
              {[1, 5, 10, 25].map((amount) => (
                <option key={amount} value={amount}>
                  {amount} promotional {amount === 1 ? "coin" : "coins"}
                </option>
              ))}
              {opted && <option value="feature">Feature in Discover for one hour</option>}
            </select>
          </Field>
          <Field label="Reason for the audit log" hint="8–160 characters. Omit private member information.">
            <textarea
              rows={2}
              className={inputCls}
              required
              minLength={8}
              maxLength={160}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
          <button className={primary} disabled={pending || note.trim().length < 8 || !choice}>
            {pending ? "Recording…" : "Review award"}
          </button>
        </>
      )}
      {status}
    </form>
  );
}

const usd = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function MoneyCheck() {
  const { pending, save, status } = useChange();
  const [report, setReport] = useState<Awaited<ReturnType<typeof checkRevenue>>>(null);
  return (
    <section className={panel + " space-y-3"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold tracking-tight">Stripe receipt check</h2>
        <button
          disabled={pending}
          className={secondary}
          onClick={() => {
            setReport(null);
            save(async () => {
              const data = await checkRevenue();
              setReport(data);
              return data ? null : "Couldn’t read Stripe receipts. Check the connection.";
            }, "");
          }}
        >
          {pending ? "Checking receipts…" : "Check last 30 days"}
        </button>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-steel">
        Checks up to 25 recent Blue Date receipts in the coin ledger. Only verified USD receipts contribute to
        these gross amounts. Refund amounts are cumulative for these receipts. Stripe fees are separate.
      </p>
      {report && (
        <div role="status" className="rounded-2xl bg-mist p-4">
          <p className="font-bold">
            {report.checked} of {report.total} receipts verified
            {report.total > report.checked ? " · Partial coverage" : ""}
          </p>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            {[
              ["Subscriptions", report.subscriptions],
              ["Coin packs", report.coins],
              ["Verified total", report.subscriptions + report.coins],
            ].map(([title, n]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd className="mt-1 text-xl font-extrabold">{usd(Number(n))}</dd>
              </div>
            ))}
          </dl>
          {report.refunded !== null ? (
            <p className="mt-3 text-sm">
              Refunds on verified receipts <b>{usd(report.refunded)}</b> · After refunds{" "}
              <b>{usd(report.subscriptions + report.coins - report.refunded)}</b>
            </p>
          ) : (
            <p className="mt-3 text-sm">Refund data unavailable.</p>
          )}
          {report.links.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-bold text-blue">
                Open verified receipts in Stripe
              </summary>
              <ul className="mt-2 divide-y divide-line">
                {report.links.map((r, i) => (
                  <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={i}>
                    <a
                      className="font-bold text-blue hover:underline"
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {r.type} · {r.url.slice(-7)}
                    </a>
                    <span className="tabular-nums">
                      {usd(r.gross)}
                      {r.refunded !== null && r.refunded > 0 && " · " + usd(r.refunded) + " refunded"}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {status}
    </section>
  );
}
