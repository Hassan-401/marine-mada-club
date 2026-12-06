import Link from "@/i18n/Link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header data-dash className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-3 !text-accent">{eyebrow}</p>}
        <h1 className="font-display text-[clamp(2.5rem,5vw,4.5rem)] rtl:text-[clamp(2rem,4vw,3.2rem)]">{title}</h1>
        {description && <p className="mt-3 max-w-[60ch] text-fg-dim">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ title, icon, action, children, className, bodyClassName, href, viewLabel, as: Tag = "section" }: { title?: ReactNode; viewLabel?: string; icon?: IconName; action?: ReactNode; children: ReactNode; className?: string; bodyClassName?: string; href?: string; as?: "section" | "div" | "article" }) {
  return (
    <Tag data-dash className={cn("relative flex flex-col border border-fg/10 bg-paper-900", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-fg/[0.07] px-5 py-3.5">
          <h2 className="flex items-center gap-2.5 text-xs font-medium text-fg-dim rtl:font-sans rtl:text-sm rtl:font-semibold">
            {icon && <Icon name={icon} size={15} className="text-accent" />}
            {title}
          </h2>
          {action ??
            (href && (
              <Link href={href} className="flex items-center gap-1 text-xs font-medium text-mute hover:text-fg">
                {viewLabel ?? "→"} <Icon name="arrow" size={12} />
              </Link>
            ))}
        </div>
      )}
      <div className={cn("flex-1 p-5", bodyClassName)}>{children}</div>
    </Tag>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "bad" | "neutral" }) {
  return (
    <div>
      <p className="text-xs font-medium text-mute">{label}</p>
      <p className="mt-1.5 font-display text-4xl leading-none">{value}</p>
      {sub && <p className={cn("mt-2 text-xs", tone === "good" ? "text-present" : tone === "bad" ? "text-absent" : "text-mute")}>{sub}</p>}
    </div>
  );
}

export function Empty({ icon = "sparkle", title, text }: { icon?: IconName; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-fg/15 px-6 py-14 text-center">
      <Icon name={icon} size={24} className="text-mute" />
      <p className="font-wide text-sm">{title}</p>
      {text && <p className="max-w-[40ch] text-sm text-mute">{text}</p>}
    </div>
  );
}

export function Delta({ value, suffix = "" }: { value: number; suffix?: string }) {
  if (!value) return <span className="font-mono text-xs text-mute">±0{suffix}</span>;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-mono text-xs", value > 0 ? "text-present" : "text-absent")}>
      <Icon name={value > 0 ? "trend" : "chevronDown"} size={12} />
      {value > 0 ? "+" : ""}
      {value}
      {suffix}
    </span>
  );
}
