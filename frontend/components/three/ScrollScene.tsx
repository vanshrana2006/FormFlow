"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ScrollSceneProps {
  progress: number;
  reducedMotion?: boolean;
}

const SHARD_LAYOUTS: Array<{
  scattered: [number, number, number];
  assembled: [number, number, number];
  color: string;
}> = [
  { scattered: [-3.2, 1.8, -1.4], assembled: [-0.85, 0.72, 0.15], color: "#8b5cf6" },
  { scattered: [3.4, 1.5, -1.8], assembled: [0.85, 0.72, 0.15], color: "#38bdf8" },
  { scattered: [-3.5, -1.3, 0.8], assembled: [-0.85, 0, 0.15], color: "#a855f7" },
  { scattered: [3.1, -1.6, 1.0], assembled: [0.85, 0, 0.15], color: "#6366f1" },
  { scattered: [-1.4, 2.3, 1.7], assembled: [-0.85, -0.72, 0.15], color: "#22d3ee" },
  { scattered: [1.5, -2.1, -1.2], assembled: [0.85, -0.72, 0.15], color: "#c084fc" },
];

export function ScrollScene({ progress, reducedMotion = false }: ScrollSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const shardRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ringRef = useRef<THREE.Mesh>(null);

  const clamped = useMemo(() => Math.min(1, Math.max(0, progress)), [progress]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    // Assemble phase ramps smoothly between 0.15 and 0.75 scroll progress
    const assembleFactor = THREE.MathUtils.smoothstep(clamped, 0.12, 0.78);

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y =
        THREE.MathUtils.lerp(-0.45, 0.45, clamped) + Math.sin(t * 0.35) * 0.08;
    }

    if (ringRef.current) {
      const s = THREE.MathUtils.lerp(0.65, 1.15, assembleFactor);
      ringRef.current.scale.set(s, s, s);
      if (!reducedMotion) {
        ringRef.current.rotation.z += delta * 0.35;
      }
    }

    SHARD_LAYOUTS.forEach((item, idx) => {
      const mesh = shardRefs.current[idx];
      if (!mesh) return;
      const x = THREE.MathUtils.lerp(item.scattered[0], item.assembled[0], assembleFactor);
      const y = THREE.MathUtils.lerp(item.scattered[1], item.assembled[1], assembleFactor);
      const z = THREE.MathUtils.lerp(item.scattered[2], item.assembled[2], assembleFactor);

      mesh.position.set(x, y, z);
      const rot = (1 - assembleFactor) * (idx % 2 === 0 ? 0.9 : -0.9);
      mesh.rotation.set(rot * 0.6, rot, rot * 0.3);
    });
  });

  return (
    <group ref={groupRef}>
      {/* Central Architectural Spine */}
      <mesh>
        <boxGeometry args={[1.15, 2.2, 0.16]} />
        <meshPhysicalMaterial
          color="#0f172a"
          emissive="#4c1d95"
          emissiveIntensity={0.45}
          clearcoat={1}
          roughness={0.14}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* Transforming Glass Question Shards */}
      {SHARD_LAYOUTS.map((item, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            shardRefs.current[idx] = el;
          }}
          position={item.scattered}
        >
          <boxGeometry args={[1.2, 0.48, 0.09]} />
          <meshPhysicalMaterial
            color="#1e1b4b"
            emissive={item.color}
            emissiveIntensity={0.62}
            clearcoat={1}
            roughness={0.12}
            transparent
            opacity={0.84}
          />
        </mesh>
      ))}

      {/* Orbital Assembly Halo */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.25, 0]}>
        <torusGeometry args={[2.25, 0.028, 16, 80]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={1.2}
        />
      </mesh>
    </group>
  );
}
