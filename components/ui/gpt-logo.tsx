import Image from "next/image";
import { apiUrl } from "@/lib/utils";

interface GPTLogoProps {
  size?: number;
  className?: string;
}

export function GPTLogo({ size = 36, className }: GPTLogoProps) {
  return (
    <Image
      src={apiUrl("/icon.svg")}
      width={size}
      height={size}
      alt=""
      unoptimized
      loading="eager"
      className={className}
    />
  );
}
