"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowDownIcon, ArrowRightIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon, CheckIcon,
  HardHatIcon, PauseIcon, PlayIcon, PlusIcon, XIcon,
} from "@phosphor-icons/react";
import { SiteHeader } from "@/components/SiteHeader";
import { PhoneScreen, profileCount, screens } from "./PhoneScreen";
import heart from "./glass-heart.png";
import s from "./showcase.module.css";

const stores = [
  { label: "App Store", href: "#", image: "/brand/app-store.svg", width: 120, height: 40 },
  { label: "Google Play", href: "#", image: "/brand/google-play.png", width: 646, height: 250 },
];

function StoreLinks() {
  const [notice, setNotice] = useState("");
  return (
    <div className={s.stores}>
      <p role="status">{notice || "Coming soon on mobile"}</p>
      <div>
        {stores.map(({ label, href, image, width, height }) => (
          <a key={label} href={href} aria-label={label + (href === "#" ? " · Coming soon" : "")}
            onClick={(event) => {
              if (href !== "#") return;
              event.preventDefault();
              setNotice(label + " coming soon. Join online today.");
            }}>
            <Image src={image} width={width} height={height} alt={label} loading="eager" unoptimized />
          </a>
        ))}
      </div>
    </div>
  );
}

const slideTime = 8500;
const wrap = (value: number) => (value + screens.length) % screens.length;

