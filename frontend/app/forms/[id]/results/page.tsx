import type { Metadata } from "next";
import { ResultsClient } from "@/components/results/ResultsClient";

export const metadata: Metadata = {
  title: "Results & Analytics",
  description: "Inspect form submissions, completion rates, and CSV exports in FormFlow.",
};

export default async function FormResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResultsClient formId={id} />;
}
