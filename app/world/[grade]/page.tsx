import { RequireRole } from "@/components/RequireRole";
import { WorldView } from "@/components/WorldView";

export default async function WorldPage({
  params,
}: {
  params: Promise<{ grade: string }>;
}) {
  const { grade } = await params;
  return (
    <RequireRole roles={["learner"]}>
      <WorldView gradeKey={grade} />
    </RequireRole>
  );
}
