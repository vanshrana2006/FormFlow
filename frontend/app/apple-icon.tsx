import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#08080A",
          borderRadius: 38,
        }}
      >
        <svg
          width="180"
          height="180"
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="4"
            y="4"
            width="172"
            height="172"
            rx="34"
            stroke="#27272F"
            strokeWidth="2"
          />
          <path d="M48 39H76V141H48V39Z" fill="#F4F3EE" />
          <path d="M48 39H135L121 66H48V39Z" fill="#F4F3EE" />
          <path d="M48 81.5H111L97 108.5H48V81.5Z" fill="#F4F3EE" />
          <rect x="107" y="117" width="24" height="24" rx="4.5" fill="#D4FF00" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
