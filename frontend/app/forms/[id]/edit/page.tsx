import { FormBuilderClient } from "@/components/builder/FormBuilderClient";

export default async function FormEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FormBuilderClient formId={id} />;
}
