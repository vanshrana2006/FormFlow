"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraControllerProps {
  targetPosition?: [number, number, number];
  targetLookAt?: [number, number, number];
  pointerParallax?: number;
  reducedMotion?: boolean;
}

export function CameraController({
  targetPosition = [0, 0.3, 8.2],
  targetLookAt = [0, 0, 0],
  pointerParallax = 0.75,
  reducedMotion = false,
}: CameraControllerProps) {
  const { camera, pointer } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...targetPosition));
  const currentLookAt = useRef(new THREE.Vector3(...targetLookAt));
  const desiredLookAt = useRef(new THREE.Vector3(...targetLookAt));

  useFrame((_, delta) => {
    const px = reducedMotion ? 0 : pointer.x * pointerParallax;
    const py = reducedMotion ? 0 : pointer.y * (pointerParallax * 0.55);

    desiredPos.current.set(
      targetPosition[0] + px,
      targetPosition[1] + py,
      targetPosition[2]
    );
    desiredLookAt.current.set(
      targetLookAt[0] + px * 0.2,
      targetLookAt[1] + py * 0.15,
      targetLookAt[2]
    );

    const smoothFactor = reducedMotion ? 1 : 1 - Math.exp(-delta * 4.5);
    camera.position.lerp(desiredPos.current, smoothFactor);
    currentLookAt.current.lerp(desiredLookAt.current, smoothFactor);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
