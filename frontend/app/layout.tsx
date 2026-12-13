import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { MotionAccessibilityProvider } from "@/components/common/MotionAccessibilityProvider";
import { ToastProvider } from "@/components/common/ToastProvider";

export const metadata: Metadata = {
  title: "FormFlow — Conversational Form Builder",
  description:
    "Create conversational forms, collect responses, and analyze results with FormFlow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F5F6FA] text-[#171923] antialiased">
        <MotionAccessibilityProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </MotionAccessibilityProvider>
      </body>
    </html>
  );
}
