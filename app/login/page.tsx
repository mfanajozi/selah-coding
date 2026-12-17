import { Suspense } from "react";
import { LoginView } from "@/components/LoginView";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="app authwrap">
          <div className="card authcard">
            <p>Loading sign in...</p>
          </div>
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
