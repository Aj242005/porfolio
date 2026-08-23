"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Trail, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import * as sound from "./sound";

/**
 * Scene 5a — the meteor. A curved (quadratic bezier) trajectory, GSAP-timed,
 * impact = white flash + camera shake + boom. Then it cuts to /betrayed.
 * Fully self-contained: no moon assets touched.
 */

const DRACO = "/draco/gltf/";

function Meteor({ groupRef }: { groupRef: React.RefObject<THREE.Group | null> }) {
  const { scene } = useGLTF("/models/meteor.glb", DRACO);
  const inner = useRef<THREE.Group>(null);

  useEffect(() => {
    // normalize scale — sketchfab exports vary wildly
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3()).length();
    const s = 2.2 / size;
    inner.current?.scale.setScalar(s);
  }, [scene]);

  useFrame((state, delta) => {
    if (inner.current) {
      inner.current.rotation.x += delta * 1.4;
      inner.current.rotation.y += delta * 0.9;
      const mat = (inner.current.children[0] as THREE.Mesh)?.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.emissiveIntensity = 1.6 + Math.sin(state.clock.elapsedTime * 22) * 0.5;
      }
    }
  });

  return (
    <group ref={groupRef}>
      <group ref={inner}>
        <primitive object={scene} />
      </group>
      <pointLight color="#ff8844" intensity={40} distance={30} />
    </group>
  );
}

function ShakingCamera({ shakeUntil }: { shakeUntil: React.MutableRefObject<number> }) {
  const base = new THREE.Vector3(0, 0.4, 9);
  useFrame(({ camera }, delta) => {
    if (performance.now() < shakeUntil.current) {
      camera.position.set(
        base.x + (Math.random() - 0.5) * 0.5,
        base.y + (Math.random() - 0.5) * 0.5,
        base.z + (Math.random() - 0.5) * 0.3
      );
    } else {
      camera.position.lerp(base, Math.min(1, delta * 3));
    }
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function MeteorCinematic() {
  const router = useRouter();
  const meteorRef = useRef<THREE.Group>(null);
  const shakeUntil = useRef(0);
  const [flash, setFlash] = useState(0); // 0..1 opacity
  const [blackout, setBlackout] = useState(false);
  const firedRef = useRef(false);

  useEffect(() => {
    const p0 = new THREE.Vector3(-16, 10, -34);
    const p1 = new THREE.Vector3(-5, 3, -14);
    const p2 = new THREE.Vector3(2.5, -0.6, 3);
    const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const pos = new THREE.Vector3();

    const tl = gsap.timeline();
    tl.to({ t: 0 }, {
      t: 1,
      duration: 2.7,
      ease: "power2.in",
      onUpdate() {
        const t = this.targets()[0].t as number;
        curve.getPoint(t, pos);
        if (meteorRef.current) {
          meteorRef.current.position.copy(pos);
          meteorRef.current.scale.setScalar(0.35 + t * 1.15);
        }
      },
    });

    tl.call(() => {
      if (firedRef.current) return;
      firedRef.current = true;
      setFlash(1);
      shakeUntil.current = performance.now() + 650;
      sound.boom();
    });

    tl.to({}, { duration: 0.55 });
    tl.call(() => setBlackout(true));
    tl.to({}, { duration: 0.35 });
    tl.call(() => router.push("/betrayed"));

    return () => {
      tl.kill();
    };
  }, [router]);

  useEffect(() => {
    useGLTF.preload("/models/meteor.glb", DRACO);
  }, []);

  return (
    <div className="screen" style={{ background: "#000" }}>
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.4, 9], fov: 55 }}
        gl={{ antialias: true, powerPreference: "low-power" }}
      >
        <color attach="background" args={["#000000"]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[6, 8, 4]} intensity={1.4} />
        <Stars radius={120} depth={50} count={2600} factor={3} saturation={0} fade speed={0.6} />
        <Meteor groupRef={meteorRef} />
        <Trail
          target={meteorRef as unknown as React.RefObject<THREE.Object3D>}
          width={5}
          length={7}
          decay={1.6}
          color={"#ff7733"}
          attenuation={(w) => w * w}
        />
        <ShakingCamera shakeUntil={shakeUntil} />
      </Canvas>
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: "#fff",
          opacity: flash,
          transition: flash > 0 ? "opacity 0.9s ease-out" : undefined,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: blackout ? "all" : "none",
          background: "#000",
          opacity: blackout ? 1 : 0,
          transition: "opacity 0.35s ease-in",
        }}
      />
    </div>
  );
}
