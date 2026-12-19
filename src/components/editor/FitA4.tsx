"use client";

// RR-478 · the editor's sheet is 794px wide and its box is often narrower. It used to run out of the box: to the right, where the
// end of every line was cut off, and in a right-to-left CV to the left, under the side panel, where nobody could scroll to it.
// CSS zoom keeps the sheet's own layout and makes the whole page fit. No template measures itself, so nothing else changes.
import { useEffect, useRef, useState, type ReactNode } from "react";

const A4_W = 794;

export function FitA4({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.75);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => el.clientWidth > 0 && setZoom(Math.min(1, el.clientWidth / A4_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} dir="ltr" className="w-full">
      <div className="fit-a4" style={{ width: A4_W, zoom }}>{children}</div>
    </div>
  );
}
