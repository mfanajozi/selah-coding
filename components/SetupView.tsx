"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { useProgress } from "./ProgressProvider";
import { SETUP_SQL } from "@/lib/setupSql";

export function SetupView() {
  const { user } = useAuth();
  const { cloudStatus, cloudError } = useProgress();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SETUP_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const authUrl = process.env.NEXT_PUBLIC_NHOST_AUTH_URL;

  return (
    <div className="app setupwrap">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1>Live progress setup</h1>
        <p>
          Nhost handles sign-in and the Postgres database. It stores each
          learner profile, their lesson stars and the live course catalogue, so
          lessons stay behind login and progress follows the learner across
          devices.
        </p>
      </div>

      <div className="card">
        <h2>Current status</h2>
        <ul className="statuslist">
          <li>
            <b>Nhost auth:</b>{" "}
            {authUrl ? <code>{authUrl}</code> : "not configured"}
          </li>
          <li>
            <b>Signed in:</b>{" "}
            {user ? user.email || user.id : "No - sign in to open the lessons"}
          </li>
          <li>
            <b>Live progress:</b>{" "}
            <span className={`status ${cloudStatus}`}>
              {cloudStatus === "guest" ? "signed out" : cloudStatus}
            </span>
          </li>
          {cloudError ? (
            <li>
              <b>Last error:</b> <code>{cloudError}</code>
            </li>
          ) : null}
        </ul>
        {!user ? (
          <p style={{ color: "var(--ink-soft)" }}>
            <Link href="/login">Sign in or create an account</Link> to open the
            lessons and save progress.
          </p>
        ) : null}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>1. Configure the server-only Nhost database</h2>
        <p>
          Add the Nhost Hasura URL and admin secret to <code>.env.local</code>{" "}
          as <code>NHOST_HASURA_URL</code> and{" "}
          <code>HASURA_GRAPHQL_ADMIN_SECRET</code> (or{" "}
          <code>NHOST_ADMIN_SECRET</code>). They must never be exposed with a{" "}
          <code>NEXT_PUBLIC_</code> prefix.
        </p>
        <pre className="sqlbox">
          {`NHOST_HASURA_URL=https://<subdomain>.hasura.<region>.nhost.run/console\nHASURA_GRAPHQL_ADMIN_SECRET=<server-only-secret>`}
        </pre>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          The app creates the tables automatically on the first API request.
          Optional local seed tooling lives in the ignored <code>_local/</code>{" "}
          folder (not part of the Vercel deployment). The equivalent SQL is
          below if you prefer to run it yourself.
        </p>
        <pre className="sqlbox">{SETUP_SQL}</pre>
        <div className="ctrls" style={{ justifyContent: "flex-start" }}>
          <button className="bigbtn green" onClick={copy}>
            {copied ? "Copied!" : "Copy SQL"}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>2. Set account roles</h2>
        <p>
          Add emails to <code>ADMIN_EMAILS</code>,{" "}
          <code>FACILITATOR_EMAILS</code> or <code>PARENT_EMAILS</code>{" "}
          (comma-separated). Admins manage users, learners, links and
          subscriptions; facilitators and parents only see the learners linked
          to them. Everyone else is a learner by default.
        </p>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>3. Test the connection</h2>
        <p>
          Sign in, play one activity, then return to this page. The topbar pill
          should read <b>Live</b> when progress is reaching the database.
        </p>
        <div className="footer-nav" style={{ justifyContent: "flex-start" }}>
          <Link className="iconbtn" href="/login">
            <Icon name="lock" size={20} />
            <span className="lbl">Go to sign in</span>
          </Link>
          <Link className="iconbtn" href="/">
            <Icon name="back" size={20} />
            <span className="lbl">Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
