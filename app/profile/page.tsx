import { RequireRole } from "@/components/RequireRole";
import { ProfileView } from "@/components/ProfileView";

export default function ProfilePage() {
  return (
    <RequireRole roles={["parent", "facilitator", "admin"]}>
      <ProfileView />
    </RequireRole>
  );
}
