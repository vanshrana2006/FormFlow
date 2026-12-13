"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ScrollSceneProps {
  progress: number;
  reducedMotion?: boolean;
}

const SLAB_NODES: Array<{
  scattered: [number, number, number];
  assembled: [number, number, number];
  size: [number, number, number];
  color: string;
}> = [
  { scattered: [-2.8, 1.9, -1.0], assembled: [0, 0.9, 0.25], size: [1.7, 0.22, 0.14], color: "#F4F3EE" },
  { scattered: [2.9, 1.3, 1.1], assembled: [0, 0.45, 0.25], size: [1.45, 0.22, 0.14], color: "#2B59FF" },
  { scattered: [-2.6, -1.2, 1.4], assembled: [0, 0.0, 0.25], size: [1.7, 0.22, 0.14], color: "#27272A" },
  { scattered: [2.5, -1.7, -0.9], assembled: [0, -0.45, 0.25], size: [1.25, 0.22, 0.14], color: "#D4FF00" },
  { scattered: [0.0, 2.3, -1.6], assembled: [0, -0.9, 0.25], size: [0.95, 0.22, 0.14], color: "#FF3D00" },
];

export function ScrollScene({ progress, reducedMotion = false }: ScrollSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const frameRef = useRef<THREE.Mesh>(null);

  const clamped = useMemo(() => Math.min(1, Math.max(0, progress)), [progress]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const assembleFactor = THREE.MathUtils.smoothstep(clamped, 0.15, 0.78);

    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y =
        THREE.MathUtils.lerp(-0.4, 0.35, clamped) + Math.sin(t * 0.3) * 0.05;
    }

    if (frameRef.current) {
      const s = THREE.MathUtils.lerp(0.65, 1.0, assembleFactor);
      frameRef.current.scale.set(s, s, 1);
    }

    SLAB_NODES.forEach((item, idx) => {
      const mesh = meshRefs.current[idx];
      if (!mesh) return;
      mesh.position.set(
        THREE.MathUtils.lerp(item.scattered[0], item.assembled[0], assembleFactor),
        THREE.MathUtils.lerp(item.scattered[1], item.assembled[1], assembleFactor),
        THREE.MathUtils.lerp(item.scattered[2], item.assembled[2], assembleFactor)
      );
      const rot = (1 - assembleFactor) * (idx % 2 === 0 ? 0.85 : -0.85);
      mesh.rotation.set(rot * 0.35, rot, rot * 0.15);
    });
  });

  return (
    <group ref={groupRef}>
      {/* Wireframe Architectural Chassis */}
      <mesh ref={frameRef}>
        <boxGeometry args={[2.1, 2.55, 0.35]} />
        <meshBasicMaterial color="#52525b" wireframe transparent opacity={0.35} />
      </mesh>

      {SLAB_NODES.map((item, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          position={item.scattered}
        >
          <boxGeometry args={item.size} />
          <meshStandardMaterial
            color={item.color}
            roughness={0.3}
            metalness={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}
