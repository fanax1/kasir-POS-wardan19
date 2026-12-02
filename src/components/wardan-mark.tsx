import Image from "next/image";
import { cn } from "@/lib/utils";

export function WardanMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-full border border-night-rule bg-[#fbf3e4] shadow-sm",
        className
      )}
    >
      <Image
        src="/logo-wardan.jpg"
        alt="Logo Wardan Warkop Andalan"
        fill
        sizes="64px"
        priority
        className="scale-[1.04] object-cover object-center"
      />
    </span>
  );
}
