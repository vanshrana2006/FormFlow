import type { Metadata } from "next";
import { FormBuilderClient } from "@/components/builder/FormBuilderClient";

export const metadata: Metadata = {
  title: "Form Builder",
  description: "Design conversational questions, themes, and conditional logic in FormFlow.",
};

export default async function FormEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FormBuilderClient formId={id} />;
}
