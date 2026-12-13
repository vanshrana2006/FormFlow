"use client";

import React, { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type WorldDestinationId =
  | "create"
  | "experience"
  | "connect"
  | "analyze"
  | "automate";

export interface WorldDestination {
  id: WorldDestinationId;
  label: string;
  tagline: string;
  description: string;
  routeLabel: string;
  href: string;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  accentHex: string;
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: "create",
    label: "CREATE",
    tagline: "Visual Studio Builder",
    description:
      "Compose multi-page conversational flows with 20+ question types, drag-and-drop ordering, and real-time design controls.",
    routeLabel: "Open Studio Builder",
    href: "/dashboard",
    position: [-4.8, 0.35, -1.2],
    cameraPosition: [-3.9, 1.35, 5.2],
    accentHex: "#8B5CF6",
  },
  {
    id: "experience",
    label: "EXPERIENCE",
    tagline: "Fluid Respondent Stage",
    description:
      "One focused prompt at a time with instant keyboard navigation, validation, custom themes, and persistent progress.",
    routeLabel: "Launch Live Demo Form",
    href: "/form/custfeed",
    position: [-2.3, 0.8, 1.5],
    cameraPosition: [-1.8, 1.4, 5.8],
    accentHex: "#38BDF8",
  },
  {
    id: "connect",
    label: "CONNECT",
    tagline: "Incoming Signals & Contacts",
    description:
      "Stream public submissions into structured contact profiles, CRM webhooks, REST endpoints, and landing pages.",
    routeLabel: "Explore Integrations",
    href: "/integrations",
    position: [0, 0.15, -0.5],
    cameraPosition: [0, 1.25, 5.5],
    accentHex: "#A855F7",
  },
  {
    id: "analyze",
    label: "ANALYZE",
    tagline: "Live Response Telemetry",
    description:
      "Inspect question-level distributions, completion velocity, individual transcripts, and sanitized CSV exports.",
    routeLabel: "View Insights",
    href: "/insights",
    position: [2.45, 0.65, 1.25],
    cameraPosition: [2.1, 1.35, 5.6],
    accentHex: "#6366F1",
  },
  {
    id: "automate",
    label: "AUTOMATE",
    tagline: "Idempotent Workflows",
    description:
      "Trigger tagging, contact enrichment, notifications, and retry-safe actions automatically when answers arrive.",
    routeLabel: "Inspect Automations",
    href: "/automations",
    position: [4.85, 0.3, -1.3],
    cameraPosition: [4.0, 1.35, 5.2],
    accentHex: "#22D3EE",
  },
];

interface MonumentProps {
  dest: WorldDestination;
  active: boolean;
  onSelect: (id: WorldDestinationId) => void;
  reducedMotion?: boolean;
}

