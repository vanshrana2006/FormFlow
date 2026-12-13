"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type WorldDestinationId =
  | "create"
  | "experience"
  | "connect"
  | "understand";

export interface WorldDestination {
  id: WorldDestinationId;
  index: string;
  label: string;
  tagline: string;
  description: string;
  specCode: string;
  routeLabel: string;
  href: string;
  position: [number, number, number];
  cameraPosition: [number, number, number];
  accentHex: string;
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: "create",
    index: "01",
    label: "CREATE",
    tagline: "Structural Studio Canvas",
    description:
      "Author multi-page conversational architectures with 21 field types, drag-and-drop sequence control, and conditional branching.",
    specCode: "MOD // BUILDER-CAD",
    routeLabel: "Open Studio Builder",
    href: "/dashboard",
    position: [-4.0, 0.1, -0.4],
    cameraPosition: [-3.1, 1.9, 5.2],
    accentHex: "#D4FF00",
  },
  {
    id: "experience",
    index: "02",
    label: "EXPERIENCE",
    tagline: "One-Prompt Focus Stage",
    description:
      "Every question fills a calibrated editorial stage with instant keyboard navigation, validation states, and resilient submission.",
    specCode: "MOD // STAGE-PLAYER",
    routeLabel: "Try Seeded Public Survey",
    href: "/form/custfeed",
    position: [-1.3, 0.4, 1.2],
    cameraPosition: [-0.9, 1.8, 5.6],
    accentHex: "#2B59FF",
  },
  {
    id: "connect",
    index: "03",
    label: "CONNECT",
    tagline: "Signal Dispatch & CRM Sync",
    description:
      "Route incoming answers automatically into contact profiles, outbound REST webhooks, automation workflows, and hosted landing pages.",
    specCode: "MOD // RELAY-NET",
    routeLabel: "Configure Integrations",
    href: "/integrations",
    position: [1.4, 0.15, -0.6],
    cameraPosition: [1.2, 1.75, 5.4],
    accentHex: "#FF3D00",
  },
  {
    id: "understand",
    index: "04",
    label: "UNDERSTAND",
    tagline: "Telemetry & Response Matrix",
    description:
      "Inspect completion velocity, option breakdowns, individual answer records, and formula-safe CSV exports derived live from PostgreSQL.",
    specCode: "MOD // TELEMETRY",
    routeLabel: "Explore Live Insights",
    href: "/insights",
    position: [4.1, 0.3, 0.8],
    cameraPosition: [3.4, 1.95, 5.3],
    accentHex: "#00C47D",
  },
];

interface MonumentProps {
  dest: WorldDestination;
  active: boolean;
  onSelect: (id: WorldDestinationId) => void;
  reducedMotion?: boolean;
}

function ArchitecturalMonument({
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
    const targetScale = active ? 1.16 : hovered ? 1.08 : 0.96;
    groupRef.current.scale.lerp(
      new THREE.Vector3(targetScale, targetScale, targetScale),
      1 - Math.exp(-delta * 8)
    );
    if (!reducedMotion) {
      groupRef.current.position.y =
        dest.position[1] + (active ? 0.18 : 0) + Math.sin(t * 1.1 + dest.position[0]) * 0.05;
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
      {/* Architectural Base Registration Plate */}
      <mesh position={[0, -0.78, 0]}>
        <boxGeometry args={[1.4, 0.04, 1.4]} />
        <meshStandardMaterial
          color={active ? dest.accentHex : "#1c1c22"}
          emissive={active ? dest.accentHex : "#000000"}
          emissiveIntensity={active ? 0.45 : 0}
          roughness={0.4}
          metalness={0.7}
        />
      </mesh>

      {dest.id === "create" && (
        <group>
          {/* Stacked Modular Form Slabs + Vertical Index Fin */}
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              position={[i * 0.08 - 0.08, -0.35 + i * 0.3, 0]}
              rotation={[0, i * 0.14, 0]}
            >
              <boxGeometry args={[1.05, 0.14, 0.72]} />
              <meshStandardMaterial
                color={i === 2 && active ? "#D4FF00" : "#e4e4e7"}
                roughness={0.28}
                metalness={0.35}
              />
            </mesh>
          ))}
          <mesh position={[-0.62, 0.05, 0]}>
            <boxGeometry args={[0.06, 0.95, 0.06]} />
            <meshBasicMaterial color={dest.accentHex} />
          </mesh>
        </group>
      )}

      {dest.id === "experience" && (
        <group rotation={[0.12, -0.25, 0]}>
          {/* Tilted Conversational Stage Monolith */}
          <mesh>
            <boxGeometry args={[1.05, 1.25, 0.1]} />
            <meshStandardMaterial color="#18181b" roughness={0.22} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.25, 0.07]}>
            <boxGeometry args={[0.72, 0.14, 0.03]} />
            <meshBasicMaterial color="#F4F3EE" />
          </mesh>
          <mesh position={[-0.12, -0.05, 0.07]}>
            <boxGeometry args={[0.48, 0.08, 0.03]} />
            <meshBasicMaterial color={dest.accentHex} />
          </mesh>
          <mesh position={[-0.22, -0.35, 0.07]}>
            <boxGeometry args={[0.28, 0.14, 0.04]} />
            <meshBasicMaterial color="#D4FF00" />
          </mesh>
        </group>
      )}

      {dest.id === "connect" && (
        <group>
          {/* Dual Relay Towers & Data Crossbar */}
          <mesh position={[-0.38, -0.05, 0]}>
            <boxGeometry args={[0.26, 1.15, 0.26]} />
            <meshStandardMaterial color="#27272a" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0.38, 0.1, 0]}>
            <boxGeometry args={[0.26, 0.85, 0.26]} />
            <meshStandardMaterial color="#e4e4e7" roughness={0.25} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.25, 0]} rotation={[0, 0, 0.18]}>
            <boxGeometry args={[0.95, 0.08, 0.08]} />
            <meshBasicMaterial color={dest.accentHex} />
          </mesh>
        </group>
      )}

      {dest.id === "understand" && (
        <group position={[0, -0.65, 0]}>
          {/* Rising 5-Column Architectural Telemetry Matrix */}
          {[0.32, 0.65, 0.92, 1.25, 0.78].map((h, i) => (
            <group key={i} position={[(i - 2) * 0.24, 0, 0]}>
              <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={[0.16, h, 0.22]} />
                <meshStandardMaterial
                  color={i === 3 ? "#f4f3ee" : "#27272a"}
                  roughness={0.25}
                  metalness={0.65}
                />
              </mesh>
              <mesh position={[0, h + 0.04, 0]}>
                <boxGeometry args={[0.16, 0.04, 0.22]} />
                <meshBasicMaterial color={i === 3 || active ? dest.accentHex : "#2B59FF"} />
              </mesh>
            </group>
          ))}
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
  const spineGeometry = useMemo(() => {
    const pts = WORLD_DESTINATIONS.map((d) => new THREE.Vector3(d.position[0], -0.78, d.position[2]));
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  return (
    <group>
      {/* CAD Architectural Grid Floor */}
      <gridHelper args={[24, 24, "#3f3f46", "#18181b"]} position={[0, -0.82, 0]} />

      {/* Floor Datum Connector */}
      <lineSegments geometry={spineGeometry}>
        <lineBasicMaterial color="#D4FF00" transparent opacity={0.55} />
      </lineSegments>

      {WORLD_DESTINATIONS.map((dest) => (
        <ArchitecturalMonument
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
