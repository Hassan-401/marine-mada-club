import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SplitReveal } from "@/components/animations/SplitReveal";

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1240px] px-[var(--gutter)]", className)}>{children}</div>;
}

/** Small accent rule + label above a section heading. */
export function Eyebrow({ children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <p className={cn("eyebrow flex items-center gap-3", className)}>
      <span aria-hidden className="h-px w-6 bg-accent" />
      <span>{children}</span>
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  className,
  titleClassName,
  align = "left",
  as = "h2",
  action,
}: {
  index?: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  className?: string;
  titleClassName?: string;
  align?: "left" | "center";
  as?: "h1" | "h2";
  action?: ReactNode;
}) {
  return (
    <header className={cn("flex flex-col gap-3", align === "center" && "items-center text-center", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <div className={cn("flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", align === "center" && "sm:flex-col sm:items-center")}>
        <SplitReveal as={as} className={cn("font-display text-huge max-w-[24ch]", titleClassName)}>
          {title}
        </SplitReveal>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {lead && <p className={cn("max-w-[60ch] text-[0.95rem] leading-relaxed text-fg-dim md:text-base", align === "center" && "mx-auto")}>{lead}</p>}
    </header>
  );
}

export function Tag({ children, tone = "default", className }: { children: ReactNode; tone?: "default" | "red" | "gold" | "green" | "amber"; className?: string }) {
  const tones = {
    default: "border-fg/15 text-fg-dim",
    red: "border-accent/40 bg-accent/10 text-accent-bright",
    gold: "border-gold/40 bg-gold/10 text-gold",
    green: "border-present/40 bg-present/10 text-present",
    amber: "border-late/40 bg-late/10 text-late",
  };
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-1.5 w-1.5 rounded-full bg-red [animation:pulse-dot_1.6s_ease-in-out_infinite]", className)} />;
}
