"use client";

import React, { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface FloatingObjectProps {
  reducedMotion?: boolean;
}

export function FloatingObject({ reducedMotion = false }: FloatingObjectProps) {
  const rigRef = useRef<THREE.Group>(null);
  const innerCoreRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const cardARef = useRef<THREE.Mesh>(null);
  const cardBRef = useRef<THREE.Mesh>(null);
  const cardCRef = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();

  useFrame((state, delta) => {
    if (!rigRef.current) return;
    const t = state.clock.elapsedTime;

    if (!reducedMotion) {
      const targetRotY = pointer.x * 0.35 + Math.sin(t * 0.35) * 0.12;
      const targetRotX = -pointer.y * 0.22 + Math.cos(t * 0.28) * 0.07;
      rigRef.current.rotation.y = THREE.MathUtils.lerp(
        rigRef.current.rotation.y,
        targetRotY,
        1 - Math.exp(-delta * 4)
      );
      rigRef.current.rotation.x = THREE.MathUtils.lerp(
        rigRef.current.rotation.x,
        targetRotX,
        1 - Math.exp(-delta * 4)
      );

      if (innerCoreRef.current) {
        innerCoreRef.current.rotation.y += delta * 0.45;
        innerCoreRef.current.rotation.z += delta * 0.25;
      }
      if (ringARef.current) {
        ringARef.current.rotation.z += delta * 0.32;
        ringARef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.5) * 0.14;
      }
      if (ringBRef.current) {
        ringBRef.current.rotation.y -= delta * 0.36;
      }
      if (cardARef.current) {
        cardARef.current.position.y = 0.85 + Math.sin(t * 1.1) * 0.14;
      }
      if (cardBRef.current) {
        cardBRef.current.position.y = -0.65 + Math.cos(t * 1.3 + 1.2) * 0.15;
      }
      if (cardCRef.current) {
        cardCRef.current.position.y = 0.2 + Math.sin(t * 0.9 + 2.4) * 0.16;
      }
    }
  });

  return (
    <group ref={rigRef} position={[1.45, 0.1, 0]}>
      {/* Central Luminescent Octahedral Core */}
      <mesh ref={innerCoreRef}>
        <icosahedronGeometry args={[1.08, 1]} />
        <meshPhysicalMaterial
          color="#6d28d9"
          emissive="#4c1d95"
          emissiveIntensity={0.65}
          metalness={0.25}
          roughness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.08}
          iridescence={0.85}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Wireframe Halo Lattice */}
      <mesh scale={1.36}>
        <icosahedronGeometry args={[1.08, 1]} />
        <meshBasicMaterial
          color="#38bdf8"
          wireframe
          transparent
          opacity={0.22}
        />
      </mesh>

      {/* Orbital Ultraviolet Ring */}
      <mesh ref={ringARef} rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[2.2, 0.032, 16, 96]} />
        <meshStandardMaterial
          color="#a855f7"
          emissive="#8b5cf6"
          emissiveIntensity={1.4}
          roughness={0.2}
          metalness={0.7}
        />
      </mesh>

      {/* Secondary Cyber Blue Orbit */}
      <mesh ref={ringBRef} rotation={[-Math.PI / 4, -0.4, 0.2]}>
        <torusGeometry args={[2.75, 0.022, 14, 96]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={1.2}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Floating Glass Card Shards representing conversational blocks */}
      <mesh ref={cardARef} position={[-2.05, 0.85, 0.7]} rotation={[0.12, 0.35, -0.06]}>
        <boxGeometry args={[1.45, 0.88, 0.07]} />
        <meshPhysicalMaterial
          color="#1e1b4b"
          emissive="#6366f1"
          emissiveIntensity={0.35}
          roughness={0.12}
          metalness={0.15}
          clearcoat={1}
          transparent
          opacity={0.76}
        />
      </mesh>

      <mesh ref={cardBRef} position={[2.0, -0.65, 0.55]} rotation={[-0.1, -0.35, 0.08]}>
        <boxGeometry args={[1.38, 0.82, 0.07]} />
        <meshPhysicalMaterial
          color="#0f172a"
          emissive="#0ea5e9"
          emissiveIntensity={0.4}
          roughness={0.12}
          metalness={0.2}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      <mesh ref={cardCRef} position={[0.25, 0.2, 2.05]} rotation={[0.04, -0.1, 0]}>
        <boxGeometry args={[1.1, 0.42, 0.06]} />
        <meshPhysicalMaterial
          color="#312e81"
          emissive="#a855f7"
          emissiveIntensity={0.55}
          roughness={0.1}
          metalness={0.25}
          transparent
          opacity={0.82}
        />
      </mesh>
    </group>
  );
}
