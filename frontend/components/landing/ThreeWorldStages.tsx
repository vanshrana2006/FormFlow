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
      cameraPosition={[0, 0.25, 7.6]}
      fov={44}
      fallbackTitle="FormFlow 3D Orbital Hero"
    >
      <CameraController
        targetPosition={[0, 0.25, 7.6]}
        targetLookAt={[0.7, 0.05, 0]}
        pointerParallax={0.85}
        reducedMotion={reduced}
      />
      <ParticleField count={320} spread={17} speed={0.035} reducedMotion={reduced} />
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
      cameraPosition={[0, 1.35, 6.2]}
      fov={45}
      fallbackTitle="FormFlow 5-Destination Interactive 3D Universe"
    >
      <CameraController
        targetPosition={active.cameraPosition}
        targetLookAt={active.position}
        pointerParallax={0.45}
        reducedMotion={reduced}
      />
      <ParticleField count={260} spread={18} speed={0.025} reducedMotion={reduced} />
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
  const camZ = 7.4 - Math.min(1, Math.max(0, progress)) * 1.4;

  return (
    <SceneCanvas
      className="h-full w-full"
      cameraPosition={[0, 0.2, 7.4]}
      fov={44}
      fallbackTitle="Scroll Choreography 3D Assembly"
    >
      <CameraController
        targetPosition={[0, 0.2, camZ]}
        targetLookAt={[0, 0, 0]}
        pointerParallax={0.35}
        reducedMotion={reduced}
      />
      <ParticleField count={200} spread={15} speed={0.03} reducedMotion={reduced} />
      <ScrollScene progress={progress} reducedMotion={reduced} />
    </SceneCanvas>
  );
}
