"use client";

/**
 * WavingFlag — shader-animated flag plane for the finale (adapted from the
 * provided component; texture colorSpace + anisotropy handled here).
 */

import { useRef, useMemo, useEffect } from "react";
import { useFrame, useLoader, extend } from "@react-three/fiber";
import { shaderMaterial } from "@react-three/drei";
import * as THREE from "three";

const FlagMaterial = shaderMaterial(
  {
    uTime: 0,
    uMap: null as THREE.Texture | null,
    uWindStrength: 0.16,
    uWindSpeed: 1.6,
  },
  /* glsl */ `
    uniform float uTime;
    uniform float uWindStrength;
    uniform float uWindSpeed;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 pos = position;

      // x=0 is the pole edge, x=2 the free edge — the free edge ripples most
      float edgeFactor = clamp(pos.x / 2.0, 0.0, 1.0);

      float wave1 = sin(pos.x * 4.0 + uTime * uWindSpeed) * uWindStrength;
      float wave2 = sin(pos.x * 7.5 + uTime * uWindSpeed * 1.4) * uWindStrength * 0.35;

      pos.z += (wave1 + wave2) * edgeFactor;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  /* glsl */ `
    uniform sampler2D uMap;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(uMap, vUv);
      if (tex.a < 0.5) discard;
      gl_FragColor = tex;
    }
  `
);

extend({ FlagMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    flagMaterial: any;
  }
}

export type WavingFlagProps = {
  textureUrl: string;
  position?: [number, number, number];
  scale?: number;
};

export function WavingFlag({ textureUrl, position = [0, 0, 0], scale = 1 }: WavingFlagProps) {
  const materialRef = useRef<any>(null);
  const texture = useLoader(THREE.TextureLoader, textureUrl);

  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }, [texture]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(2, 1.3, 32, 4);
    geo.translate(1, 0, 0); // pole-side edge at local x=0
    return geo;
  }, []);

  useFrame((_, delta) => {
    if (materialRef.current) materialRef.current.uTime += delta;
  });

  return (
    <group position={position} scale={scale}>
      {/* pole */}
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 3, 12]} />
        <meshStandardMaterial color="#9aa3a0" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.02, 0]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffb454" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>

      {/* flag */}
      <mesh position={[0.05, 2.2, 0]} geometry={geometry}>
        {/* @ts-ignore custom shaderMaterial registered above */}
        <flagMaterial ref={materialRef} uMap={texture} side={THREE.DoubleSide} transparent />
      </mesh>
    </group>
  );
}