export function AppShowcase({ headline, intro }: { headline: string | null; intro: string | null }) {
  const [index, setIndex] = useState(0);
  const [person, setPerson] = useState(0);
  const [tip, setTip] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [lessMotion, setLessMotion] = useState<boolean | null>(null);
  const [optIn, setOptIn] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const screen = screens[index];
  const stopped = paused || (lessMotion === true && !optIn);
  const playing = visible && lessMotion !== null && !stopped && !hover && tip === null && !menu;

  useEffect(() => {
    const node = stage.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => {
      setLessMotion(motion.matches);
      setOptIn(false);
    };
    updateMotion();
    motion.addEventListener("change", updateMotion);
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.3;
      updateVisibility();
    }, { threshold: [0, 0.3] });
    observer.observe(node);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex(i => wrap(i + 1)), slideTime);
    return () => clearTimeout(timer);
  }, [playing, index]);

  useEffect(() => {
    if (!menu && tip === null) return;
    function dismiss(event: Event) {
      if (!(event.target instanceof Element)) return;
      if (!picker.current?.contains(event.target)) setMenu(false);
      if (!event.target.closest("[data-tour-tip]")) setTip(null);
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menu) picker.current?.querySelector("button")?.focus();
      setMenu(false);
      setTip(null);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, tip]);

  function select(next: number) {
    // The focused action will unmount with its screen. Keep keyboard users inside the tour.
    const active = document.activeElement;
    if (index !== wrap(next) && active?.closest("[data-screen]") && stage.current?.contains(active)) {
      stage.current.focus({ preventScroll: true });
    }
    setIndex(wrap(next));
    setPaused(true);
    setMenu(false);
    setTip(null);
  }
  function horizontalDrag(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return 0;
    const dx = event.clientX - start.x;
    return Math.abs(dx) >= Math.abs(event.clientY - start.y) * 1.4 ? dx : 0;
  }
  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    if (index !== 0 || swipe.current?.id !== event.pointerId) return;
    const dx = horizontalDrag(event);
    // Move just the card, without re-rendering the page on every pointer event.
    event.currentTarget.style.setProperty("--drag", String(Math.max(-1, Math.min(dx / 140, 1))));
    event.currentTarget.dataset.choice = Math.abs(dx) < 35 ? "" : dx > 0 ? "like" : "pass";
  }
  function clearSwipe(event: PointerEvent<HTMLDivElement>) {
    if (swipe.current?.id !== event.pointerId) return;
    swipe.current = null;
    event.currentTarget.style.removeProperty("--drag");
    delete event.currentTarget.dataset.choice;
  }
  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const dx = horizontalDrag(event);
    clearSwipe(event);
    if (Math.abs(dx) < 35) return;
    if (index === 0 && dx < 0) pass();
    else select(index + (index === 0 || dx < 0 ? 1 : -1));
  }
  function pass() {
    setPerson(current => (current + 1) % profileCount);
    select(0);
  }

  const appMenu = (
    <div className={s.picker} ref={picker}>
      <button aria-expanded={menu} aria-controls="tour-options" onClick={() => setMenu(!menu)}>
        App tour <CaretDownIcon size={14} weight="bold" />
      </button>
      <div className={s.options} id="tour-options" hidden={!menu}>
        {screens.map(({ label, icon: Icon }, i) => (
          <button key={label} onClick={() => {
            select(i);
            stage.current?.focus({ preventScroll: true });
            stage.current?.scrollIntoView({ block: "nearest", behavior: lessMotion ? "instant" : "smooth" });
          }}>
            <Icon weight="duotone" />{label}
            {index === i && <CheckIcon weight="bold" />}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className={s.hero} onClickCapture={(e) => {
      const link = e.target instanceof Element && e.target.closest("a");
      if (link) link.closest<HTMLElement>("[popover]")?.hidePopover?.();
    }}>
      <div className={s.nav}><SiteHeader tour={appMenu} /></div>
      <div className={s.layout} id="main">
        <div className={s.copy}>
          <div className={s.eyebrow}><HardHatIcon weight="duotone" size={19} /> Dating for the trades</div>
          <h1 className={headline ? s.custom : undefined}>
            {headline || <>Find love on <span>your schedule.<svg viewBox="0 0 468 24" fill="none" preserveAspectRatio="none" aria-hidden>
              <path d="M1 19C65 3 318 -11 465 15C473 19 460 20 454 19C287 4 115 12 6 23Q-2 24 1 19Z" fill="currentColor" />
            </svg></span></>}
          </h1>
          <p>{intro || "Meet singles who get shift work. Find people in the trades, see when you’re both free, and make time for a real date."}</p>
          <div className={s.ctas}>
            <Link href="/login?mode=signup" className={s.primary}>Join for free <span><ArrowRightIcon size={19} weight="bold" /></span></Link>
            <a href="#how" className={s.secondary}>How it works <ArrowDownIcon size={17} weight="bold" /></a>
          </div>
          <StoreLinks />
        </div>

        <div id="app-tour" className={s.tour} data-paused={stopped} role="region" aria-label="Blue Date app preview"
          aria-roledescription="carousel" tabIndex={0} ref={stage}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            select(index + (e.key === "ArrowRight" ? 1 : -1));
          }}
          onFocusCapture={(e) => {
            if (e.target.matches(":focus-visible")) setPaused(true);
          }}>
          <div className={s.scene} data-preview={index}>
            <div className={s.orbits} aria-hidden><i /><i /><i /></div>
            <Image className={s.heart} src={heart} alt="" sizes="132px" draggable={false} />
            <Image className={s.smallHeart} src={heart} alt="" sizes="74px" draggable={false} />
            <svg aria-hidden viewBox="0 0 60 60" className={s.spark}>
              <path d="M26 1Q27 26 51 27Q28 28 26 56Q24 28 1 27Q24 26 26 1M48 0Q49 10 59 11Q49 12 48 23Q47 12 37 11Q47 10 48 0" fill="currentColor" />
            </svg>
            <div className={s.device}
              onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }}
              onPointerLeave={() => setHover(false)}
              onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
                setPaused(true);
                swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={moveSwipe} onPointerUp={finishSwipe} onLostPointerCapture={clearSwipe} onPointerCancel={clearSwipe}>
              <PhoneScreen index={index} person={person} go={select} pass={pass} />
            </div>
            {screen.tips.map(({ icon: Icon, title, subtitle, detail }, i) => (
              <div data-tour-tip="" className={s.tip} data-side={i} key={i}>
                <button aria-expanded={tip === i} aria-controls={"hint-" + i} onClick={() => setTip(tip === i ? null : i)}>
                  <span className={s.tipIcon}><Icon weight={i ? "duotone" : "fill"} /></span>
                  <span className={s.tipCopy} key={title}>{title}{subtitle && <small>{subtitle}</small>}</span>
                  {tip === i ? <XIcon weight="bold" /> : <PlusIcon weight="bold" />}
                </button>
                <p id={"hint-" + i} hidden={tip !== i}><strong>{title}</strong>{detail}</p>
              </div>
            ))}
          </div>
          <div className={s.controls}>
            <button onClick={() => select(index - 1)} aria-label="Previous app screen"><CaretLeftIcon weight="bold" /></button>
            <div className={s.steps}>
              {screens.map(({label}, i) => <button key={label} title={label} aria-label={"Preview " + label} aria-current={index === i ? "step" : undefined}
                onClick={() => select(i)}>
                <span>{playing && i === index && <i style={{ animationDuration: slideTime + "ms" }} />}</span>
              </button>)}
            </div>
            <button onClick={() => select(index + 1)} aria-label="Next app screen"><CaretRightIcon weight="bold" /></button>
            <button className={s.pause} aria-label={stopped ? "Play app tour" : "Pause app tour"}
              onClick={() => { setPaused(!stopped); setOptIn(true); setTip(null); }}>
              {stopped ? <PlayIcon weight="fill" /> : <PauseIcon weight="fill" />}
            </button>
            <span className="sr-only" aria-live={playing ? "off" : "polite"}>{index + 1} of {screens.length}. {screen.label} demo.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
