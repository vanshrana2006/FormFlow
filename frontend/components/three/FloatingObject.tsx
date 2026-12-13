"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface FloatingObjectProps {
  reducedMotion?: boolean;
}

const VERTEX_SHADER = `
  uniform float uTime;
  uniform vec2 uPointer;
  varying float vElev;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float d = distance(uv, uPointer * 0.5 + 0.5);
    float wave1 = sin(pos.x * 0.9 + uTime * 0.65) * cos(pos.y * 0.7 - uTime * 0.45) * 0.55;
    float wave2 = sin(pos.x * 1.8 - pos.y * 1.4 + uTime * 0.9) * 0.22;
    float ripple = exp(-d * 3.6) * sin(d * 18.0 - uTime * 2.4) * 0.42;
    float elev = wave1 + wave2 + ripple;
    pos.z += elev;
    vElev = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  varying float vElev;
  varying vec2 vUv;

  void main() {
    float contour = abs(fract(vElev * 9.0) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.065, contour);

    vec3 baseCol = vec3(0.031, 0.031, 0.039);
    vec3 lineCol = mix(vec3(0.169, 0.349, 1.0), vec3(0.831, 1.0, 0.0), smoothstep(0.1, 0.85, vElev + 0.4));
    lineCol = mix(lineCol, vec3(1.0, 0.239, 0.0), smoothstep(0.65, 1.0, sin(vUv.x * 4.0 + uTime * 0.3) * 0.5 + 0.5) * 0.35);

    float edgeFade = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                   * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);

    vec3 finalCol = mix(baseCol, lineCol, line * 0.72 * edgeFade);
    gl_FragColor = vec4(finalCol, clamp(line * 0.85 * edgeFade + 0.12, 0.0, 0.95));
  }
`;

export function FloatingObject({ reducedMotion = false }: FloatingObjectProps) {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const packetARef = useRef<THREE.Mesh>(null);
  const packetBRef = useRef<THREE.Mesh>(null);
  const packetCRef = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  const { splineA, splineB, lineGeoA, lineGeoB } = useMemo(() => {
    const sA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-7, -1.6, 0.5),
      new THREE.Vector3(-2.5, 0.6, 1.6),
      new THREE.Vector3(2.2, -0.4, 1.2),
      new THREE.Vector3(7, 1.9, -0.2),
    ]);
    const sB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.5, 1.8, -0.8),
      new THREE.Vector3(-1.8, -0.8, 1.4),
      new THREE.Vector3(3.0, 0.9, 1.5),
      new THREE.Vector3(6.8, -1.2, 0.2),
    ]);
    return {
      splineA: sA,
      splineB: sB,
      lineGeoA: new THREE.BufferGeometry().setFromPoints(sA.getPoints(80)),
      lineGeoB: new THREE.BufferGeometry().setFromPoints(sB.getPoints(80)),
    };
  }, []);

  useFrame((state, delta) => {
    if (shaderRef.current) {
      if (!reducedMotion) {
        shaderRef.current.uniforms.uTime.value += delta;
      }
      shaderRef.current.uniforms.uPointer.value.lerp(pointer, 0.08);
    }

    const t = state.clock.elapsedTime;
    if (!reducedMotion) {
      if (packetARef.current) {
        const p = splineA.getPointAt((t * 0.12) % 1);
        packetARef.current.position.copy(p);
        packetARef.current.rotation.y += delta * 1.4;
      }
      if (packetBRef.current) {
        const p = splineB.getPointAt(((t * 0.09) + 0.35) % 1);
        packetBRef.current.position.copy(p);
        packetBRef.current.rotation.x += delta * 1.2;
      }
      if (packetCRef.current) {
        const p = splineA.getPointAt(((t * 0.12) + 0.5) % 1);
        packetCRef.current.position.copy(p);
      }
    }
  });

  return (
    <group position={[0.4, -0.2, -0.5]}>
      {/* GLSL Topographic Contours Plane */}
      <mesh rotation={[-Math.PI / 2.6, 0, -0.15]} position={[0, -0.7, -1.2]}>
        <planeGeometry args={[16, 10, 96, 64]} />
        <shaderMaterial
          ref={shaderRef}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Architectural Spline Trajectories */}
      <lineSegments geometry={lineGeoA}>
        <lineBasicMaterial color="#2B59FF" transparent opacity={0.48} />
      </lineSegments>
      <lineSegments geometry={lineGeoB}>
        <lineBasicMaterial color="#F4F3EE" transparent opacity={0.22} />
      </lineSegments>

      {/* Travelling Telemetry Data Packets */}
      <mesh ref={packetARef}>
        <boxGeometry args={[0.14, 0.14, 0.14]} />
        <meshBasicMaterial color="#D4FF00" />
      </mesh>
      <mesh ref={packetBRef}>
        <boxGeometry args={[0.12, 0.12, 0.12]} />
        <meshBasicMaterial color="#FF3D00" />
      </mesh>
      <mesh ref={packetCRef}>
        <boxGeometry args={[0.11, 0.11, 0.11]} />
        <meshBasicMaterial color="#2B59FF" />
      </mesh>
    </group>
  );
}
