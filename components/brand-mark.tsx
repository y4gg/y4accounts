import Image from "next/image";

import logo from "@/app/icon.svg";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image src={logo} alt="y4" width={size} height={size} loading="eager" unoptimized />
  );
}
