"use client";
import Image from "next/image";

export default function Logo() {
  return (
    <Image
      src="/logo.png"
      alt="يلا شوت - Yallah Soot"
      width={120}
      height={40}
      priority
      quality={90}
      style={{ objectFit: "contain", height: "36px", width: "auto" }}
    />
  );
}
