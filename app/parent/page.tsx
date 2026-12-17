import { RequireRole } from "@/components/RequireRole";
import { ParentView } from "@/components/ParentView";

export default function ParentPage() {
  return (
    <RequireRole roles={["parent"]}>
      <ParentView />
    </RequireRole>
  );
}
