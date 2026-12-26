import Image from "next/image";
import { SparkleIcon } from "@phosphor-icons/react/ssr";
import heart from "@/components/home/glass-heart.png";
import s from "./public-pages.module.css";

export function PublicArt() {
  return (
    <div className={s.art} aria-hidden="true">
      <Image src={heart} loading="eager" alt="" sizes="(min-width: 768px) 175px, 1px" />
      <SparkleIcon weight="fill" />
      <SparkleIcon weight="fill" />
    </div>
  );
}
