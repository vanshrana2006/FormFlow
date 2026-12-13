import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { MotionAccessibilityProvider } from "@/components/common/MotionAccessibilityProvider";
import { ToastProvider } from "@/components/common/ToastProvider";

export const metadata: Metadata = {
  title: "FormFlow — Immersive 3D Conversational Form Platform",
  description:
    "Create extraordinary conversational experiences, collect meaningful responses, and visualize real-time analytics in FormFlow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#05050A] text-[#F8FAFC] antialiased">
        <MotionAccessibilityProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </MotionAccessibilityProvider>
      </body>
    </html>
  );
}
