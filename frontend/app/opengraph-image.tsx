import { ImageResponse } from "next/og";

export const alt = "FormFlow — Conversational Form Builder";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#08080A",
          color: "#F4F3EE",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          backgroundImage:
            "radial-gradient(rgba(244,243,238,0.08) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg
              width="56"
              height="56"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="1"
                y="1"
                width="30"
                height="30"
                rx="6.5"
                fill="#0B0B0F"
                stroke="#2A2A33"
                strokeWidth="1.25"
              />
              <path d="M8.5 7H13.5V25H8.5V7Z" fill="#F4F3EE" />
              <path d="M8.5 7H24L21.5 11.75H8.5V7Z" fill="#F4F3EE" />
              <path d="M8.5 14.5H19.75L17.25 19.25H8.5V14.5Z" fill="#F4F3EE" />
              <rect
                x="19"
                y="20.75"
                width="4.25"
                height="4.25"
                rx="0.9"
                fill="#D4FF00"
              />
            </svg>
            <span
              style={{
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#F4F3EE",
              }}
            >
              FormFlow
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              border: "1px solid rgba(244,243,238,0.16)",
              borderRadius: 6,
              padding: "10px 18px",
              fontSize: 16,
              letterSpacing: "0.14em",
              color: "#D4FF00",
              backgroundColor: "#0F0F13",
            }}
          >
            CONVERSATIONAL FORM BUILDER
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              fontSize: 68,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              maxWidth: 940,
            }}
          >
            Forms are just the beginning.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.4,
              color: "#A1A1AA",
              maxWidth: 860,
            }}
          >
            Create conversational experiences, branching workflows, and
            real-time response analytics.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(244,243,238,0.14)",
            paddingTop: 24,
            fontSize: 18,
            color: "#8E8E98",
          }}
        >
          <span>21 Question Types · Conditional Logic · Live Telemetry</span>
          <span style={{ color: "#D4FF00" }}>formflow-studio-tau.vercel.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
