"use client";

import { Fragment, useEffect, useRef } from "react";
import { useMission } from "../store";
import { STATIONS, BASE, SPAWN } from "../stations";
import { roverState } from "../roverBus";

/**
 * Bottom-right minimap. Rover dot is driven by a rAF loop over the mutable
 * roverState (zero re-renders); station colors subscribe to the SAME
 * visitedStations set the 3D beacons use — they can never desync.
 * Doubles as a fast-travel aid: tap anywhere to set a nav target.
 */

const SIZE = 152;
const K = (SIZE - 8) / 480; // world half-extent 240 -> svg units
const C = SIZE / 2;

function toSvg(x: number, z: number) {
  return { sx: C + x * K, sy: C + z * K };
}

export function Minimap() {
  const visited = useMission((s) => s.visitedStations);
  const navigateTo = useMission((s) => s.navigateTo);
  const finaleReached = useMission((s) => s.finaleReached);
  const arrowRef = useRef<SVGGElement>(null);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      if (arrowRef.current) {
        const p = toSvg(roverState.x, roverState.z);
        const deg = (Math.atan2(Math.sin(roverState.heading), -Math.cos(roverState.heading)) * 180) / Math.PI;
        arrowRef.current.setAttribute(
          "transform",
          `translate(${p.sx.toFixed(1)} ${p.sy.toFixed(1)}) rotate(${deg.toFixed(1)})`
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  function mapClick(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * SIZE;
    const py = ((e.clientY - rect.top) / rect.height) * SIZE;
    navigateTo({ x: (px - C) / K, z: (py - C) / K });
  }

  return (
    <div className="minimap" aria-label="Mission minimap">
      <span className="minimap-label">TAC-MAP</span>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} onClick={mapClick} role="presentation">
        {/* grid */}
        {[0.25, 0.5, 0.75].map((f) => (
          <Fragment key={`g${f}`}>
            <line x1={SIZE * f} y1={4} x2={SIZE * f} y2={SIZE - 4} stroke="rgba(57,255,106,0.09)" strokeWidth={0.5} />
            <line x1={4} y1={SIZE * f} x2={SIZE - 4} y2={SIZE * f} stroke="rgba(57,255,106,0.09)" strokeWidth={0.5} />
          </Fragment>
        ))}

        {/* base */}
        {(() => {
          const b = toSvg(BASE.x, BASE.z);
          return (
            <g>
              <circle cx={b.sx} cy={b.sy} r={4} fill="none"
                stroke={finaleReached ? "#39ff6a" : "#ffb454"} strokeWidth={1}>
                {finaleReached && <animate attributeName="r" values="3;6;3" dur="1.6s" repeatCount="indefinite" />}
              </circle>
            </g>
          );
        })()}

        {/* stations */}
        {STATIONS.map((st) => {
          const p = toSvg(st.x, st.z);
          const on = visited.has(st.id);
          return (
            <g key={st.id}
              className="mm-dot"
              role="button"
              tabIndex={0}
              aria-label={`Navigate to ${st.label}${on ? " (docked)" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                navigateTo({ x: st.x, z: st.z, stationId: st.id });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  navigateTo({ x: st.x, z: st.z, stationId: st.id });
                }
              }}
            >
              <title>{st.label}</title>
              <circle cx={p.sx} cy={p.sy} r={7} fill="transparent" />
              <circle cx={p.sx} cy={p.sy} r={3.2} fill={on ? "#39ff6a" : "#ff3b3b"} opacity={on ? 0.95 : 0.85}>
                {!on && <animate attributeName="opacity" values="0.85;0.35;0.85" dur="1.8s" repeatCount="indefinite" />}
              </circle>
            </g>
          );
        })}

        {/* spawn marker */}
        {(() => {
          const s = toSvg(SPAWN.x, SPAWN.z);
          return <rect x={s.sx - 1.5} y={s.sy - 1.5} width={3} height={3} fill="#8fa89a" opacity={0.7} />;
        })()}

        {/* rover */}
        <g ref={arrowRef}>
          <path d="M0,-5 L4,4.5 L0,2.2 L-4,4.5 Z" fill="#7defff">
            <title>YOU</title>
          </path>
        </g>
      </svg>
    </div>
  );
}
