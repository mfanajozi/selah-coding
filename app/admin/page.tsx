import { RequireRole } from "@/components/RequireRole";
import { AdminView } from "@/components/AdminView";

export default function AdminPage() {
  return (
    <RequireRole roles={["admin"]}>
      <AdminView />
    </RequireRole>
  );
}
