import { type ReactNode, useEffect, useRef } from "react";
import type { Mood } from "./hints";

export const EYES: Record<Mood, ReactNode> = {
  ok: (
    <>
      <circle cx="9" cy="12" r="1.4" fill="currentColor" />
      <circle cx="15" cy="12" r="1.4" fill="currentColor" />
    </>
  ),
  happy: <path d="M7.5 12.5q1.5-2 3 0M13.5 12.5q1.5-2 3 0" />,
  worry: (
    <>
      <path d="M7.5 11l3 1M16.5 11l-3 1" />
      <circle cx="9" cy="13.2" r="1" fill="currentColor" />
      <circle cx="15" cy="13.2" r="1" fill="currentColor" />
    </>
  ),
  shock: (
    <>
      <circle cx="9" cy="12" r="2.2" />
      <circle cx="15" cy="12" r="2.2" />
    </>
  ),
};

type Props = { text: string; mood: Mood; children?: ReactNode };

/** El rover habla abajo a la izquierda y cambia de cara según cómo te va. */
export function RoverBubble({ text, mood, children }: Props) {
  const face = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = face.current;
    if (!el) return;
    el.classList.remove("hop");
    void el.offsetWidth;
    el.classList.add("hop");
  }, [text]);

  return (
    <div className="pointer-events-none absolute bottom-[26px] left-7 flex w-[440px] max-w-[calc(100%-56px)] items-start gap-3">
      <span ref={face} className="rface flex h-10 w-10 flex-none items-center justify-center rounded-lg bg-[rgba(159,203,196,.1)] text-[#9FCBC4]">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="4" y="7.5" width="16" height="9" rx="2.5" />
          {EYES[mood]}
          <path d="M12 7.5V5M10 4h4M7 19.5a1.3 1.3 0 1 0 0 .01M17 19.5a1.3 1.3 0 1 0 0 .01" />
        </svg>
      </span>
      <div className="flex-1 border-l border-white/[.24] pb-0.5 pl-3 pt-px">
        <span className="k !text-[#9FCBC4]">Rover</span>
        <p className="mt-1 max-w-[380px] text-[14.5px] leading-normal text-ink [text-shadow:0_1px_8px_rgba(7,8,15,.8)]" aria-live="polite">
          {text}
        </p>
        {children}
      </div>
    </div>
  );
}
