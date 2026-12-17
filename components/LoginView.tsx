"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { sfx } from "@/lib/audio";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === "in") {
        await signIn(email.trim(), password);
        sfx.good();
        router.push(nextPath);
      } else {
        const result = await signUp(email.trim(), password, name);
        sfx.good();
        if (result.needsEmailVerification) {
          setNotice(
            "Almost there! Check your email and click the verification link, then sign in."
          );
        } else {
          router.push(nextPath);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Checking your session...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <div className="authlogo">
            <Icon name="robotCheer" size={96} />
          </div>
          <h1>You&apos;re signed in</h1>
          <p className="authlead">
            {user.displayName || user.email} - your lessons and progress are
            ready.
          </p>
          <div className="authactions">
            <button
              className="bigbtn green"
              onClick={() => router.push(nextPath)}
            >
              Keep playing
            </button>
            <button
              className="iconbtn"
              onClick={async () => {
                await signOut();
                sfx.tap();
              }}
            >
              <span className="lbl">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app authwrap">
      <div className="card authcard">
        <div className="authlogo">
          <Icon name="robotCheer" size={96} />
        </div>
        <h1>{mode === "in" ? "Welcome back!" : "Create a learner account"}</h1>
        <p className="authlead">
          Sign in to unlock the lessons and keep your stars, badges and progress
          saved to your learner account.
        </p>

        <div className="authswitch" role="tablist">
          <button
            type="button"
            className={mode === "in" ? "on" : ""}
            onClick={() => {
              setMode("in");
              setError(null);
              setNotice(null);
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === "up" ? "on" : ""}
            onClick={() => {
              setMode("up");
              setError(null);
              setNotice(null);
            }}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="authform">
          {mode === "up" ? (
            <label className="field">
              <span>Learner name</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Robo Junior"
                maxLength={40}
                autoComplete="nickname"
              />
            </label>
          ) : null}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="learner@example.com"
              required
              autoComplete="email"
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
              minLength={8}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
            />
          </label>

          {error ? <div className="authalert error">{error}</div> : null}
          {notice ? <div className="authalert ok">{notice}</div> : null}

          <button className="bigbtn green authsubmit" type="submit" disabled={busy}>
            {busy
              ? "Please wait..."
              : mode === "in"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className="authfoot">
          <Link href="/">Back to home</Link>
          <span> &bull; </span>
          <Link href="/setup">Setup guide</Link>
        </div>
      </div>
    </div>
  );
}
