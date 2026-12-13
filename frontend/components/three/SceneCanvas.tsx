"use client";

import React, { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { WebGLErrorBoundary, detectWebGLSupport } from "@/components/three/webglSupport";

interface SceneCanvasProps {
  children: React.ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  fallbackTitle?: string;
}

export function CosmicFallback({
  title = "Interactive Spatial Architecture",
}: {
  title?: string;
}) {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#08080A]"
      role="img"
      aria-label={title}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none h-full w-full opacity-35"
        viewBox="0 0 800 500"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id="ff-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(244,243,238,0.12)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="800" height="500" fill="url(#ff-grid)" />
        <path
          d="M 40 360 Q 240 210 430 280 T 760 150"
          fill="none"
          stroke="#2B59FF"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <path
          d="M 40 240 Q 260 340 480 200 T 760 280"
          fill="none"
          stroke="#D4FF00"
          strokeWidth="1.5"
          opacity="0.7"
        />
        <rect x="424" y="274" width="12" height="12" fill="#D4FF00" />
        <rect x="254" y="290" width="10" height="10" fill="#FF3D00" />
      </svg>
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
            <fog attach="fog" args={["#08080a", 8, 22]} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[6, 8, 6]} intensity={1.6} color="#F4F3EE" />
            <pointLight position={[-6, 3, 4]} intensity={1.8} color="#2B59FF" distance={20} />
            <pointLight position={[6, 2, -2]} intensity={1.2} color="#D4FF00" distance={18} />
            {children}
          </Canvas>
        )}
      </WebGLErrorBoundary>
    </div>
  );
}
