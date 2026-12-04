import Image from "next/image";

import logo from "@/app/icon.svg";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image src={logo} alt="y4" width={size} height={size} loading="eager" unoptimized />
  );
}

export function AccountBrand() {
  return (
    <div className="flex items-center gap-2 text-foreground">
      <BrandMark size={32} />
      <span className="text-lg leading-none font-semibold tracking-tight">Account</span>
    </div>
  );
}
