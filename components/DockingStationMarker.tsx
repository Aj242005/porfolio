"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

export type DockingStationMarkerProps = {
  position: [number, number, number];
  label: string;
  tagline?: string;
  description?: string;
  stack?: string;
  link?: string;
  linkLabel?: string;
  visited: boolean;
  /** Called when the marker is clicked/tapped (tap-to-navigate). */
  onSelect?: () => void;
  /** Whether the HTML info card is open (rover in range / tapped). */
  showCard?: boolean;
};

const COLOR_UNVISITED = new THREE.Color("#ff3b3b");
const COLOR_VISITED = new THREE.Color("#39ff6a");
const LERP_SPEED = 4;

/**
 * Lightweight docking-station primitive: ground ring + beacon post + pulsing
 * light. Red while unvisited, smoothly lerps to green the moment `visited`
 * flips — both here and on the minimap read from the SAME store set.
 */
export function DockingStationMarker({
  position,
  label,
  tagline,
  description,
  stack,
  link,
  linkLabel,
  visited,
  onSelect,
  showCard = false,
}: DockingStationMarkerProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  const targetColor = useMemo(() => (visited ? COLOR_VISITED : COLOR_UNVISITED), [visited]);

  useFrame((state, delta) => {
    const t = Math.min(1, delta * LERP_SPEED);
    for (const mesh of [ringRef.current, ring2Ref.current, beaconRef.current]) {
      if (!mesh) continue;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.lerp(targetColor, t);
      mat.emissive.lerp(targetColor, t);
    }
    if (!visited && beaconRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.08;
      beaconRef.current.scale.setScalar(pulse);
    } else if (beaconRef.current) {
      beaconRef.current.scale.setScalar(1);
    }
  });

  return (
    <group position={position} onClick={onSelect}>
      {/* ground rings */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[1.1, 1.3, 48]} />
        <meshStandardMaterial
          color={COLOR_UNVISITED}
          emissive={COLOR_UNVISITED}
          emissiveIntensity={1.4}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ring2Ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.7, 1.76, 48]} />
        <meshStandardMaterial
          color={COLOR_UNVISITED}
          emissive={COLOR_UNVISITED}
          emissiveIntensity={0.8}
          side={THREE.DoubleSide}
          toneMapped={false}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* beacon post */}
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 2, 12]} />
        <meshStandardMaterial color="#9aa3a0" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* beacon light */}
      <mesh ref={beaconRef} position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color={COLOR_UNVISITED}
          emissive={COLOR_UNVISITED}
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>

      {/* floating label — real DOM, always readable */}
      <Html position={[0, 2.75, 0]} center distanceFactor={14} zIndexRange={[20, 10]}>
        <div className="station-label">{label}</div>
      </Html>

      {/* full info card on approach/tap */}
      {showCard && description && (
        <Html position={[0, 3.6, 0]} center distanceFactor={9} zIndexRange={[30, 20]}>
          <div className="station-card">
            <h3>{label}</h3>
            {tagline && <p className="sc-tag">▚ {tagline}</p>}
            <p>{description}</p>
            {stack && <p className="sc-stack">{stack}</p>}
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer">
                {linkLabel ?? "VIEW →"}
              </a>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
