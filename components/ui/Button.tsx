import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "group relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium tracking-[-0.01em] transition-[transform,opacity] duration-200 ease-[var(--ease-out-expo)] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-[#0a0f04] shadow-[inset_0_-3px_0_rgb(0_0_0/0.24),inset_0_1px_0_rgb(255_255_255/0.5)] hover:-translate-y-0.5",
  secondary: "border border-line-strong bg-[#14171c] text-fg shadow-[inset_0_-3px_0_rgb(0_0_0/0.4),inset_0_1px_0_rgb(255_255_255/0.08)] hover:-translate-y-0.5",
  ghost: "text-muted hover:text-fg",
  danger: "border border-danger/30 bg-danger/10 text-danger shadow-[inset_0_-3px_0_rgb(0_0_0/0.3)] hover:-translate-y-0.5",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3.5 text-[13px]",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-7 text-[15px]",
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
  return (
    <Link href={href} className={cn(base, "isolate", variants[variant], sizes[size], className)} {...props}>
      {children}
    </Link>
  );
}
