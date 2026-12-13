"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ParticleFieldProps {
  count?: number;
  spread?: number;
  speed?: number;
  reducedMotion?: boolean;
}

export function ParticleField({
  count = 160,
  spread = 18,
  speed = 0.015,
  reducedMotion = false,
}: ParticleFieldProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const inkMuted = new THREE.Color("#52525b");
    const cobalt = new THREE.Color("#2b59ff");
    const volt = new THREE.Color("#d4ff00");
    const vermilion = new THREE.Color("#ff3d00");

    let seed = 8831;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (rand() - 0.5) * spread;
      pos[i3 + 1] = (rand() - 0.5) * (spread * 0.5);
      pos[i3 + 2] = (rand() - 0.5) * spread - 2.0;

      const r = rand();
      const chosen = r < 0.72 ? inkMuted : r < 0.85 ? cobalt : r < 0.94 ? volt : vermilion;
      col[i3] = chosen.r;
      col[i3 + 1] = chosen.g;
      col[i3 + 2] = chosen.b;
    }
    return { positions: pos, colors: col };
  }, [count, spread]);

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    pointsRef.current.rotation.y += delta * speed;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        vertexColors
        transparent
        opacity={0.72}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}
