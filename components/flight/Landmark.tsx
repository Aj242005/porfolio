// Ink thumbnails for the flight atlas. Coordinates share a 48 × 42 page.
const ink: Record<string, string> = {
  taj: "M2 38h44M4 36V17l1-4 1 4v19M42 36V17l1-4 1 4v19M10 36V24h28v12M16 23v-3C9 12 24 10 24 4c0 6 15 8 8 16v3ZM19 35v-5q5-10 10 0v5M11 23c-3-4 2-6 2-7 0 1 5 3 2 7M33 23c-3-4 2-6 2-7 0 1 5 3 2 7M24 4V1M15 30v2m18-2v2",
  wall: "M3 35l6-5V19H7v-5h4v2h4v-2h4v5h-2v6l14-6v-7h-2V7h4v2h4V7h4v5h-2v17l5 5M9 19h8m14-7h8M12 23v3m23-10v3M15 38l5-6 12-5 4 8M17 28l14-6M3 24l6-4m31 2 6-4",
  rome: "M4 33V16Q13 6 32 6v6l7 1v4l5 1v15q-18 10-40 0ZM4 26q20 9 40 0M4 19q14 6 34 1M8 33v-3m6 5v-3m6 4v-3m7 3v-3m6 2v-3m6 1v-3M8 25v-3m6 5v-3m6 4v-3m7 3v-3m6 2v-3m6 1v-3M9 17v-2m6 4v-5m6 6v-7m6 6v-8",
  petra:
    "M5 38h38M7 35V22l17-5 17 5v13M6 23h36M12 34v-9m5 9v-9m14 9v-9m5 9v-9M21 35v-7h6v7M9 20V7l9 4v6m12 0v-6l9-4v13M21 16V9l3-3 3 3v7m-3-6v5m0-10V2",
  andes:
    "M2 34l7-21 4-4 8 12L30 5l4 5 11 24M13 10l-2 12m19-16 1 12M5 33l7-5 23-5 8 10m-33 1 26-6 5 7m-26 2 21-5M15 26v-4l4-3 3 3v3m3-2v-4l3-3 4 3v3",
  itza: "M2 36h44M4 35v-4h3v-5h3v-5h3v-5h22v5h3v5h3v5h3v4M16 16V7h16v9m-18-9h20M21 15v-5h6v5M15 36l6-20m6 0 6 20M20 32h8m-7-5h6m-5-5h4",
  rio: "M5 12l15 1 2-2-1-4q3-5 6 0l-1 4 2 2 15-1v4l-14 4 2 13H17l2-13-14-4ZM19 33v4m10-4v4M12 39l7-2h10l7 2M24 15l-3 15m6-11v11",
  site: "M9 5h30q3 0 3 3v21H6V8q0-3 3-3ZM11 10h26v14H11ZM5 32h38l2 5H3ZM20 17l-3 2 3 2m8-4 3 2-3 2m-3-7-2 8M9 34.5h2m3 0h2m3 0h10m3 0h2m3 0h2",
  gate: "M5 38h12V25a7 7 0 1 1 14 0v13h12M8 37V14h32v23M6 13V9h36v4M14 8V5h20v3M13 19v2m22-2v2M7 33h9m16 0h9",
  paris:
    "M7 38q12-16 15-30h4q3 14 15 30h-7q-10-18-20 0ZM15 26h18M12 29h24M18 18h12M24 7V2M22 14l7 10m-3-10-7 10",
  lotus:
    "M3 35h42M24 33Q12 20 24 6q12 14 0 27ZM16 31Q7 25 9 11l8 7m14 0 8-7q2 14-7 20M3 21q0 12 18 12M45 21q0 12-18 12",
  minar: "M7 38h34M15 37Q21 20 21 8h6q0 12 6 29M18 9h12M24 3v5M16 17h16M15 25h18m-20 7h22M24 13v22",
  pisa: "M7 38h33M10 37l6-28 19 3-5 25M14 8q12-6 23 4M14 15l20 3m-21 2 20 3m-21 2 20 3m-21 2 20 3M21 10l-6 26m11-25-5 25m10-24-5 24",
};
export default function Landmark({ id }: { id: string }) {
  return (
    <svg
      className="landmark"
      viewBox="0 0 48 42"
      aria-hidden="true"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={ink[id]} />
    </svg>
  );
}