function DestinationMonument({
  dest,
  active,
  onSelect,
  reducedMotion,
}: MonumentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const targetScale = active ? 1.2 : hovered ? 1.12 : 0.96;
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      1 - Math.exp(-delta * 7)
    );
    if (!reducedMotion) {
      groupRef.current.position.y =
        dest.position[1] + Math.sin(t * 1.4 + dest.position[0]) * 0.11;
      groupRef.current.rotation.y += delta * (active ? 0.55 : 0.25);
    }
  });

  return (
    <group
      ref={groupRef}
      position={dest.position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(dest.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {/* Pedestal Halo Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.82, 0]}>
        <torusGeometry args={[0.72, active ? 0.038 : 0.022, 12, 48]} />
        <meshStandardMaterial
          color={dest.accentHex}
          emissive={dest.accentHex}
          emissiveIntensity={active ? 1.8 : 0.85}
        />
      </mesh>

      {/* Distinct 3D Sculptural Architecture per Destination */}
      {dest.id === "create" && (
        <group>
          <mesh position={[0, 0.24, 0]} rotation={[0.1, 0.2, 0]}>
            <boxGeometry args={[0.92, 0.22, 0.62]} />
            <meshPhysicalMaterial
              color="#312e81"
              emissive={dest.accentHex}
              emissiveIntensity={active ? 0.9 : 0.4}
              clearcoat={1}
              roughness={0.15}
            />
          </mesh>
          <mesh position={[0.08, -0.06, 0.08]} rotation={[-0.08, -0.15, 0]}>
            <boxGeometry args={[1.05, 0.22, 0.68]} />
            <meshPhysicalMaterial
              color="#1e1b4b"
              emissive="#6366f1"
              emissiveIntensity={0.45}
              clearcoat={1}
              roughness={0.15}
            />
          </mesh>
          <mesh position={[-0.05, -0.36, -0.05]}>
            <boxGeometry args={[0.85, 0.2, 0.56]} />
            <meshPhysicalMaterial
              color="#0f172a"
              emissive={dest.accentHex}
              emissiveIntensity={0.35}
              clearcoat={1}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}

      {dest.id === "experience" && (
        <group>
          <mesh rotation={[0.15, 0.35, 0]}>
            <boxGeometry args={[0.95, 1.15, 0.12]} />
            <meshPhysicalMaterial
              color="#0c4a6e"
              emissive={dest.accentHex}
              emissiveIntensity={active ? 0.95 : 0.45}
              clearcoat={1}
              roughness={0.1}
              transparent
              opacity={0.86}
            />
          </mesh>
          <mesh position={[0, 0, 0.14]}>
            <octahedronGeometry args={[0.26, 0]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive={dest.accentHex}
              emissiveIntensity={1.5}
            />
          </mesh>
        </group>
      )}

      {dest.id === "connect" && (
        <group>
          <mesh>
            <dodecahedronGeometry args={[0.52, 0]} />
            <meshPhysicalMaterial
              color="#581c87"
              emissive={dest.accentHex}
              emissiveIntensity={active ? 1.1 : 0.5}
              clearcoat={1}
              roughness={0.12}
            />
          </mesh>
          {[0, 1, 2].map((idx) => {
            const angle = (idx * Math.PI * 2) / 3;
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * 0.78, 0.12 * (idx - 1), Math.sin(angle) * 0.78]}
              >
                <sphereGeometry args={[0.13, 16, 16]} />
                <meshStandardMaterial
                  color="#f5d0fe"
                  emissive={dest.accentHex}
                  emissiveIntensity={1.5}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {dest.id === "analyze" && (
        <group position={[0, -0.35, 0]}>
          {[0.38, 0.78, 1.05, 0.62].map((h, i) => (
            <mesh key={i} position={[(i - 1.5) * 0.28, h / 2, 0]}>
              <boxGeometry args={[0.18, h, 0.18]} />
              <meshPhysicalMaterial
                color="#312e81"
                emissive={dest.accentHex}
                emissiveIntensity={active ? 0.95 : 0.45}
                clearcoat={1}
                roughness={0.16}
              />
            </mesh>
          ))}
        </group>
      )}

      {dest.id === "automate" && (
        <group>
          <mesh rotation={[0.45, 0.25, 0]}>
            <torusGeometry args={[0.46, 0.11, 16, 48]} />
            <meshPhysicalMaterial
              color="#164e63"
              emissive={dest.accentHex}
              emissiveIntensity={active ? 1.1 : 0.48}
              metalness={0.65}
              roughness={0.16}
            />
          </mesh>
          <mesh rotation={[-0.55, 0.5, 0]} position={[0.22, -0.1, 0]}>
            <torusGeometry args={[0.32, 0.085, 16, 48]} />
            <meshPhysicalMaterial
              color="#312e81"
              emissive="#a855f7"
              emissiveIntensity={0.8}
              metalness={0.65}
              roughness={0.16}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

interface InteractiveWorldProps {
  selectedId: WorldDestinationId;
  onSelect: (id: WorldDestinationId) => void;
  reducedMotion?: boolean;
}

export function InteractiveWorld({
  selectedId,
  onSelect,
  reducedMotion = false,
}: InteractiveWorldProps) {
  const linePoints = useMemo(() => {
    const pts = WORLD_DESTINATIONS.map((d) => new THREE.Vector3(...d.position));
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  return (
    <group>
      {/* Subtle spatial floor grid */}
      <gridHelper
        args={[26, 26, "#4c1d95", "#1e1b4b"]}
        position={[0, -1.25, 0]}
      />

      {/* Constellation Spine Line connecting the 5 destinations */}
      <lineSegments geometry={linePoints}>
        <lineBasicMaterial color="#6366f1" transparent opacity={0.45} />
      </lineSegments>

      {WORLD_DESTINATIONS.map((dest) => (
        <DestinationMonument
          key={dest.id}
          dest={dest}
          active={dest.id === selectedId}
          onSelect={onSelect}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}
