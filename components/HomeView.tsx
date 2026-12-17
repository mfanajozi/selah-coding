"use client";

import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { CloudNotice } from "./CloudNotice";
import { StaffHome } from "./StaffHome";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { sfx, speak, stopSpeaking } from "@/lib/audio";
import { toast } from "@/lib/toast";
import { MASTERY_LADDER, masteryLevelFor } from "@/data/caps";
import { GRADES, allActivities, totalMaxStars } from "@/data/curriculum";
import { gradeStats, gradeUnlocked } from "@/lib/stats";

const PALETTES = [
  "linear-gradient(135deg,#d81b60,#9c1747)",
  "linear-gradient(135deg,#0277bd,#004c8c)",
  "linear-gradient(135deg,#6a1b9a,#3f1d7a)",
  "linear-gradient(135deg,#d84315,#9e2a0b)",
];

export function HomeView() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const {
    stars,
    totalStars,
    completedCount,
    ready,
    profile,
    profileLoading,
    cloudError,
    retryCloud,
  } = useProgress();
  const signedIn = Boolean(user);

  if (signedIn && profileLoading && !profile) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (signedIn && profile && profile.role !== "learner") {
    return <StaffHome />;
  }

  if (signedIn && !profile && !profileLoading) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <h1>We couldn&apos;t load your account</h1>
          <p className="authlead">
            {cloudError ||
              "The app could not load your profile. Please try again."}
          </p>
          <div className="authactions">
            <button className="bigbtn green" onClick={() => retryCloud()}>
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

  const maxStars = totalMaxStars();
  const level = masteryLevelFor(totalStars, maxStars);
  const totalActivities = allActivities().length;
  const pct = maxStars
    ? Math.min(100, Math.round((totalStars / maxStars) * 100))
    : 0;

  return (
    <div className="app">
      <div className="hero">
        <div className="mascot">
          <Icon name="robotCheer" size={150} />
        </div>
        <h1>
          Learn <span className="rainbow">Coding &amp; Robotics</span> the fun
          way!
        </h1>
        <p>
          Play games, code Robo, and grow from Novice to Robo Master - CAPS
          Foundation Phase, Grade R to Grade 3.
        </p>
        <div className="capsline">
          {user ? (
            <span className="chip">
              Signed in as {user.displayName || user.email}
            </span>
          ) : (
            <span className="chip">Sign in to unlock the lessons</span>
          )}
          <span className="chip">SA CAPS compliant</span>
          <span className="chip">Grade R - 3</span>
          <span className="chip">
            Patterns &bull; Coding &bull; Robotics &bull; Digital Concepts
          </span>
        </div>
        <div className="hero-actions">
          <button
            className="bigbtn pink"
            onClick={() => {
              sfx.tap();
              speak(
                "Hello friend! I am Robo! Welcome to Selah Coding and Robotics! Let's learn coding and robotics the fun way! Press Start playing to begin our adventure!"
              );
            }}
          >
            <Icon name="speaker" size={26} /> Say hello!
          </button>
          <button
            className="bigbtn green"
            onClick={() => {
              sfx.tap();
              stopSpeaking();
              router.push(
                signedIn
                  ? "/world/R"
                  : "/login?next=%2Fworld%2FR"
              );
            }}
          >
            {!signedIn
              ? "Sign in to start"
              : completedCount
                ? "Keep playing"
                : "Start playing!"}
          </button>
        </div>
      </div>

      <CloudNotice />

      <div className="card" style={{ marginTop: 18 }}>
        <h2 style={{ textAlign: "center" }}>My Mastery Ladder</h2>
        <div className="ladder">
          {MASTERY_LADDER.map((rung) => {
            const on = maxStars > 0 && totalStars / maxStars >= rung.minPct;
            return (
              <div
                className={"rung" + (on ? " on" : "")}
                key={rung.key}
                style={{ ["--rc" as string]: rung.color }}
              >
                <Icon name={rung.icon} size={42} />
                <div className="rname">{rung.kid}</div>
                <div className="rdesc">{rung.desc}</div>
              </div>
            );
          })}
        </div>
        <div
          style={{
            textAlign: "center",
            color: "var(--ink-soft)",
            fontWeight: 600,
          }}
        >
          <span style={{ color: "var(--orange)", fontSize: "1.3rem" }}>
            &#9733;
          </span>{" "}
          {totalStars} of {maxStars} stars &nbsp;&bull;&nbsp; {completedCount} of{" "}
          {totalActivities} activities &nbsp;&bull;&nbsp; Level:{" "}
          <b style={{ color: level.color }}>{level.kid}</b>
        </div>
        <div className="progress-big">
          <div style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="worlds">
        {GRADES.map((grade, index) => {
          const unlocked = ready && gradeUnlocked(stars, index);
          const stats = gradeStats(stars, grade);
          return (
            <div
              key={grade.grade}
              className={"worldcard" + (unlocked ? "" : " locked")}
              style={{ background: PALETTES[index] }}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (!signedIn) {
                  sfx.tap();
                  router.push(
                    `/login?next=${encodeURIComponent(`/world/${grade.grade}`)}`
                  );
                  return;
                }
                if (unlocked) {
                  sfx.tap();
                  router.push(`/world/${grade.grade}`);
                } else {
                  toast(
                    `Finish ${stats.total - stats.done} more activities in Grade ${
                      GRADES[index - 1]?.grade ?? ""
                    } to unlock!`
                  );
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  (event.currentTarget as HTMLElement).click();
                }
              }}
            >
              {!signedIn ? (
                <div className="lockbadge">Sign in to unlock</div>
              ) : unlocked ? (
                <div className="unlockedbadge">Ready to play</div>
              ) : (
                <div className="lockbadge">
                  Locked - finish Grade {GRADES[index - 1]?.grade} first
                </div>
              )}
              <div className="whead">
                <div className="wtext">
                  <h3>
                    {grade.title} - {grade.world}
                  </h3>
                  <div className="sub">{grade.subtitle}</div>
                </div>
                <div className="wicon">
                  <Icon
                    name={signedIn && unlocked ? grade.icon : "lock"}
                    size={52}
                  />
                </div>
              </div>
              <div className="progress">
                <div style={{ width: `${Math.round(stats.pct * 100)}%` }} />
              </div>
              <div className="pct">
                {stats.done}/{stats.total} activities &bull;{" "}
                <span className="star">&#9733;</span> {stats.stars}/
                {stats.max}
              </div>
            </div>
          );
        })}
      </div>

      <div className="footer-nav">
        {signedIn ? (
          <button
            className="iconbtn"
            onClick={() => router.push("/teacher")}
          >
            <Icon name="teacher" size={22} />
            <span className="lbl">My progress report</span>
          </button>
        ) : (
          <button
            className="bigbtn green"
            onClick={() => router.push("/login")}
          >
            <Icon name="lock" size={22} /> Sign in to unlock lessons
          </button>
        )}
      </div>
      <div className="footer-note">
        Selah Coding and Robotics - aligned to the CAPS Coding and Robotics Foundation
        Phase curriculum (Department of Basic Education, South Africa).{" "}
        {signedIn
          ? "Your progress is saved to your learner account."
          : "Sign in to unlock lessons and save progress to your learner account."}
      </div>
    </div>
  );
}
