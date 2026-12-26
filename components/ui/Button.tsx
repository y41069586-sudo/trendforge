import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

// Game buttons: chunky blocks with a hard bottom edge that sink when pressed
// (.btn-game / .btn-game-dark in globals.css).
const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[14px] font-display font-extrabold tracking-[-0.02em] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  primary: "btn-game bg-[linear-gradient(180deg,#b9ff70,#9cf242)] text-[#0a1404] hover:bg-[linear-gradient(180deg,#c4ff82,#a6ff4d)]",
  secondary: "btn-game-dark border-[1.5px] border-white/12 bg-[linear-gradient(180deg,#22272e,#191d23)] text-fg hover:border-white/25",
  ghost: "font-semibold text-muted transition-colors hover:text-fg",
  danger: "btn-game-dark border-[1.5px] border-danger/30 bg-danger/10 text-danger",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-10 px-5 text-sm",
  lg: "h-[52px] px-7 text-[15px]",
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
