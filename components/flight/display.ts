import { STATIONS } from "../stations";
import { titles } from "./journal";

// Each cartridge has its own sprite. The screen is drawn only on a project change.
const sprites: Record<string, string[]> = {
  "llm-dock": [
    "         yy        ",
    "        ywwy       ",
    "         oo        ",
    "      c  ww  c     ",
    "      cwwwwwwc     ",
    "       cwwwwc      ",
    "        bwwb       ",
    "      yyyyyyy      ",
    "ccccc owwwwwo ccccc",
    "cbpbcoowbbbwoocbpbc",
    "ccccc owtbtwo ccccc",
    "cbpbc owwwwwo cbpbc",
    "ccccc ooooooo ccccc",
    "        ccc        ",
    "       bcccb       ",
    "        oyo        ",
  ],
  qurate: [
    "    tttttttt    ",
    "  ttwwwwwwwwtt  ",
    " twwwwwwwwwwwwt ",
    " tcccccccccccct ",
    " bttccccccccttb ",
    " bbbttttttttbbb ",
    " bbbbbbbbbwbtbb ",
    " tbbbbbbbbbbbbt ",
    " bttttttttttttb ",
    " bbbbbbbbbwbtbb ",
    " tbbbbbbbbbbbbt ",
    " bttttttttttttb ",
    " bbbbbbbbbwbtbb ",
    "  bbbbbbbbbbbb  ",
    "    cccccccc    ",
  ],
  therapist: [
    "   wwwwwwwwwww   ",
    "  wcccccccccccw  ",
    " wcccccccccccccw ",
    " wcccrrrcccrrrcw ",
    " wccrrrrrrrrrrcw ",
    " wccrrrrrrrrrrcw ",
    " wcccrrrrrrrrccw ",
    " wccccrrrrrrcccw ",
    " wcccccrrrrccccw ",
    " wccccccrrcccccw ",
    "  wcccccccccccw  ",
    "   wwcccwwwwww   ",
    "    wccw         ",
    "    wcw          ",
    "    ww           ",
  ],
  kadabra: [
    "          yyyyy ",
    "      yyyyyyyyy ",
    "   yyyyooooooyy ",
    "   yyooo     yy ",
    "   yy     ooooo ",
    "   yy  oooooooo ",
    "   ooooooo   oo ",
    "   ooo       oo ",
    "   oo        oo ",
    "   oo     rrrro ",
    " rrro    rrrrrr ",
    "rrrrr    rrrrrr ",
    "rrrrr     rrrr  ",
    " rrr            ",
  ],
  browseros: [
    " cccccccccccccc ",
    "cwwwwwwwwwwwwwwc",
    "cppppppppppppppc",
    "cppppppppppppppc",
    "cpttpppppppppppc",
    "cpppttpppppppppc",
    "cpppppttpppppppc",
    "cpppttpppppppppc",
    "cpttppppyyyyyppc",
    "cppppppppppppppc",
    "cccccccccccccccc",
    "      cccc      ",
    "    cccccccc    ",
  ],
  electrax: [
    "        yyy  ",
    "       yyy   ",
    "      yyy    ",
    "     yyy     ",
    "    yyyyyyyy ",
    "   yyyyyyyy  ",
    "  yyyyyyyy   ",
    "     oooo    ",
    "    oooo     ",
    "   oooo      ",
    "  ooo        ",
    " oo          ",
    " o           ",
  ],
  bread: [
    "   oooooooooo   ",
    "  oyyyyyyyyyyo  ",
    " oyywywywywyoyo ",
    "oyyyyyyyyyyyyyyo",
    "oyywwwwwwwwwyyyo",
    "oywwwwwwwwwwwyyo",
    " oywwwwwwwwwyyo ",
    " oywwbwwwbwwyyo ",
    " oywwbwwwbwwyyo ",
    " oywwwwwwwwwyyo ",
    " oywwwbbbwwwyyo ",
    " oywwwwwwwwwyyo ",
    " oyyyyyyyyyyyyo ",
    "  oooooooooooo  ",
  ],
};
const palette: Record<string, string> = {
  w: "#fff8dc",
  o: "#ff883f",
  y: "#ffce59",
  r: "#ff7067",
  t: "#78ffe3",
  b: "#3366aa",
  c: "#81dafa",
  p: "#203762",
};

export function drawDisplay(canvas: HTMLCanvasElement, index: number) {
  const c = canvas.getContext("2d")!;
  const item = STATIONS[index],
    sprite = sprites[item.id];
  const sky = c.createRadialGradient(480, 260, 15, 480, 240, 560);
  sky.addColorStop(0, "#163d60");
  sky.addColorStop(0.76, "#102441");
  sky.addColorStop(1, "#071427");
  c.fillStyle = sky;
  c.fillRect(0, 0, 960, 640);
  for (let i = 1; i < 65; i++) {
    const x = 42 + ((i * 163) % 876),
      y = 20 + ((i * i * 113) % 586);
    if (Math.abs(x - 480) < (y < 333 ? 165 : 382)) continue;
    const size = i % 5 === 0 ? 9 : 4;
    c.fillStyle = i % 4 === 0 ? "#ffcf6a" : i % 3 === 0 ? "#82c9e6" : "#fefade";
    c.fillRect(x, y, size, size);
    if (size > 5) {
      c.fillRect(x - 10, y + 2, 29, 5);
      c.fillRect(x + 2, y - 10, 5, 29);
    }
  }
  c.save();
  c.translate(480, 184);
  if (item.id === "llm-dock") c.rotate(-0.29);
  const unit = 14;
  sprite?.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      if (cell === " ") return;
      c.fillStyle = palette[cell];
      c.fillRect((x - row.length / 2) * unit, (y - sprite.length / 2) * unit, unit + 0.5, unit + 0.5);
    }),
  );
  c.restore();
  c.textAlign = "center";
  c.fillStyle = "#fff4ce";
  c.font = "bold 106px 'Courier New',monospace";
  c.fillText(item.title, 480, 428, 815);
  c.fillStyle = "#95f4e4";
  c.font = "bold 47px 'Courier New',monospace";
  c.fillText(titles[index], 480, 509, 815);
  for (let x = 0; x < 960; x += 8) {
    const y = 557 + Math.round((x - 480) ** 2 / 21000) * 8;
    for (const [i, col] of ["#89f6fa", "#4dc2ef", "#2d74cc", "#244c96"].entries()) {
      c.fillStyle = col;
      c.fillRect(x, y + i * 8, 8, 92);
    }
    if (Math.sin(x * 0.032) + Math.sin(x * 0.091) > 0.39) {
      c.fillStyle = "#67dadd";
      c.fillRect(x, y + 17, 8, 14);
    }
  }
  // Glass reflections and very fine scanlines.
  for (let y = 0; y < 640; y += 5) {
    c.fillStyle = "#05173823";
    c.fillRect(0, y, 960, 1.6);
  }
  const gloss = c.createLinearGradient(0, 0, 290, 550);
  gloss.addColorStop(0, "#d2ffff40");
  gloss.addColorStop(0.48, "#bce8ff0c");
  gloss.addColorStop(0.49, "#c3eaff00");
  c.fillStyle = gloss;
  c.fillRect(0, 0, 960, 640);
}
