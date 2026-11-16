import Link from "next/link";
import type { ComponentProps } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-semibold whitespace-nowrap " +
  "transition-[transform,background-color,border-color,color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] " +
  "active:scale-[0.97] motion-reduce:active:scale-100 disabled:opacity-60 disabled:active:scale-100";

const variants = {
  primary: "bg-teal text-parchment hover:bg-teal-panel",
  lagoon: "bg-lagoon text-paper hover:bg-[#0b6a74]",
  light: "bg-paper text-teal hover:bg-parchment-soft",
  // The main call to action: yellow, with a teal edge and a hard teal shadow like a pressed stamp.
  highlight: "border border-teal bg-yellow text-teal shadow-[0_3px_0_0_var(--teal)] hover:bg-[#fff09a]",
  outline: "border border-teal/30 text-teal hover:border-teal",
  outlineDark: "border border-parchment/35 text-parchment hover:border-parchment",
};

type Variant = keyof typeof variants;

export const buttonClass = (variant: Variant = "primary", extra = "") => `${base} ${variants[variant]} ${extra}`;

export function ButtonLink({ variant, className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

export function Button({ variant, className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}
