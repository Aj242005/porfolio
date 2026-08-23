"use client";

import { useEffect, useRef } from "react";

/** A deliberately low-resolution relay ID, designed to survive the CRT pass. */
const MAP = [
  ".............A.............", ".............A.............", ".............A.............",
  ".........HHHHHHH..........", ".......HHHVVVVVHHH........", "......HHVVVVVVVVVHH.......",
  ".....HHVFFFFFFFFFVHH......", ".....HVFFFSSSSFFFFVH......", "....HHVFFSSFFFFSSFVHH.....",
  "....HVFFFSSFFFFSSFFVH.....", "....HVFFFSFFFFFFSFVH......", "....HVFFFSFFFFFFSFVH......",
  "....HVFFFFFSSFFFFFVH......", "....HVFFFSFFFFFFSFVH......", "....HVFFFSSFFFFSSFVH......",
  "....HHVFFSSFFFFSSVHH......", ".....HVVFFFFFFFFVVH.......", "......HHVVVVVVVVVHH.......",
  ".......HHHBBBBBHHH........", ".....HHHBBBSBSBBBHHH......", "....HHBBSBBBBBBBBBSBHH....",
  "...HHBBSBBBBABBBBBSBBHH...", "...HBBSBBBBAAABBBBBSBBH...", "..HHBBSBBSBAAAAASBBSBHH..",
  "..HBBSBBBSSAAAAASSBBBSBH..", ".HHBBSBBSSSAAAAASSSBBBSHH.", ".HBBSBBBSSAAAAAAASSBBBSBH.",
  "HHBBSBBBBBAAAAAABBBBBSBHH", "HHHHHHHHHHHHHHHHHHHHHHHHH",
];

const PALETTE: Record<string, string> = { H: "#1d6935", V: "#020704", F: "#a8ffc1", S: "#105027", B: "#39c964", A: "#e3ffec" };

export default function PortraitPixel({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = Math.max(...MAP.map((row) => row.replace(/\.+$/, "").length));
    canvas.width = width;
    canvas.height = MAP.length;
    MAP.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (pixel !== ".") { ctx.fillStyle = PALETTE[pixel] ?? "#333"; ctx.fillRect(x, y, 1, 1); }
    }));
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = "#04140a";
    for (let y = 0; y < MAP.length; y++) for (let x = 0; x < width; x++) {
      if ((x * 7 + y * 13 + ((x * y) % 5)) % 3 === 0) ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  }, []);

  return (
    <figure className={`tx-portrait ${active ? "on" : ""}`} aria-label="Procedural pixel transmission portrait of Akshit Jain">
      <canvas ref={ref} width={29} height={29} />
      <div className="portrait-scanlines" />
      <figcaption className="portrait-caption">AKSHIT JAIN // RELAY ID 24-A // SIGNAL LOCKED</figcaption>
    </figure>
  );
}
