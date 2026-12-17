"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { CloudStatusPill } from "./CloudStatusPill";
import { Icon } from "./Icon";
import { isMuted, setMuted, sfx, stopSpeaking } from "@/lib/audio";
import { ROLE_LABELS, type ProfileRole } from "@/lib/roles";

interface NavItem {
  href: string;
  icon: string;
  label: string;
  title: string;
}

function navForRole(role: ProfileRole | null): NavItem[] {
  switch (role) {
    case "parent":
      return [
        {
          href: "/parent",
          icon: "parent",
          label: "My children",
          title: "My children's progress",
        },
        {
          href: "/messages",
          icon: "message",
          label: "Messages",
          title: "Message your child's facilitator",
        },
      ];
    case "facilitator":
      return [
        {
          href: "/teacher",
          icon: "teacher",
          label: "My learners",
          title: "Learners assigned to you",
        },
        {
          href: "/messages",
          icon: "message",
          label: "Messages",
          title: "Message parents of your learners",
        },
      ];
    case "admin":
      return [
        {
          href: "/admin",
          icon: "admin",
          label: "Admin",
          title: "LMS administration",
        },
        {
          href: "/teacher",
          icon: "teacher",
          label: "All learners",
          title: "All learner reports",
        },
      ];
    case "learner":
      return [
        {
          href: "/teacher",
          icon: "teacher",
          label: "My report",
          title: "My progress report",
        },
      ];
    default:
      return [];
  }
}

export function Topbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();
  const { profile } = useProgress();
  const [muted, setMutedState] = useState(false);

  const role = profile?.role ?? null;
  const navItems = navForRole(role);
  const profileHref = role && role !== "learner" ? "/profile" : null;
  const mobileNavItems: NavItem[] = user
    ? [
        { href: "/", icon: "house", label: "Home", title: "Home" },
        ...navItems,
        ...(role && role !== "learner"
          ? [
              {
                href: "/profile",
                icon: "profile",
                label: "Profile",
                title: "My profile",
              },
            ]
          : []),
      ]
    : [];

  useEffect(() => {
    setMutedState(isMuted());
  }, []);

  const go = (href: string) => {
    stopSpeaking();
    router.push(href);
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="topbar">
        <Link
          className="brand"
          href="/"
          onClick={() => stopSpeaking()}
          aria-label="Selah Coding and Robotics home"
        >
          <Image
            src="/logo.webp"
            alt="Selah Coding and Robotics"
            width={131}
            height={50}
            className="brand-logo"
            priority
          />
        </Link>
        <span className="spacer" />
        <CloudStatusPill />
        {user
          ? navItems.map((item) => (
              <button
                key={item.href}
                className={`iconbtn navbtn ${isActive(item.href) ? "active" : ""}`}
                onClick={() => go(item.href)}
                title={item.title}
              >
                <Icon name={item.icon} size={22} />
                <span className="lbl">{item.label}</span>
              </button>
            ))
          : null}
        <button
          className="iconbtn"
          data-ref="mute"
          title={muted ? "Turn sound on" : "Turn sound off"}
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          onClick={() => {
            const next = !muted;
            setMuted(next);
            setMutedState(next);
            if (!next) sfx.good();
          }}
        >
          <Icon name={muted ? "muted" : "speaker"} size={22} />
        </button>
        {!loading &&
          (user ? (
            <div
              className="userchip"
              title={`${role ? ROLE_LABELS[role] : "Signed in"} - ${user.email}`}
            >
              {profileHref ? (
                <Link
                  href={profileHref}
                  className="userlink"
                  title="My profile"
                >
                  <span className="avatar">
                    {(user.displayName || user.email || "?")
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                  <span className="uname">
                    {user.displayName || user.email?.split("@")[0] || "User"}
                  </span>
                </Link>
              ) : (
                <span className="userlink">
                  <span className="avatar">
                    {(user.displayName || user.email || "?")
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                  <span className="uname">
                    {user.displayName || user.email?.split("@")[0] || "Learner"}
                  </span>
                </span>
              )}
              <button
                className="signoutbtn"
                aria-label="Sign out"
                title="Sign out"
                onClick={async () => {
                  await signOut();
                  sfx.tap();
                  router.push("/");
                }}
              >
                <Icon name="logout" size={18} />
                <span className="lbl">Sign out</span>
              </button>
            </div>
          ) : (
            <button
              className="iconbtn signinbtn"
              onClick={() => go("/login")}
              aria-label="Sign in"
              title="Sign in"
            >
              <Icon name="lock" size={20} />
              <span className="lbl">Sign in</span>
            </button>
          ))}
      </div>
      {user && mobileNavItems.length > 0 ? (
        <nav className="mobilenav" aria-label="Main navigation">
          {mobileNavItems.map((item) => (
            <button
              key={item.href}
              className={isActive(item.href) ? "active" : ""}
              onClick={() => go(item.href)}
              title={item.title}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <Icon name={item.icon} size={23} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      ) : null}
    </>
  );
}
