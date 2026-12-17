"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

/**
 * Wrap lesson and dashboard pages so they can only be opened by a signed-in
 * learner. Unauthenticated visitors are sent to /login with a return path.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Checking your session...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
