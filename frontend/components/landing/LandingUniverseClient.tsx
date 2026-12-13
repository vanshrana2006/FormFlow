"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  FormFlowLogo,
  FormFlowMark,
} from "@/components/common/FormFlowLogo";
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
    loading: () => <CosmicFallback title="Loading FormFlow GLSL field" />,
  }
);

const WorldThreeStage = dynamic(
  () =>
    import("@/components/landing/ThreeWorldStages").then(
      (mod) => mod.WorldThreeStage
    ),
  {
    ssr: false,
    loading: () => <CosmicFallback title="Loading 3D studio atlas" />,
  }
);

const ScrollThreeStage = dynamic(
  () =>
    import("@/components/landing/ThreeWorldStages").then(
      (mod) => mod.ScrollThreeStage
    ),
  {
    ssr: false,
    loading: () => <CosmicFallback title="Loading scroll assembly stage" />,
  }
);

const MANIFESTO_WORDS =
  "Most forms interrogate people with lifeless boxes. FormFlow turns every prompt into a calibrated conversation — one deliberate frame at a time — routing intent, logic and telemetry into living action.".split(
    " "
  );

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
      start: "top 75%",
      end: "bottom 45%",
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
      <div className="min-h-screen overflow-x-hidden bg-[#08080A] text-[#F4F3EE]">
        {/* TOP ARCHITECTURAL HEADER */}
        <header className="glass-header fixed inset-x-0 top-0 z-50 border-b border-white/[0.12]">
          <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-8">
            <Link href="/" className="group flex items-center" aria-label="FormFlow Home">
              <FormFlowLogo size="sm" surface="dark" uppercaseWordmark />
            </Link>

            <nav
              aria-label="Landing navigation"
              className="hidden items-center gap-8 font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#A1A1AA] md:flex"
            >
              <a href="#story" className="transition hover:text-[#F4F3EE]">
                Architecture <span className="text-[#52525B]">[01]</span>
              </a>
              <a href="#world" className="transition hover:text-[#F4F3EE]">
                Universe <span className="text-[#52525B]">[04]</span>
              </a>
              <a href="#demo" className="transition hover:text-[#F4F3EE]">
                Instrument <span className="text-[#52525B]">[02]</span>
              </a>
              <Link
                href="/form/custfeed"
                className="transition hover:text-[#D4FF00]"
              >
                Live Survey <span className="text-[#2B59FF]">↗</span>
              </Link>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <Link
                href={session ? "/dashboard" : "/login"}
                className="rounded-[3px] border border-white/[0.16] px-2.5 py-1.5 font-mono-tech text-[10px] font-medium uppercase tracking-[0.08em] text-[#F4F3EE] transition hover:border-white/[0.45] sm:px-3.5 sm:text-[11px] sm:tracking-[0.1em]"
              >
                {session ? "Open Studio" : "Sign in"}
              </Link>
              <Link
                href={primaryCtaHref}
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#F4F3EE] px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.08em] text-[#08080A] transition hover:bg-[#D4FF00] sm:px-3.5 sm:text-[11px] sm:tracking-[0.1em]"
              >
                <span className="sm:hidden">Create</span>
                <span className="hidden sm:inline">Start Creating</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </header>

        {/* SECTION 1 — EDITORIAL WEBGL HERO */}
        <section
          id="hero"
          className="relative flex min-h-[100dvh] flex-col justify-between border-b border-white/[0.12] pt-14"
        >
          {/* Full-bleed GLSL Contour Shader + Spline Field */}
          <div className="absolute inset-0 z-0">
            <HeroThreeStage />
          </div>

          {/* Readability gradient mask */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#08080A]/65 via-transparent to-[#08080A]/90"
          />

          {/* Right Vertical Margin Index */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 items-center gap-3 font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#71717A] xl:flex"
          >
            <span className="writing-vertical">
              FF — 001 / CONVERSATIONAL SYSTEMS LAB
            </span>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-4 py-8 sm:px-8 sm:py-14">
            <div className="flex items-center justify-between font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#8E8E98]">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-[#D4FF00]" />
                <span>FF-001 / RESPONSE ARCHITECTURE</span>
              </span>
              <span className="hidden sm:inline">21 FIELDS · LOGIC · LIVE ANALYTICS</span>
            </div>

            <div className="my-auto py-6 sm:py-10">
              <MotionText
                as="h1"
                className="font-display max-w-5xl text-[clamp(2.2rem,7.6vw,7.2rem)] font-medium leading-[0.95] tracking-[-0.045em] text-[#F4F3EE]"
              >
                Forms are just
                <br />
                the beginning.
              </MotionText>
            </div>

            <div className="grid items-end gap-8 border-t border-white/[0.14] pt-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="max-w-lg text-base leading-relaxed text-[#D4D4D8] sm:text-lg">
                  Create extraordinary experiences. Collect meaningful responses.
                  Discover what people really think.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <MagneticButton href={primaryCtaHref} variant="primary">
                    <span>Start Creating</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                  <MagneticButton onClick={scrollToWorld} variant="glass">
                    <span>Explore FormFlow</span>
                    <ArrowDown className="h-3.5 w-3.5 text-[#D4FF00]" />
                  </MagneticButton>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 border-t border-white/[0.1] pt-4 font-mono-tech sm:gap-4 lg:col-span-6 lg:border-t-0 lg:pt-0">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:tracking-[0.14em]">
                    01 / Blocks
                  </p>
                  <p className="font-display mt-1 text-lg font-semibold text-[#F4F3EE] tabular-nums sm:text-2xl">
                    21
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:tracking-[0.14em]">
                    02 / Atlas
                  </p>
                  <p className="font-display mt-1 text-lg font-semibold text-[#D4FF00] tabular-nums sm:text-2xl">
                    4 Stages
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#71717A] sm:tracking-[0.14em]">
                    03 / Engine
                  </p>
                  <p className="font-display mt-1 text-lg font-semibold text-[#2B59FF] tabular-nums sm:text-2xl">
                    Live SQL
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — SCROLL-SCRUBBED EDITORIAL MANIFESTO + 3D ASSEMBLY */}
        <section
          id="story"
          ref={storyContainerRef}
          className="relative scroll-mt-16 border-b border-white/[0.12] bg-[#08080A] py-20 sm:py-28"
        >
          <div className="mx-auto grid max-w-[1440px] gap-12 px-4 sm:px-8 lg:grid-cols-12">
            {/* Left Sticky 3D Blueprint Assembly */}
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-24">
                <div className="mb-3 flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#8E8E98]">
                  <span>THE RECORD // 01</span>
                  <span className="tabular-nums text-[#D4FF00]">
                    {Math.round(scrollProgress * 100)}% ASSEMBLED
                  </span>
                </div>
                <div className="h-[340px] overflow-hidden border border-white/[0.14] bg-[#0B0B0E]">
                  <ScrollThreeStage progress={scrollProgress} />
                </div>
                <p className="mt-3 font-mono-tech text-[11px] leading-relaxed text-[#71717A]">
                  Scroll controls slab assembly geometry &amp; reading focal bar.
                </p>
              </div>
            </div>

            {/* Right Editorial Scroll-Scrubbed Text + 4-Stage Pipeline */}
            <div className="space-y-16 lg:col-span-8">
              <p className="font-display text-3xl font-medium leading-[1.14] tracking-[-0.03em] sm:text-5xl">
                {MANIFESTO_WORDS.map((word, idx) => {
                  const threshold = idx / MANIFESTO_WORDS.length;
                  const lit = scrollProgress >= threshold * 0.85;
                  return (
                    <span
                      key={`${word}-${idx}`}
                      className={`inline-block transition-colors duration-200 ${
                        lit ? "text-[#F4F3EE]" : "text-[#3F3F46]"
                      }`}
                    >
                      {word}&nbsp;
                    </span>
                  );
                })}
              </p>

              {/* Hairline 4-Step Narrative Matrix */}
              <div className="divide-y divide-white/[0.12] border-y border-white/[0.12]">
                {WORLD_DESTINATIONS.map((step) => (
                  <div
                    key={step.id}
                    className="grid items-baseline gap-4 py-5 sm:grid-cols-12"
                  >
                    <span
                      className="font-mono-tech text-xs font-semibold sm:col-span-2"
                      style={{ color: step.accentHex }}
                    >
                      {step.index} / {step.label}
                    </span>
                    <h3 className="font-display text-lg font-medium text-[#F4F3EE] sm:col-span-4">
                      {step.tagline}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#8E8E98] sm:col-span-6">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3 — INTERACTIVE 3D ARCHITECTURAL UNIVERSE (4 MONUMENTS) */}
        <section
          id="world"
          className="relative scroll-mt-16 border-b border-white/[0.12] bg-[#0B0B0E] py-20 sm:py-28"
        >
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4FF00]">
                  Interactive 3D Atlas
                </p>
                <MotionText
                  as="h2"
                  className="font-display mt-3 text-2xl font-medium tracking-[-0.03em] text-[#F4F3EE] sm:text-5xl"
                >
                  CREATE → EXPERIENCE → CONNECT → UNDERSTAND
                </MotionText>
              </div>
              <p className="text-sm leading-relaxed text-[#8E8E98] lg:col-span-4">
                Select any architectural monument in 3D space or via tabs to fly
                the camera across the FormFlow system and inspect its live route.
              </p>
            </div>

            {/* Destination Selector Tabs */}
            <div
              role="tablist"
              aria-label="FormFlow 3D Destinations"
              className="mt-8 grid grid-cols-2 gap-px border border-white/[0.14] bg-white/[0.14] sm:grid-cols-4"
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
                    className={`flex items-center justify-between px-3 py-3 text-left font-mono-tech text-[11px] transition sm:px-4 sm:py-3.5 sm:text-xs ${
                      isSelected
                        ? "bg-[#F4F3EE] font-semibold text-[#08080A]"
                        : "bg-[#08080A] text-[#A1A1AA] hover:bg-[#111116] hover:text-[#F4F3EE]"
                    }`}
                  >
                    <span>
                      {dest.index} {dest.label}
                    </span>
                    <span
                      className="h-2 w-2"
                      style={{ backgroundColor: dest.accentHex }}
                    />
                  </button>
                );
              })}
            </div>

            {/* 3D Viewport + Architectural Spec Sheet */}
            <div className="mt-4 grid gap-4 lg:grid-cols-12">
              <div className="relative h-[380px] overflow-hidden border border-white/[0.14] bg-[#08080A] sm:h-[480px] lg:col-span-8">
                <WorldThreeStage
                  selectedId={selectedDest}
                  onSelect={setSelectedDest}
                />
                <div className="pointer-events-none absolute left-4 top-4 border border-white/[0.16] bg-[#08080A]/90 px-3 py-1 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#A1A1AA]">
                  Click 3D monument · Camera follows destination
                </div>
              </div>

              <div className="flex flex-col justify-between border border-white/[0.14] bg-[#0F0F13] p-7 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between border-b border-white/[0.1] pb-4 font-mono-tech text-[11px] uppercase tracking-[0.14em]">
                    <span style={{ color: activeDest.accentHex }}>
                      {activeDest.specCode}
                    </span>
                    <span className="text-[#71717A]">{activeDest.index} / 04</span>
                  </div>

                  <h3 className="font-display mt-6 text-3xl font-medium tracking-tight text-[#F4F3EE]">
                    {activeDest.tagline}
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#A1A1AA]">
                    {activeDest.description}
                  </p>
                </div>

                <div className="mt-8 border-t border-white/[0.1] pt-6">
                  <Link
                    href={activeDest.href}
                    className="flex w-full items-center justify-between rounded-[3px] bg-[#F4F3EE] px-4 py-3 font-mono-tech text-xs font-semibold uppercase tracking-[0.1em] text-[#08080A] transition hover:bg-[#D4FF00]"
                  >
                    <span>{activeDest.routeLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 — HIGH-CONTRAST GALLERY PAPER BAND: INTERACTIVE INSTRUMENT */}
        <section
          id="demo"
          className="bg-paper-editorial scroll-mt-16 border-b border-[#111113]/15 py-20 sm:py-28"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-8">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2B59FF]">
                  Instrument // Live Demonstration
                </p>
                <MotionText
                  as="h2"
                  className="font-display mt-3 text-4xl font-medium tracking-[-0.035em] text-[#111113] sm:text-5xl"
                >
                  Try the instrument.
                </MotionText>
              </div>
              <p className="max-w-sm text-sm text-[#52525B]">
                Experience FormFlow’s one-question-at-a-time pacing right here,
                or launch the seeded public survey backed by PostgreSQL.
              </p>
            </div>

            <InteractiveFormDemo />
          </div>
        </section>

        {/* SECTION 5 — EDITORIAL CLOSING CTA + FOOTER */}
        <section className="bg-[#08080A] py-20 sm:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-8 px-4 sm:px-8 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4FF00]">
                Deploy Your First Flow
              </p>
              <h2 className="font-display mt-3 max-w-2xl text-3xl font-medium tracking-[-0.03em] text-[#F4F3EE] sm:text-5xl">
                Build forms that respect attention.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton href={primaryCtaHref} variant="primary">
                <span>Open Studio</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </MagneticButton>
              <MagneticButton href="/form/custfeed" variant="glass">
                <span>Public Demo Survey</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#D4FF00]" />
              </MagneticButton>
            </div>
          </div>

          <div className="mx-auto mt-16 flex max-w-[1440px] flex-col justify-between gap-4 border-t border-white/[0.12] px-4 pt-8 font-mono-tech text-xs text-[#71717A] sm:flex-row sm:items-center sm:px-8">
            <span className="inline-flex items-center gap-2">
              <FormFlowMark size="xs" surface="dark" />
              <span>FF // FORMFLOW CONVERSATIONAL STUDIO</span>
            </span>
            <div className="flex flex-wrap gap-6">
              <Link href="/dashboard" className="transition hover:text-[#F4F3EE]">
                STUDIO
              </Link>
              <Link href="/form/custfeed" className="transition hover:text-[#F4F3EE]">
                LIVE SURVEY
              </Link>
              <Link href="/login" className="transition hover:text-[#F4F3EE]">
                SIGN IN
              </Link>
            </div>
          </div>
        </section>
      </div>
    </TransitionManager>
  );
}
