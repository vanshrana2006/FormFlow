"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BarChart3,
  Compass,
  Layers,
  MousePointerClick,
  Plug,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { GlassPanel } from "@/components/common/GlassPanel";
import { MagneticButton } from "@/components/common/MagneticButton";
import { MotionText } from "@/components/common/MotionText";
import {
  CustomCursor,
  TransitionManager,
} from "@/components/common/TransitionManager";
import { InteractiveFormDemo } from "@/components/landing/InteractiveFormDemo";
import { CosmicFallback } from "@/components/three/SceneCanvas";
import {
  WORLD_DESTINATIONS,
  type WorldDestinationId,
} from "@/components/three/InteractiveWorld";

gsap.registerPlugin(ScrollTrigger);

const HeroThreeStage = dynamic(
  () =>
    import("@/components/landing/ThreeWorldStages").then(
      (mod) => mod.HeroThreeStage
    ),
  {
    ssr: false,
    loading: () => <CosmicFallback title="Loading 3D hero scene" />,
  }
);

const WorldThreeStage = dynamic(
  () =>
    import("@/components/landing/ThreeWorldStages").then(
      (mod) => mod.WorldThreeStage
    ),
  {
    ssr: false,
    loading: () => <CosmicFallback title="Loading 3D universe destinations" />,
  }
);

const ScrollThreeStage = dynamic(
  () =>
    import("@/components/landing/ThreeWorldStages").then(
      (mod) => mod.ScrollThreeStage
    ),
  {
    ssr: false,
    loading: () => <CosmicFallback title="Loading 3D scroll choreography" />,
  }
);

const DEST_ICONS: Record<WorldDestinationId, React.ReactNode> = {
  create: <Layers className="h-4 w-4" />,
  experience: <MousePointerClick className="h-4 w-4" />,
  connect: <Plug className="h-4 w-4" />,
  analyze: <BarChart3 className="h-4 w-4" />,
  automate: <Workflow className="h-4 w-4" />,
};

const STORY_CHAPTERS = [
  {
    step: "01",
    title: "Modular Blocks Snap Into Spatial Flow",
    body: "Start from an idea or AI draft. Drag, reorder, branch, and style every prompt inside a zero-friction dark studio canvas.",
  },
  {
    step: "02",
    title: "Conversational Focus Doubles Completion",
    body: "Respondents experience one luminous question at a time with keyboard shortcuts, live validation, and zero cognitive overload.",
  },
  {
    step: "03",
    title: "Signals Stream Into Contacts & Workflows",
    body: "Every submission feeds live analytics, sanitized CSV exports, CRM webhooks, and idempotent automation pipelines.",
  },
];

