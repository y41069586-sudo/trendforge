import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.01em] transition-[transform,opacity,box-shadow,background-color] duration-200 ease-[var(--ease-out-expo)] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.55),0_10px_32px_-10px_rgb(166_255_77/0.7)] hover:-translate-y-0.5 hover:bg-[#b4ff66] hover:shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.55),0_14px_40px_-8px_rgb(166_255_77/0.8)]",
  secondary: "border border-white/12 bg-white/[0.06] text-fg backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.09]",
  ghost: "text-muted hover:text-fg",
  danger: "border border-danger/30 bg-danger/10 text-danger shadow-[inset_0_-3px_0_rgb(0_0_0/0.3)] hover:-translate-y-0.5",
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
  if (href.startsWith("#"))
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
