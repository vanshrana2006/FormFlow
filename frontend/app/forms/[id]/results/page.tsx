import { ResultsClient } from "@/components/results/ResultsClient";

export default async function FormResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ResultsClient formId={id} />;
}
