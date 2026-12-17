import { Suspense } from "react";
import { RequireRole } from "@/components/RequireRole";
import { MessagesView } from "@/components/MessagesView";

export default function MessagesPage() {
  return (
    <RequireRole roles={["parent", "facilitator"]}>
      <Suspense
        fallback={
          <div className="app authwrap">
            <div className="card authcard">
              <p>Loading messages...</p>
            </div>
          </div>
        }
      >
        <MessagesView />
      </Suspense>
    </RequireRole>
  );
}
