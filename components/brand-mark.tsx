import Image from "next/image";

import logo from "@/app/icon.svg";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image src={logo} alt="y4" width={size} height={size} loading="eager" unoptimized />
  );
}

/** The logo's letters, oversized behind the sign-in sheet. Keep the paths in sync with app/icon.svg. */
export function BrandBackdrop() {
  return (
    <svg
      viewBox="8 15 49 34"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-52 w-full sm:inset-0 sm:h-full"
      aria-hidden="true"
    >
      <path className="fill-[#efecff] dark:fill-brand-foreground" d="M8 22h7.5l6 9.6 6-9.6H35L18 49h-7.5l7.2-11.4L8 22Z" />
      <path className="fill-brand dark:fill-brand-accent" d="M43 15h8L40 33h7v-8h7v8h3v7h-3v6h-7v-6H32v-7l11-18Z" />
    </svg>
  );
}
