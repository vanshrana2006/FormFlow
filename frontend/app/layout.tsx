import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { MotionAccessibilityProvider } from "@/components/common/MotionAccessibilityProvider";
import { ToastProvider } from "@/components/common/ToastProvider";

const fontDisplay = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const fontSans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://formflow-studio-tau.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "FormFlow",
  title: {
    default: "FormFlow — Conversational Form Builder",
    template: "%s | FormFlow",
  },
  description:
    "Create conversational forms, multi-page branching workflows, and real-time response analytics with FormFlow.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: ["/favicon.svg"],
    apple: [
      { url: "/apple-icon", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon.svg", type: "image/svg+xml" },
    ],
  },
  openGraph: {
    type: "website",
    siteName: "FormFlow",
    title: "FormFlow — Conversational Form Builder",
    description:
      "Create conversational forms, multi-page branching workflows, and real-time response analytics with FormFlow.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "FormFlow — Conversational Form Builder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FormFlow — Conversational Form Builder",
    description:
      "Create conversational forms, multi-page branching workflows, and real-time response analytics with FormFlow.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable}`}
    >
      <body className="min-h-screen bg-[#08080A] font-sans text-[#F4F3EE] antialiased">
        <MotionAccessibilityProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </MotionAccessibilityProvider>
      </body>
    </html>
  );
}
