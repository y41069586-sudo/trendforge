import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

// Shared buttons inherit the neutral UI typography and Risebrick accent.
const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-sans font-semibold tracking-[-0.015em] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  primary: "btn-game bg-accent text-[#0a1404] hover:bg-[#b7ff72]",
  secondary: "btn-game-dark border border-white/12 bg-[#191c20] text-fg hover:bg-[#22262b] hover:border-white/25",
  ghost: "font-semibold text-muted transition-colors hover:text-fg",
  danger: "btn-game-dark border border-danger/30 bg-danger/10 text-danger",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-6 text-[14px]",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={cn(base, "isolate", variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  href,
  ...props
}: CommonProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const cls = cn(base, "isolate", variants[variant], sizes[size], className);
  // In-page anchors stay plain links: Next's <Link> jumps to the hash
  // instantly, which skips Lenis and CSS smooth scrolling.
  // Files behind /api must not be prefetched.
  if (href.startsWith("#") || href.startsWith("/api/"))
    return (
      <a href={href} className={cls} {...props}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={cls} {...props}>
      {children}
    </Link>
  );
}
