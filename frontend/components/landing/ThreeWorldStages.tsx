"use client";

import React from "react";
import { useReducedMotion } from "framer-motion";
import { CameraController } from "@/components/three/CameraController";
import { FloatingObject } from "@/components/three/FloatingObject";
import {
  InteractiveWorld,
  WORLD_DESTINATIONS,
  type WorldDestinationId,
} from "@/components/three/InteractiveWorld";
import { ParticleField } from "@/components/three/ParticleField";
import { SceneCanvas } from "@/components/three/SceneCanvas";
import { ScrollScene } from "@/components/three/ScrollScene";

export function HeroThreeStage() {
  const reduced = Boolean(useReducedMotion());

  return (
    <SceneCanvas
      className="h-full w-full"
      cameraPosition={[0, 0.35, 7.2]}
      fov={44}
      fallbackTitle="FormFlow GLSL Topographic Telemetry Field"
    >
      <CameraController
        targetPosition={[0, 0.35, 7.2]}
        targetLookAt={[0.3, -0.1, 0]}
        pointerParallax={0.7}
        reducedMotion={reduced}
      />
      <ParticleField count={150} spread={17} speed={0.015} reducedMotion={reduced} />
      <FloatingObject reducedMotion={reduced} />
    </SceneCanvas>
  );
}

export function WorldThreeStage({
  selectedId,
  onSelect,
}: {
  selectedId: WorldDestinationId;
  onSelect: (id: WorldDestinationId) => void;
}) {
  const reduced = Boolean(useReducedMotion());
  const active =
    WORLD_DESTINATIONS.find((d) => d.id === selectedId) || WORLD_DESTINATIONS[0];

  return (
    <SceneCanvas
      className="h-full w-full"
      cameraPosition={[-3.1, 1.9, 5.2]}
      fov={42}
      fallbackTitle="FormFlow 4-Module Architectural 3D Atlas"
    >
      <CameraController
        targetPosition={active.cameraPosition}
        targetLookAt={active.position}
        pointerParallax={0.38}
        reducedMotion={reduced}
      />
      <ParticleField count={120} spread={16} speed={0.01} reducedMotion={reduced} />
      <InteractiveWorld
        selectedId={selectedId}
        onSelect={onSelect}
        reducedMotion={reduced}
      />
    </SceneCanvas>
  );
}

export function ScrollThreeStage({ progress }: { progress: number }) {
  const reduced = Boolean(useReducedMotion());
  const camZ = 6.2 - Math.min(1, Math.max(0, progress)) * 1.1;

  return (
    <SceneCanvas
      className="h-full w-full"
      cameraPosition={[0, 0.1, 6.2]}
      fov={42}
      fallbackTitle="Scroll-Controlled Architectural Assembly"
    >
      <CameraController
        targetPosition={[0, 0.1, camZ]}
        targetLookAt={[0, 0, 0]}
        pointerParallax={0.28}
        reducedMotion={reduced}
      />
      <ScrollScene progress={progress} reducedMotion={reduced} />
    </SceneCanvas>
  );
}
