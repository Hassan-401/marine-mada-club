import Link from "@/i18n/Link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "light" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-300 ease-[var(--ease-out-expo)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent shadow-sm hover:bg-accent-bright",
  light: "bg-fg text-paper-950 hover:bg-fg/90",
  outline: "border border-fg/20 text-fg hover:border-fg/50 hover:bg-fg/[0.04]",
  ghost: "text-fg hover:bg-fg/5",
  danger: "border border-absent/40 text-absent hover:bg-absent hover:text-white",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4",
  md: "h-11 px-6",
  lg: "h-12 px-7 text-[0.95rem]",
};

type Common = { variant?: Variant; size?: Size; icon?: IconName | null; iconLeft?: IconName; children: ReactNode; className?: string };

function Inner({ icon = "arrow", iconLeft, children }: Common) {
  return (
    <>
      {iconLeft && <Icon name={iconLeft} size={16} />}
      <span>{children}</span>
      {icon && <Icon name={icon} size={16} className="shrink-0 transition-transform duration-300 group-hover/btn:translate-x-0.5 rtl:group-hover/btn:-translate-x-0.5" />}
    </>
  );
}

export function LinkButton({ href, variant = "primary", size = "md", icon, iconLeft, children, className, ...rest }: Common & { href: string } & Omit<ComponentPropsWithoutRef<typeof Link>, "href" | "children">) {
  const external = href.startsWith("http");
  return (
    <Link href={href} className={cn(base, variants[variant], sizes[size], className)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
      <Inner variant={variant} icon={icon} iconLeft={iconLeft}>
        {children}
      </Inner>
    </Link>
  );
}

export function Button({ variant = "primary", size = "md", icon = null, iconLeft, children, className, type = "button", ...rest }: Common & Omit<ComponentPropsWithoutRef<"button">, "children">) {
  return (
    <button type={type} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      <Inner variant={variant} icon={icon} iconLeft={iconLeft}>
        {children}
      </Inner>
    </button>
  );
}

/** Text link with animated underline + arrow. */
export function ArrowLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group/al inline-flex items-center gap-1.5 text-sm font-semibold text-accent", className)}>
      <span className="relative">
        {children}
        <span className="absolute -bottom-1 start-0 h-px w-full origin-right scale-x-0 bg-accent transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover/al:origin-left group-hover/al:scale-x-100 rtl:origin-left rtl:group-hover/al:origin-right" />
      </span>
      <Icon name="arrow" size={15} className="transition-transform duration-300 group-hover/al:translate-x-0.5 rtl:group-hover/al:-translate-x-0.5" />
    </Link>
  );
}
