"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { roleHome, type ProfileRole } from "@/lib/roles";

/**
 * Protect a page by login and role. Unauthenticated visitors are sent to
 * /login with a return path; signed-in users outside the allowed roles are
 * sent to their own dashboard.
 */
export function RequireRole({
  roles,
  children,
}: {
  roles: ProfileRole[];
  children: ReactNode;
}) {
  const { user, loading, signOut } = useAuth();
  const { profile, profileLoading, cloudError, retryCloud } = useProgress();
  const router = useRouter();
  const pathname = usePathname();
  const rolesKey = roles.join(",");

  useEffect(() => {
    if (loading || profileLoading) return;

    if (!user) {
      const next = encodeURIComponent(pathname || "/");
      router.replace(`/login?next=${next}`);
      return;
    }

    if (profile && !roles.includes(profile.role)) {
      router.replace(roleHome(profile.role));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profileLoading, user, profile, pathname, router, rolesKey]);

  if (loading || profileLoading) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Checking your access...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!profile) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <h1>We couldn&apos;t load your account</h1>
          <p className="authlead">
            {cloudError ||
              "The app could not load your profile. Please try again."}
          </p>
          <div className="authactions">
            <button
              className="bigbtn green"
              onClick={() => {
                retryCloud();
              }}
            >
              Try again
            </button>
            <button
              className="iconbtn"
              onClick={async () => {
                await signOut();
                router.push("/");
              }}
            >
              <span className="lbl">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!roles.includes(profile.role)) return null;

  return <>{children}</>;
}
