import React from "react";

type LogoSize = "xs" | "sm" | "md" | "lg";
type LogoSurface = "dark" | "light" | "auto";
type MarkVariant = "tile" | "glyph";

const MARK_SIZE_CLASSES: Record<LogoSize, string> = {
  xs: "h-4 w-4",
  sm: "h-7 w-7",
  md: "h-8 w-8",
  lg: "h-9 w-9",
};

const WORDMARK_SIZE_CLASSES: Record<LogoSize, string> = {
  xs: "text-xs",
  sm: "text-[15px]",
  md: "text-base",
  lg: "text-lg",
};

interface FormFlowMarkProps {
  size?: LogoSize;
  surface?: LogoSurface;
  variant?: MarkVariant;
  className?: string;
  decorative?: boolean;
}

/**
 * Minimal architectural stepped "F" brand emblem for FormFlow.
 * Adapts across obsidian dark studio surfaces, light editorial surfaces, and custom respondent themes.
 */
export function FormFlowMark({
  size = "sm",
  surface = "dark",
  variant = "tile",
  className = "",
  decorative = true,
}: FormFlowMarkProps) {
  const sizeClass = MARK_SIZE_CLASSES[size];

  if (variant === "glyph") {
    const fFill =
      surface === "dark"
        ? "#F4F3EE"
        : surface === "light"
          ? "#111113"
          : "currentColor";
    const nodeFill =
      surface === "dark"
        ? "#D4FF00"
        : surface === "light"
          ? "#2B59FF"
          : "currentColor";

    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden={decorative ? "true" : undefined}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : "FormFlow"}
        className={`${sizeClass} shrink-0 ${className}`.trim()}
      >
        <path d="M7.5 5H13.5V27H7.5V5Z" fill={fFill} />
        <path d="M7.5 5H25.5L22.5 10.75H7.5V5Z" fill={fFill} />
        <path d="M7.5 14H20.5L17.5 19.75H7.5V14Z" fill={fFill} />
        <rect
          x="19.5"
          y="21.75"
          width="5"
          height="5"
          rx="1"
          fill={nodeFill}
          fillOpacity={surface === "auto" ? 0.72 : 1}
        />
      </svg>
    );
  }

  const tileFill = "#0B0B0F";
  const tileStroke =
    surface === "light" ? "#111113" : "rgba(244, 243, 238, 0.2)";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "FormFlow"}
      className={`${sizeClass} shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${className}`.trim()}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6.5"
        fill={tileFill}
        stroke={tileStroke}
        strokeWidth="1.25"
        className="transition-colors duration-200 group-hover:stroke-[#D4FF00]"
      />
      <path d="M8.5 7H13.5V25H8.5V7Z" fill="#F4F3EE" />
      <path d="M8.5 7H24L21.5 11.75H8.5V7Z" fill="#F4F3EE" />
      <path d="M8.5 14.5H19.75L17.25 19.25H8.5V14.5Z" fill="#F4F3EE" />
      <rect x="19" y="20.75" width="4.25" height="4.25" rx="0.9" fill="#D4FF00" />
    </svg>
  );
}

interface FormFlowLogoProps {
  size?: LogoSize;
  surface?: Exclude<LogoSurface, "auto">;
  subtitle?: string;
  collapsed?: boolean;
  uppercaseWordmark?: boolean;
  className?: string;
}

export function FormFlowLogo({
  size = "sm",
  surface = "dark",
  subtitle,
  collapsed = false,
  uppercaseWordmark = false,
  className = "",
}: FormFlowLogoProps) {
  const wordmarkColor =
    surface === "light" ? "text-[#111113]" : "text-[#F4F3EE]";
  const subtitleColor =
    surface === "light" ? "text-[#6B7280]" : "text-[#7A7B86]";
  const wordmarkSize = WORDMARK_SIZE_CLASSES[size];

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <FormFlowMark
        size={size}
        surface={surface}
        variant="tile"
        decorative={!collapsed}
      />
      {!collapsed && (
        <span className="min-w-0">
          <span
            className={`font-display block font-semibold leading-none ${
              uppercaseWordmark
                ? "text-sm font-bold tracking-[0.06em] uppercase"
                : `${wordmarkSize} tracking-[-0.02em]`
            } ${wordmarkColor}`}
          >
            FormFlow
          </span>
          {subtitle && (
            <span
              className={`font-mono-tech mt-1 block text-[9px] font-medium uppercase tracking-[0.16em] ${subtitleColor}`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
