import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { Icon } from "./icons";

/** Motas de polvo que vuelan con el viento; al caminar se abren hacia los costados. */
export function Dust({ walking, paused }: { walking: RefObject<boolean>; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d");
    if (!cv || !g || paused) return;
    const fit = () => {
      cv.width = Math.ceil(cv.clientWidth / 2.5);
      cv.height = Math.ceil(cv.clientHeight / 2.5);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const motes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: 0.25 + Math.random() * 0.75, z: 0.3 + Math.random() * 0.7, s: Math.random() }));
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const fwd = walking.current ? 1 : 0;
      g.clearRect(0, 0, cv.width, cv.height);
      for (const m of motes) {
        m.x += (dt * (0.025 + 0.02 * Math.sin(now / 1700 + m.s * 6))) / m.z + (fwd * dt * 0.12 * (m.x - 0.42)) / m.z;
        m.y += (dt * (0.004 * Math.sin(now / 900 + m.s * 9) + fwd * 0.12 * (m.y - 0.2))) / m.z;
        if (m.x > 1.05 || m.x < -0.05 || m.y > 1.05 || m.y < 0.2) {
          m.x = fwd ? 0.3 + Math.random() * 0.25 : -0.03;
          m.y = fwd ? 0.3 + Math.random() * 0.2 : 0.25 + Math.random() * 0.75;
          m.z = 0.3 + Math.random() * 0.7;
        }
        g.fillStyle = `rgba(230,180,150,${0.18 + 0.3 * (1 - m.z)})`;
        const sz = m.z < 0.5 ? 2 : 1;
        g.fillRect(Math.round(m.x * cv.width), Math.round(m.y * cv.height), sz, sz);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [walking, paused]);
  return <canvas ref={ref} aria-hidden className="dust" />;
}

export type ToastMsg = { id: number; text: string; icon?: "star" | "bubble" | "boom" | "shield"; color: string };

export function Toast({ msg }: { msg: ToastMsg | null }) {
  if (!msg) return null;
  return (
    <div key={msg.id} aria-hidden className="toast" style={{ color: msg.color }}>
      {msg.icon === "boom" && <Icon name="boom" size={30} />}
      {msg.text}
      {msg.icon && msg.icon !== "boom" && <Icon name={msg.icon} size={26} />}
    </div>
  );
}

/** Estrellitas que saltan desde el dado. */
export function burst(from: Element | null, color: string, count: number) {
  if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = from.closest(".mg");
  if (!host) return;
  const r = from.getBoundingClientRect();
  const star = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="currentColor" aria-hidden="true"><path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.6l-5.2 2.7 1-5.8L3.5 9.4l5.9-.8z"/></svg>';
  for (let i = 0; i < count; i++) {
    const e = document.createElement("span");
    const a = Math.random() * Math.PI * 2;
    const d = 60 + Math.random() * 90;
    const size = 10 + Math.random() * 10;
    e.className = "spark";
    e.style.cssText = `left:${r.left + r.width / 2 - size / 2}px;top:${r.top + r.height / 2 - size / 2}px;width:${size}px;height:${size}px;--tc:${color};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;--r:${(Math.random() - 0.5) * 360}deg`;
    e.innerHTML = star;
    host.appendChild(e);
    window.setTimeout(() => e.remove(), 950);
  }
}
