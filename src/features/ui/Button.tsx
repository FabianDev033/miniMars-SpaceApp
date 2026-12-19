import type { ButtonHTMLAttributes } from "react";

type Tone = "sage" | "lilac" | "ghost";
type Size = "md" | "lg";

const TONE: Record<Tone, string> = {
  sage: "bg-sage text-void hover:bg-[#8BB6AF] font-display font-semibold",
  lilac: "bg-lilac text-void hover:bg-[#B2ACDA] font-display font-semibold",
  ghost: "border border-line-strong text-ink hover:bg-white/5 font-medium",
};

const SIZE: Record<Size, string> = {
  md: "h-12 px-5 text-[15px] rounded-xl",
  lg: "h-14 px-7 text-[17px] rounded-2xl landscape:h-16 landscape:text-lg",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; size?: Size };

/** Botón de la app: sólido (sage / lilac) o fantasma. */
export function Button({ tone = "ghost", size = "md", className = "", type = "button", ...rest }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-3 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 ${TONE[tone]} ${SIZE[size]} ${className}`}
      {...rest}
    />
  );
}
