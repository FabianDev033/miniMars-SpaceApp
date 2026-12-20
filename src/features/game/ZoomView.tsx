"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MarsPhoto } from "~/data/photos";

/** Más ancha que esto es panorámica: arranca llenando el alto y se recorre arrastrando. */
const PANO = 2;
const MAX_ZOOM = 8;

type View = { z: number; x: number; y: number };

/**
 * Foto con zoom y arrastre: rueda o pellizco para acercar, arrastrar para
 * recorrer, doble clic para acercar ahí. `z` es relativo a "entra entera".
 */
export function ZoomView({ photo, onBackdrop }: { photo: MarsPhoto; onBackdrop: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ z: 1, x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const pinch = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchD = useRef(0);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = size.w && size.h ? Math.min(size.w / photo.w, size.h / photo.h) : 1;
  const maxZ = Math.max(1, Math.min(MAX_ZOOM, (1.5 / fit) * 1)); // hasta 1,5× el tamaño real
  const isPano = photo.w / photo.h > PANO;
  const startZ = isPano && size.h ? Math.min(maxZ, size.h / photo.h / fit) : 1;

  /** Mantiene la foto cubriendo el marco (o centrada si entra). */
  const clamp = useCallback(
    (v: View): View => {
      const z = Math.min(maxZ, Math.max(1, v.z));
      const w = photo.w * fit * z;
      const h = photo.h * fit * z;
      const lim = (o: number, img: number, frame: number) => (img <= frame ? 0 : Math.max((frame - img) / 2, Math.min((img - frame) / 2, o)));
      return { z, x: lim(v.x, w, size.w), y: lim(v.y, h, size.h) };
    },
    [maxZ, photo.w, photo.h, fit, size.w, size.h],
  );

  /* Foto nueva o cambio de tamaño: vuelve al encuadre inicial (panorámicas desde la izquierda). */
  useEffect(() => {
    if (!size.w) return;
    const w = photo.w * fit * startZ;
    setView(clamp({ z: startZ, x: isPano ? (w - size.w) / 2 : 0, y: 0 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo.id, size.w, size.h]);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number) =>
      setView((v) => {
        const z = Math.min(maxZ, Math.max(1, v.z * factor));
        const k = z / v.z;
        /* el punto bajo el cursor queda quieto */
        return clamp({ z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
      }),
    [maxZ, clamp],
  );

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e);
      zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onDown = (e: React.PointerEvent) => {
    box.current!.setPointerCapture(e.pointerId);
    pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current.size === 2) {
      const [a, b] = [...pinch.current.values()];
      pinchD.current = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    if (pinch.current.has(e.pointerId)) pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current.size === 2) {
      const [a, b] = [...pinch.current.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (pinchD.current) {
        const m = local({ clientX: (a!.x + b!.x) / 2, clientY: (a!.y + b!.y) / 2 });
        zoomAt(d / pinchD.current, m.x, m.y);
      }
      pinchD.current = d;
      if (drag.current) drag.current.moved = true;
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onUp = (e: React.PointerEvent) => {
    pinch.current.delete(e.pointerId);
    if (pinch.current.size < 2) pinchD.current = 0;
    const d = drag.current;
    drag.current = null;
    /* un toque fuera de la foto sin arrastrar cierra */
    if (d && !d.moved) {
      const p = local(e);
      const out = Math.abs(p.x - view.x) > (photo.w * fit * view.z) / 2 || Math.abs(p.y - view.y) > (photo.h * fit * view.z) / 2;
      if (out) onBackdrop();
    }
  };

  const w = photo.w * fit * view.z;
  const h = photo.h * fit * view.z;
  const zoomed = view.z > 1.01 || w > size.w + 1;
  const btn = "grid h-10 min-w-10 place-items-center rounded-md bg-[rgba(11,14,23,.85)] px-2 text-soft hover:bg-[#171A29] hover:text-ink";

  return (
    <div className="relative h-full w-full">
      <div
        ref={box}
        className={`absolute inset-0 touch-none overflow-hidden select-none ${zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => {
          const p = local(e);
          if (view.z > startZ * 1.2) setView(clamp({ z: startZ, x: 0, y: 0 }));
          else zoomAt(2.5, p.x, p.y);
        }}
      >
        {size.w > 0 && (
          // eslint-disable-next-line @next/next/no-img-element -- se mueve con transform; next/image no aporta acá
          <img
            src={photo.src}
            alt={photo.title}
            draggable={false}
            className="pointer-events-none absolute left-1/2 top-1/2 max-w-none rounded-[3px]"
            style={{ width: w, height: h, transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))` }}
          />
        )}
      </div>
      <div className="absolute bottom-2 right-2 flex items-center gap-1 text-[13px]">
        {isPano && view.z <= startZ * 1.01 && <span className="mr-2 text-muted">Arrastrá para recorrer la panorámica</span>}
        <button type="button" className={btn} aria-label="Alejar" onClick={() => zoomAt(1 / 1.6, 0, 0)}>
          −
        </button>
        <button type="button" className={btn} aria-label="Acercar" onClick={() => zoomAt(1.6, 0, 0)}>
          +
        </button>
        <button type="button" className={btn} onClick={() => setView(clamp({ z: 1, x: 0, y: 0 }))}>
          Entera
        </button>
      </div>
    </div>
  );
}
