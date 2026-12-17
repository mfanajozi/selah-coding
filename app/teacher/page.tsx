import { RequireRole } from "@/components/RequireRole";
import { TeacherView } from "@/components/TeacherView";

export default function TeacherPage() {
  return (
    <RequireRole roles={["learner", "facilitator", "admin"]}>
      <TeacherView />
    </RequireRole>
  );
}
