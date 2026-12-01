import Image from "next/image";

import logo from "@/app/icon.svg";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image src={logo} alt="y4" width={size} height={size} loading="eager" unoptimized />
  );
}

export function AccountBrand() {
  return (
    <div className="flex items-center gap-3 text-foreground">
      <BrandMark />
      <span className="text-[1.375rem] leading-none font-semibold tracking-tight">Account</span>
    </div>
  );
}
