"use client";

import { useEffect } from "react";

type Rgb = [number, number, number];

const WHITE: Rgb = [255, 255, 255];
const PALE: Rgb = [241, 247, 253]; // #f1f7fd
const LIGHT: Rgb = [211, 230, 248]; // #d3e6f8
const BLUE: Rgb = [169, 205, 240]; // #a9cdf0
const HAZE: Rgb = [220, 236, 250]; // #dcecfa

/**
 * The comparison table's pinned header takes the colour of the sky right behind it, so it melts into the page as the sky turns
 * from white to blue while still hiding the rows that scroll underneath. The stops mirror `#compare-plans::before`.
 */
export default function SkyHeader() {
  useEffect(() => {
    const section = document.getElementById("compare-plans");
    const head = section?.querySelector<HTMLElement>(".px-mx thead th");
    const hills = section?.querySelector<HTMLElement>(".pz-hills");
    if (!section || !head || !hills) return;
    const table = head.closest("table") as HTMLElement;

    const paint = () => {
      const height = parseFloat(getComputedStyle(section, "::before").height);
      if (!height) return;
      const hill = hills.offsetHeight;
      const skyTop = section.getBoundingClientRect().bottom - height;
      const stops: [number, Rgb][] = [
        [0, WHITE],
        [height * 0.22, PALE],
        [height * 0.48, LIGHT],
        [height - hill * 0.7, BLUE],
        [height - hill * 0.3, HAZE],
        [height, WHITE],
      ];
      const colourAt = (y: number) => {
        const next = stops.findIndex(([at]) => at >= y);
        if (next <= 0) return "rgb(255 255 255)"; // above or below the sky
        const [a, from] = stops[next - 1];
        const [b, to] = stops[next];
        const t = (y - a) / (b - a || 1);
        return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * t)).join(" ")})`;
      };
      const box = head.getBoundingClientRect();
      [box.top, box.top + box.height / 2, box.bottom].forEach((y, i) => table.style.setProperty(`--sky-${i}`, colourAt(y - skyTop)));
    };

    paint();
    window.addEventListener("scroll", paint, { passive: true });
    window.addEventListener("resize", paint);
    return () => {
      window.removeEventListener("scroll", paint);
      window.removeEventListener("resize", paint);
    };
  }, []);
  return null;
}
