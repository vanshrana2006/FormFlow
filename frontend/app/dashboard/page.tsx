import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Manage forms, workflows, and published surveys in your FormFlow workspace.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
