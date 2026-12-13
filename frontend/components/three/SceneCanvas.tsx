"use client";

import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Sparkles } from "lucide-react";
import { WebGLErrorBoundary, detectWebGLSupport } from "@/components/three/webglSupport";

interface SceneCanvasProps {
  children: React.ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  fallbackTitle?: string;
}

export function CosmicFallback({
  title = "Interactive Spatial Canvas",
}: {
  title?: string;
}) {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-cosmos"
      role="img"
      aria-label={title}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-[#7C3AED]/25 blur-[90px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-[#38BDF8]/20 blur-[90px]"
      />
      <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-2xl shadow-[0_0_60px_-10px_rgba(139,92,246,0.5)]">
        <Sparkles className="h-9 w-9 text-[#C4B5FD]" />
      </div>
    </div>
  );
}

export function SceneCanvas({
  children,
  className = "",
  cameraPosition = [0, 0.3, 8.2],
  fov = 45,
  fallbackTitle,
}: SceneCanvasProps) {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    setWebglSupported(detectWebGLSupport());
  }, []);

  if (webglSupported === false || contextLost) {
    return (
      <div className={className}>
        <CosmicFallback title={fallbackTitle} />
      </div>
    );
  }

  return (
    <div className={className}>
      <WebGLErrorBoundary fallback={<CosmicFallback title={fallbackTitle} />}>
        {webglSupported && (
          <Canvas
            dpr={[1, 1.75]}
            camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: "high-performance",
            }}
            onCreated={({ gl }) => {
              const dom = gl.domElement;
              const onLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              dom.addEventListener("webglcontextlost", onLost, false);
            }}
          >
            <fog attach="fog" args={["#05050a", 8, 24]} />
            <ambientLight intensity={0.45} />
            <directionalLight
              position={[6, 8, 6]}
              intensity={1.45}
              color="#e0e7ff"
            />
            <pointLight
              position={[-6, -3, 4]}
              intensity={2.4}
              color="#8b5cf6"
              distance={22}
            />
            <pointLight
              position={[6, 2, -3]}
              intensity={2.1}
              color="#38bdf8"
              distance={22}
            />
            {children}
          </Canvas>
        )}
      </WebGLErrorBoundary>
    </div>
  );
}
