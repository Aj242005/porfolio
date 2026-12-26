import { STATIONS } from "../stations";

export type Mark = number[][][];
export const titles = [
  "Satellite docking simulator",
  "Voice-driven database search",
  "Fine-tuned dialogue model",
  "Playlist migration",
  "An operating system in a tab",
  "EV charging demand",
  "A compiler for a new language",
];
export const colors = ["#244d8b", "#28705a", "#ac4856", "#8c5422", "#586896", "#42736b", "#b83923"];

export function drawMark(
  c: CanvasRenderingContext2D,
  mark: Mark,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  c.save();
  c.strokeStyle = "#192d4e";
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = w / 110;
  for (const stroke of mark) {
    c.beginPath();
    for (const [u, v] of stroke) c.lineTo(x + u * w, y + v * h);
    c.stroke();
  }
  c.restore();
}

// The postcard and its download share the same artwork. No trip data is sent anywhere.
export function postcard(
  canvas: HTMLCanvasElement,
  trip: number[],
  mark: Mark,
  download = false,
  discoveries = { unlocked: false, gate: false, wonders: [] as number[] },
) {
  const c = canvas.getContext("2d")!;
  canvas.width = download ? 1640 : 800;
  canvas.height = 820;
  if (download) {
    c.fillStyle = "#ffeed3";
    c.fillRect(0, 0, 1640, 820);
    c.fillStyle = "#182646";
    c.font = '600 94px "Fraunces Variable", Georgia';
    c.fillText("Thanks for", 84, 214);
    c.fillText("flying.", 84, 320);
    c.font = "600 48px Caveat, cursive";
    c.fillText("I’d love to hear what you’re building.", 84, 464, 695);
    c.fillText("— Akshit Jain", 84, 560);
    c.font = '500 30px "Manrope Variable", sans-serif';
    c.fillText("akshitjain6661@gmail.com", 84, 715);
    c.translate(805, 0);
  }
  const points =
    trip.length <= 1
      ? [[388, 429]]
      : trip.length === 2
        ? [
            [196, 298],
            [586, 532],
          ]
        : trip.length === 3
          ? [
              [189, 211],
              [577, 335],
              [301, 616],
            ]
          : [
              [148, 167],
              [535, 179],
              [304, 358],
              [626, 438],
              [166, 584],
              [451, 653],
              [665, 686],
            ];
  c.lineWidth = 3;
  c.strokeStyle = "#374768";
  c.setLineDash([10, 11]);
  c.beginPath();
  c.moveTo(28, 318);
  const route = trip.length ? trip : [-1];
  route.forEach((_, i) => {
    const [x, y] = points[i];
    c.quadraticCurveTo(x - 100, y + (i % 2 ? -160 : 130), x, y);
  });
  c.quadraticCurveTo(590, 737, 753, 352);
  c.stroke();
  c.setLineDash([]);
  route.forEach((id, i) => {
    c.save();
    c.translate(...(points[i] as [number, number]));
    c.rotate(i % 2 ? 0.13 : -0.19);
    const scale = route.length === 1 ? 2.27 : route.length <= 3 ? 1.52 : 1;
    c.scale(scale, scale);
    c.strokeStyle = c.fillStyle = colors[id] || "#255587";
    for (const r of [106, 96]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * Math.PI);
      c.stroke();
    }
    c.textAlign = "center";
    c.font = "bold 20px Georgia";
    c.fillText("AIR MAIL", 0, -45);
    c.font = "bold 33px Georgia";
    c.fillText(STATIONS[id]?.title || "Free flight", 0, 10, 177);
    c.font = "bold 19px Georgia";
    c.fillText("FLIGHT 0" + (i + 1), 0, 56);
    c.restore();
  });
  drawMark(c, mark, 310, 8, 230, 145);
  if (discoveries.wonders.length) {
    c.save();
    c.translate(668, 55);
    c.rotate(0.09);
    c.strokeStyle = c.fillStyle = "#207569";
    c.strokeRect(-96, -21, 192, 42);
    c.textAlign = "center";
    c.font = "bold 20px Georgia";
    c.fillText(discoveries.wonders.length + " / 8 WONDERS", 0, 7);
    c.restore();
  }
  const badges = [
    discoveries.unlocked ? "FIREFLY • 07" : "",
    discoveries.gate ? "INDIA GATE" : "",
    trip.length === STATIONS.length ? "ALL STOPS" : "",
  ].filter(Boolean);
  c.font = "bold 19px Georgia";
  c.textAlign = "center";
  badges.forEach((text, i) => {
    c.save();
    c.translate(89 + i * 167, 776 - i * 4);
    c.rotate(-0.055);
    c.strokeStyle = c.fillStyle = ["#a83728", "#207569", "#263972"][i];
    c.strokeRect(-77, -20, 154, 40);
    c.fillText(text, 0, 7);
    c.restore();
  });
  if (download) {
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "My-flight-with-Akshit.png";
    a.click();
  }
}
