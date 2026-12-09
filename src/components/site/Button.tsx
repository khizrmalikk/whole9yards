import { ArrowUpRight } from "lucide-react";
import { TransitionLink } from "@/components/motion/Transition";
import { cn } from "@/lib/utils";

type ButtonLinkProps = {
  href: string;
  children: string;
  variant?: "solid" | "outline" | "light";
  className?: string;
  arrow?: boolean;
};

const variants = {
  solid: "bg-ink text-chalk before:bg-walnut",
  outline: "border border-ink/25 text-ink before:bg-ink hover:text-chalk hover:border-ink",
  light: "bg-chalk text-ink before:bg-lamp",
};

/**
 * Pill link. On hover a second colour rises from the bottom and the label
 * rolls over. Internal links play the page transition.
 */
export function ButtonLink({
  href,
  children,
  variant = "solid",
  className,
  arrow = true,
}: ButtonLinkProps) {
  const classes = cn(
    "group relative inline-flex h-13 items-center gap-3 overflow-hidden rounded-full pr-2.5 pl-7 text-[0.95rem] font-medium transition-colors duration-500",
    "before:absolute before:inset-0 before:translate-y-full before:rounded-full before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.16,1,0.3,1)] hover:before:translate-y-0",
    !arrow && "pr-7",
    variants[variant],
    className,
  );

  const content = (
    <>
      <span className="relative block h-[1.4em] overflow-hidden leading-[1.4]">
        <span className="block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-full">
          {children}
        </span>
        <span
          aria-hidden
          className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0"
        >
          {children}
        </span>
      </span>
      {arrow && (
        <span
          aria-hidden
          className={cn(
            "relative flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:rotate-45",
            variant === "solid" && "bg-chalk text-ink",
            variant === "outline" && "bg-ink text-chalk group-hover:bg-chalk group-hover:text-ink",
            variant === "light" && "bg-ink text-chalk",
          )}
        >
          <ArrowUpRight size={16} strokeWidth={1.75} />
        </span>
      )}
    </>
  );

  if (href.startsWith("/")) {
    return (
      <TransitionLink href={href} className={classes}>
        {content}
      </TransitionLink>
    );
  }
  return (
    <a
      href={href}
      className={classes}
      {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {content}
    </a>
  );
}