export function LandingUniverseClient() {
  const { session } = useAuth();
  const [selectedDest, setSelectedDest] =
    useState<WorldDestinationId>("create");
  const [scrollProgress, setScrollProgress] = useState(0);
  const storyContainerRef = useRef<HTMLDivElement | null>(null);

  const activeDest =
    WORLD_DESTINATIONS.find((d) => d.id === selectedDest) ||
    WORLD_DESTINATIONS[0];

  const primaryCtaHref = session ? "/dashboard" : "/login";

  useEffect(() => {
    const el = storyContainerRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        setScrollProgress(self.progress);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const scrollToWorld = () => {
    const target = document.getElementById("world");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <TransitionManager>
      <CustomCursor />
      <div className="min-h-screen overflow-x-hidden bg-[#05050A] text-[#F8FAFC]">
        {/* Top Floating Glass Navbar */}
        <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.07] bg-[#05050A]/75 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
            <Link href="/" className="group flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white shadow-[0_0_24px_-4px_rgba(124,58,237,0.75)] transition group-hover:scale-105">
                <Layers className="h-4 w-4" />
              </div>
              <span className="text-[15px] font-semibold tracking-tight text-white">
                FormFlow
              </span>
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-7 text-xs font-medium text-[#CBD5E1] md:flex"
            >
              <a href="#world" className="transition hover:text-white">
                3D Universe
              </a>
              <a href="#story" className="transition hover:text-white">
                Architecture
              </a>
              <a href="#demo" className="transition hover:text-white">
                Live Demo
              </a>
              <Link href="/form/custfeed" className="transition hover:text-[#38BDF8]">
                Public Survey
              </Link>
            </nav>

            <div className="flex items-center gap-2.5">
              <Link
                href={session ? "/dashboard" : "/login"}
                className="rounded-full border border-white/[0.14] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#E2E8F0] transition hover:border-white/30 hover:bg-white/[0.09] hover:text-white"
              >
                {session ? "Open Studio" : "Sign in"}
              </Link>
              <Link
                href={primaryCtaHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_22px_-4px_rgba(124,58,237,0.6)] transition hover:brightness-110"
              >
                <span>Start Creating</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* HERO SECTION */}
        <section
          id="hero"
          className="relative flex min-h-screen items-center overflow-hidden pt-20"
        >
          {/* 3D WebGL Background Stage */}
          <div className="absolute inset-0 z-0">
            <HeroThreeStage />
          </div>

          {/* Atmospheric radial readability vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#05050A] via-[#05050A]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-[#05050A] to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-3.5 py-1.5 text-xs font-medium text-[#C4B5FD] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Next-Generation Spatial Form Platform</span>
              </div>

              <MotionText
                as="h1"
                className="mt-6 text-4xl font-semibold leading-[1.04] tracking-[-0.03em] text-white sm:text-6xl lg:text-[68px]"
              >
                Forms are just the beginning.
              </MotionText>

              <MotionText
                as="p"
                delay={0.12}
                className="mt-6 max-w-xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg"
              >
                Create extraordinary experiences. Collect meaningful responses.
                Discover what people really think.
              </MotionText>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <MagneticButton href={primaryCtaHref} variant="primary">
                  <span>Start Creating</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
                <MagneticButton onClick={scrollToWorld} variant="glass">
                  <Compass className="h-4 w-4 text-[#38BDF8]" />
                  <span>Explore FormFlow</span>
                </MagneticButton>
              </div>

              <div className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/[0.1] pt-6">
                <div>
                  <p className="text-xl font-semibold text-white tabular-nums">
                    21+
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Question blocks
                  </p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#38BDF8] tabular-nums">
                    5 Worlds
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Unified studio
                  </p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-[#C4B5FD] tabular-nums">
                    Real-Time
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Analytics &amp; CSV
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 3D WORLD — 5 DESTINATIONS */}
        <section
          id="world"
          className="relative border-t border-white/[0.07] bg-[#060711] py-20 sm:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
                  Interactive 3D Universe
                </p>
                <MotionText
                  as="h2"
                  className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
                >
                  Navigate the five pillars of FormFlow
                </MotionText>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#94A3B8]">
                Click any 3D monument or select a destination below to fly the
                camera across the studio constellation and launch directly into
                that workflow.
              </p>
            </div>

            {/* Destination Selector Pills */}
            <div
              role="tablist"
              aria-label="FormFlow 3D World Destinations"
              className="mt-8 flex flex-wrap gap-2"
            >
              {WORLD_DESTINATIONS.map((dest) => {
                const isSelected = dest.id === selectedDest;
                return (
                  <button
                    key={dest.id}
                    role="tab"
                    aria-selected={isSelected}
                    type="button"
                    onClick={() => setSelectedDest(dest.id)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition ${
                      isSelected
                        ? "border-[#8B5CF6] bg-[#8B5CF6]/20 text-white shadow-[0_0_24px_-6px_rgba(139,92,246,0.7)]"
                        : "border-white/[0.1] bg-white/[0.03] text-[#94A3B8] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {DEST_ICONS[dest.id]}
                    <span>{dest.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 3D World Viewport + Active Destination Glass HUD */}
            <div className="relative mt-6 grid gap-6 lg:grid-cols-12">
              <div className="relative h-[380px] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#05050A] sm:h-[460px] lg:col-span-8">
                <WorldThreeStage
                  selectedId={selectedDest}
                  onSelect={setSelectedDest}
                />
                <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/10 bg-[#05050A]/70 px-3 py-1 text-[11px] font-medium text-[#CBD5E1] backdrop-blur-md">
                  Click any 3D sculpture to inspect
                </div>
              </div>

              <div className="flex flex-col justify-between lg:col-span-4">
                <GlassPanel glow tone="blue" className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                        style={{
                          backgroundColor: `${activeDest.accentHex}22`,
                          color: "#F8FAFC",
                          border: `1px solid ${activeDest.accentHex}55`,
                        }}
                      >
                        {DEST_ICONS[activeDest.id]}
                        <span>{activeDest.label}</span>
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        Destination {WORLD_DESTINATIONS.findIndex((d) => d.id === activeDest.id) + 1}/5
                      </span>
                    </div>

                    <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">
                      {activeDest.tagline}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">
                      {activeDest.description}
                    </p>
                  </div>

                  <div className="mt-8 space-y-3 border-t border-white/[0.08] pt-5">
                    <Link
                      href={activeDest.href}
                      className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_-8px_rgba(124,58,237,0.6)] transition hover:brightness-110"
                    >
                      <span>{activeDest.routeLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <p className="text-[11px] text-[#94A3B8]">
                      Real live workflow route inside FormFlow.
                    </p>
                  </div>
                </GlassPanel>
              </div>
            </div>
          </div>
        </section>

        {/* SCROLL STORYTELLING SECTION */}
        <section
          id="story"
          ref={storyContainerRef}
          className="relative border-t border-white/[0.07] bg-[#05050A] py-20 sm:py-28"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A78BFA]">
                Spatial Architecture
              </p>
              <MotionText
                as="h2"
                className="text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                Every question assembles with purpose
              </MotionText>

              <div className="space-y-4 pt-2">
                {STORY_CHAPTERS.map((ch, idx) => {
                  const stageThreshold = idx * 0.28;
                  const active = scrollProgress >= stageThreshold;
                  return (
                    <GlassPanel
                      key={ch.step}
                      tone={active ? "violet" : "default"}
                      className={`p-5 transition duration-300 ${
                        active ? "opacity-100" : "opacity-65"
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-xs font-bold text-[#C4B5FD]">
                          {ch.step}
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-white">
                            {ch.title}
                          </h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                            {ch.body}
                          </p>
                        </div>
                      </div>
                    </GlassPanel>
                  );
                })}
              </div>
            </div>

            <div className="relative h-[400px] overflow-hidden rounded-3xl border border-white/[0.1] bg-[#080A16] sm:h-[480px] lg:col-span-6">
              <ScrollThreeStage progress={scrollProgress} />
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#05050A]/75 px-4 py-2 text-xs text-[#CBD5E1] backdrop-blur-md">
                <span>Scroll assembly telemetry</span>
                <span className="tabular-nums font-semibold text-[#38BDF8]">
                  {Math.round(scrollProgress * 100)}%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE PRODUCT DEMO */}
        <section
          id="demo"
          className="relative border-t border-white/[0.07] bg-cosmos py-20 sm:py-28"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-8">
            <div className="mb-10 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
                Feel The Conversational Flow
              </p>
              <MotionText
                as="h2"
                className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl"
              >
                Try the respondent experience right here
              </MotionText>
            </div>

            <InteractiveFormDemo />
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/[0.08] bg-[#05050A] py-12">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">FormFlow Studio</p>
                <p className="text-xs text-[#94A3B8]">
                  Conversational forms, analytics &amp; workflow automation.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#94A3B8]">
              <Link href="/dashboard" className="transition hover:text-white">
                Forms Studio
              </Link>
              <Link href="/form/custfeed" className="transition hover:text-white">
                Live Demo Survey
              </Link>
              <Link href="/login" className="transition hover:text-white">
                Sign In / Register
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </TransitionManager>
  );
}
