import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn("size-7", className)}>
      <defs>
        <linearGradient id="tf-mark" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A6FF4D" />
          <stop offset="1" stopColor="#3DF2C9" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="8.5" fill="rgb(166 255 77 / 0.06)" stroke="url(#tf-mark)" strokeOpacity="0.55" />
      <path d="M7.5 21.5 12.5 16.5 16.5 19.5 22 13.5" stroke="url(#tf-mark)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 7.2c.5 2.9 1.2 3.6 4.1 4.1-2.9.5-3.6 1.2-4.1 4.1-.5-2.9-1.2-3.6-4.1-4.1 2.9-.5 3.6-1.2 4.1-4.1Z" fill="#A6FF4D" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Trendforge Startseite">
      <LogoMark className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:rotate-[-8deg]" />
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-fg">trendforge</span>
    </Link>
  );
}
