"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import { useAuth } from "./AuthProvider";
import { apiFetch } from "@/lib/api";
import { ROLE_LABELS, PROFILE_ROLES, type ProfileRole } from "@/lib/roles";
import type {
  AdminInvite,
  AdminLearner,
  AdminOverview,
  AdminUser,
} from "@/lib/adminTypes";

const GRADES = ["Grade R", "Grade 1", "Grade 2", "Grade 3"];
const PLANS = ["free", "family", "school"];
const STATUSES = ["active", "trial", "past_due", "cancelled"];

interface AddForm {
  displayName: string;
  email: string;
  grade: string;
  parentIds: string[];
  facilitatorIds: string[];
  plan: string;
  status: string;
  expiresAt: string;
  notes: string;
}

interface EditForm {
  displayName: string;
  grade: string;
  isActive: boolean;
  parentIds: string[];
  facilitatorIds: string[];
  plan: string;
  status: string;
  expiresAt: string;
  notes: string;
}

const EMPTY_ADD_FORM: AddForm = {
  displayName: "",
  email: "",
  grade: "Grade R",
  parentIds: [],
  facilitatorIds: [],
  plan: "family",
  status: "active",
  expiresAt: "",
  notes: "",
};

function statusColor(status: string): string {
  switch (status) {
    case "active":
      return "#22a06b";
    case "trial":
      return "#4ba3e3";
    case "past_due":
      return "#f59f0a";
    case "cancelled":
      return "#e8443f";
    default:
      return "#9aa3b2";
  }
}

function namesFor(ids: string[], users: AdminUser[]): string {
  if (!ids.length) return "None";
  return ids
    .map((id) => {
      const user = users.find((item) => item.userId === id);
      return user?.displayName || user?.email || id.slice(0, 8);
    })
    .join(", ");
}

function multiValues(event: React.ChangeEvent<HTMLSelectElement>): string[] {
  return Array.from(event.target.selectedOptions, (option) => option.value);
}

function UserRow({
  user,
  isSelf,
  onSaved,
  onError,
}: {
  user: AdminUser;
  isSelf: boolean;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const [role, setRole] = useState<ProfileRole>(user.role);
  const [active, setActive] = useState(user.isActive);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRole(user.role);
    setActive(user.isActive);
  }, [user.role, user.isActive]);

  const save = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/admin/users/${user.userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role, isActive: active }),
      });
      onSaved();
    } catch (error) {
      onError(
        error instanceof Error ? error.message : "Could not update the user."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr>
      <td data-label="Name">
        <b>{user.displayName}</b>
        {isSelf ? (
          <span style={{ color: "var(--ink-soft)", fontSize: "0.78rem" }}>
            {" "}
            (you)
          </span>
        ) : null}
      </td>
      <td data-label="Email">{user.email}</td>
      <td data-label="Role">
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as ProfileRole)}
          disabled={isSelf}
          style={{ padding: "6px 8px", borderRadius: 8 }}
        >
          {PROFILE_ROLES.map((item) => (
            <option key={item} value={item}>
              {ROLE_LABELS[item]}
            </option>
          ))}
        </select>
      </td>
      <td data-label="Grade">{user.grade || "-"}</td>
      <td data-label="Status">
        <label style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            disabled={isSelf}
          />
          {active ? "Active" : "Disabled"}
        </label>
      </td>
      <td data-label="Last seen">
        {user.lastSeenAt
          ? new Date(user.lastSeenAt).toLocaleString()
          : "Never"}
      </td>
      <td data-label="Save">
        <button
          className="iconbtn"
          onClick={() => void save()}
          disabled={busy || (isSelf && (role !== "admin" || !active))}
        >
          <span className="lbl">{busy ? "Saving..." : "Save"}</span>
        </button>
      </td>
    </tr>
  );
}

export function AdminView() {
  const router = useRouter();
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [addForm, setAddForm] = useState<AddForm>(EMPTY_ADD_FORM);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<AdminLearner | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiFetch<AdminOverview>("/api/admin/overview");
      setOverview(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load the admin data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const parents = useMemo(
    () => (overview?.users ?? []).filter((item) => item.role === "parent"),
    [overview]
  );
  const facilitators = useMemo(
    () => (overview?.users ?? []).filter((item) => item.role === "facilitator"),
    [overview]
  );
  const learners = overview?.learners ?? [];
  const users = overview?.users ?? [];
  const invites = overview?.invites ?? [];

  const submitAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setAdding(true);
    try {
      const data = await apiFetch<{
        result:
          | { kind: "invite"; invite: AdminInvite }
          | { kind: "linked"; learnerId: string };
      }>("/api/admin/learners", {
        method: "POST",
        body: JSON.stringify({
          displayName: addForm.displayName,
          email: addForm.email,
          grade: addForm.grade,
          parentIds: addForm.parentIds,
          facilitatorIds: addForm.facilitatorIds,
          plan: addForm.plan,
          status: addForm.status,
          expiresAt: addForm.expiresAt || null,
          notes: addForm.notes,
        }),
      });
      if (data.result.kind === "linked") {
        setNotice(
          "That email already belongs to a learner. Their profile, links and subscription were updated."
        );
      } else {
        setNotice(
          "Learner invitation created. When the learner signs up with that email and verifies it, the account is linked automatically."
        );
      }
      setAddForm(EMPTY_ADD_FORM);
      await loadOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not add the learner."
      );
    } finally {
      setAdding(false);
    }
  };

  const openEdit = (learner: AdminLearner) => {
    setEditing(learner);
    setEditForm({
      displayName: learner.displayName,
      grade: learner.grade || "Grade R",
      isActive: learner.isActive,
      parentIds: learner.parents.map((parent) => parent.userId),
      facilitatorIds: learner.facilitators.map(
        (facilitator) => facilitator.userId
      ),
      plan: learner.subscription?.plan ?? "free",
      status: learner.subscription?.status ?? "active",
      expiresAt: learner.subscription?.expiresAt ?? "",
      notes: learner.subscription?.notes ?? "",
    });
    setNotice(null);
    setError(null);
  };

  const submitEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || !editForm) return;
    setSavingEdit(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/admin/learners/${editing.userId}`, {
        method: "PATCH",
        body: JSON.stringify(editForm),
      });
      setNotice(`${editing.displayName}'s learner record was updated.`);
      setEditing(null);
      setEditForm(null);
      await loadOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update the learner."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const cancelInvite = async (invite: AdminInvite) => {
    if (!window.confirm(`Cancel the invitation for ${invite.email}?`)) return;
    try {
      await apiFetch(`/api/admin/invites/${invite.id}`, { method: "DELETE" });
      setNotice(`Invitation for ${invite.email} cancelled.`);
      await loadOverview();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not cancel the invitation."
      );
    }
  };

  if (loading && !overview) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <p>Loading the LMS administration dashboard...</p>
        </div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="app authwrap">
        <div className="card authcard">
          <h1>Admin dashboard unavailable</h1>
          <p className="authlead">{error || "Please try again."}</p>
          <button className="bigbtn green" onClick={() => void loadOverview()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const stats = overview.stats;

  return (
    <div className="app">
      <div className="hero" style={{ paddingBottom: 0 }}>
        <h1>LMS Administration</h1>
        <p>
          Signed in as <b>{user?.displayName || user?.email}</b>. Manage all
          users, learners, parent/facilitator links and subscriptions. Learners
          can only see their own lessons; parents and facilitators are scoped to
          their own children or assigned learners.
        </p>
      </div>

      {error ? <p className="authalert error">{error}</p> : null}
      {notice ? <p className="authalert ok">{notice}</p> : null}

      <div className="panelgrid">
        <div className="card statcard">
          <div className="num">{stats.users}</div>
          <div className="lab">Users</div>
        </div>
        <div className="card statcard">
          <div className="num">{stats.learners}</div>
          <div className="lab">Learners</div>
        </div>
        <div className="card statcard">
          <div className="num">{stats.parents}</div>
          <div className="lab">Parents</div>
        </div>
        <div className="card statcard">
          <div className="num">{stats.facilitators}</div>
          <div className="lab">Facilitators</div>
        </div>
        <div className="card statcard">
          <div className="num">{stats.activeSubscriptions}</div>
          <div className="lab">Active subscriptions</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Add a learner</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          Enter the learner&apos;s email. If the email already belongs to a
          learner, the links and subscription are updated immediately.
          Otherwise a pending invitation is created and the learner claims it
          when they sign up and verify their email.
        </p>
        <form onSubmit={submitAdd}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
            }}
          >
            <label className="field">
              <span>Learner name</span>
              <input
                value={addForm.displayName}
                onChange={(event) =>
                  setAddForm((form) => ({
                    ...form,
                    displayName: event.target.value,
                  }))
                }
                placeholder="Thabo Mokoena"
                maxLength={80}
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                value={addForm.email}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, email: event.target.value }))
                }
                placeholder="learner@example.com"
                required
              />
            </label>
            <label className="field">
              <span>Grade</span>
              <select
                value={addForm.grade}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, grade: event.target.value }))
                }
              >
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subscription plan</span>
              <select
                value={addForm.plan}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, plan: event.target.value }))
                }
              >
                {PLANS.map((plan) => (
                  <option key={plan} value={plan}>
                    {plan}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subscription status</span>
              <select
                value={addForm.status}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, status: event.target.value }))
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subscription expires (optional)</span>
              <input
                type="date"
                value={addForm.expiresAt}
                onChange={(event) =>
                  setAddForm((form) => ({
                    ...form,
                    expiresAt: event.target.value,
                  }))
                }
              />
            </label>
            <label className="field">
              <span>Parents / guardians</span>
              <select
                multiple
                size={4}
                value={addForm.parentIds}
                onChange={(event) =>
                  setAddForm((form) => ({
                    ...form,
                    parentIds: multiValues(event),
                  }))
                }
              >
                {parents.map((parent) => (
                  <option key={parent.userId} value={parent.userId}>
                    {parent.displayName} ({parent.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Facilitators</span>
              <select
                multiple
                size={4}
                value={addForm.facilitatorIds}
                onChange={(event) =>
                  setAddForm((form) => ({
                    ...form,
                    facilitatorIds: multiValues(event),
                  }))
                }
              >
                {facilitators.map((facilitator) => (
                  <option key={facilitator.userId} value={facilitator.userId}>
                    {facilitator.displayName} ({facilitator.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subscription notes</span>
              <input
                value={addForm.notes}
                onChange={(event) =>
                  setAddForm((form) => ({ ...form, notes: event.target.value }))
                }
                placeholder="Payment reference or note"
                maxLength={1000}
              />
            </label>
          </div>
          <div style={{ marginTop: 12 }}>
            <button
              className="bigbtn green"
              type="submit"
              disabled={adding}
            >
              <Icon name="plus" size={22} />{" "}
              {adding ? "Adding..." : "Add learner"}
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Pending invitations</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          A learner claims an invitation automatically when they sign up with
          the same email and verify it. Claimed invitations remain visible for
          audit.
        </p>
        {invites.length === 0 ? (
          <p style={{ color: "var(--ink-soft)" }}>No invitations yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="rubric">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Email</th>
                  <th>Grade</th>
                  <th>Parents</th>
                  <th>Facilitators</th>
                  <th>Subscription</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {invites.map((invite) => (
                  <tr key={invite.id}>
                    <td data-label="Learner">
                      <b>{invite.displayName}</b>
                    </td>
                    <td data-label="Email">{invite.email}</td>
                    <td data-label="Grade">{invite.grade || "-"}</td>
                    <td data-label="Parents">
                      {namesFor(invite.parentIds, users)}
                    </td>
                    <td data-label="Facilitators">
                      {namesFor(invite.facilitatorIds, users)}
                    </td>
                    <td data-label="Subscription">
                      <span
                        className="levelpill"
                        style={{
                          background: statusColor(invite.subscriptionStatus),
                        }}
                      >
                        {invite.subscriptionPlan} /{" "}
                        {invite.subscriptionStatus}
                      </span>
                    </td>
                    <td data-label="Created">
                      {new Date(invite.createdAt).toLocaleDateString()}
                    </td>
                    <td data-label="Action">
                      {invite.claimedAt ? (
                        <span style={{ color: "var(--green)", fontWeight: 700 }}>
                          Claimed
                        </span>
                      ) : (
                        <button
                          className="iconbtn"
                          onClick={() => void cancelInvite(invite)}
                        >
                          <span className="lbl">Cancel</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>All users</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          Change a user&apos;s role or disable access. You cannot demote or
          disable your own administrator account.
        </p>
        <div style={{ overflowX: "auto" }}>
          <table className="rubric">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Grade</th>
                <th>Status</th>
                <th>Last seen</th>
                <th>Save</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item) => (
                <UserRow
                  key={item.userId}
                  user={item}
                  isSelf={item.userId === user?.id}
                  onSaved={() => {
                    setNotice(`${item.displayName}'s account was updated.`);
                    void loadOverview();
                  }}
                  onError={setError}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Learners and subscriptions</h2>
        <p style={{ color: "var(--ink-soft)", fontSize: "0.9rem" }}>
          Assign parents and facilitators, and manage each learner&apos;s
          subscription. Parents and facilitators only see the learners linked
          here.
        </p>

        {editing && editForm ? (
          <form
            onSubmit={submitEdit}
            style={{
              background: "#fff7ec",
              border: "2px solid #ece5d8",
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
            }}
          >
            <h3 style={{ marginTop: 0 }}>
              Edit {editing.displayName}&apos;s learner record
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              <label className="field">
                <span>Display name</span>
                <input
                  value={editForm.displayName}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form
                        ? { ...form, displayName: event.target.value }
                        : form
                    )
                  }
                  maxLength={80}
                />
              </label>
              <label className="field">
                <span>Grade</span>
                <select
                  value={editForm.grade}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form ? { ...form, grade: event.target.value } : form
                    )
                  }
                >
                  {GRADES.map((grade) => (
                    <option key={grade} value={grade}>
                      {grade}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field">
                <span>Account status</span>
                <label
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={editForm.isActive}
                    onChange={(event) =>
                      setEditForm((form) =>
                        form
                          ? { ...form, isActive: event.target.checked }
                          : form
                      )
                    }
                  />
                  Active
                </label>
              </div>
              <label className="field">
                <span>Subscription plan</span>
                <select
                  value={editForm.plan}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form ? { ...form, plan: event.target.value } : form
                    )
                  }
                >
                  {PLANS.map((plan) => (
                    <option key={plan} value={plan}>
                      {plan}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Subscription status</span>
                <select
                  value={editForm.status}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form ? { ...form, status: event.target.value } : form
                    )
                  }
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Expires (optional)</span>
                <input
                  type="date"
                  value={editForm.expiresAt}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form ? { ...form, expiresAt: event.target.value } : form
                    )
                  }
                />
              </label>
              <label className="field">
                <span>Parents / guardians</span>
                <select
                  multiple
                  size={4}
                  value={editForm.parentIds}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form
                        ? { ...form, parentIds: multiValues(event) }
                        : form
                    )
                  }
                >
                  {parents.map((parent) => (
                    <option key={parent.userId} value={parent.userId}>
                      {parent.displayName} ({parent.email})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Facilitators</span>
                <select
                  multiple
                  size={4}
                  value={editForm.facilitatorIds}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form
                        ? { ...form, facilitatorIds: multiValues(event) }
                        : form
                    )
                  }
                >
                  {facilitators.map((facilitator) => (
                    <option
                      key={facilitator.userId}
                      value={facilitator.userId}
                    >
                      {facilitator.displayName} ({facilitator.email})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Subscription notes</span>
                <input
                  value={editForm.notes}
                  onChange={(event) =>
                    setEditForm((form) =>
                      form ? { ...form, notes: event.target.value } : form
                    )
                  }
                  maxLength={1000}
                />
              </label>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
              <button
                className="bigbtn green"
                type="submit"
                disabled={savingEdit}
              >
                {savingEdit ? "Saving..." : "Save learner"}
              </button>
              <button
                className="iconbtn"
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditForm(null);
                }}
              >
                <span className="lbl">Cancel</span>
              </button>
            </div>
          </form>
        ) : null}

        {learners.length === 0 ? (
          <p style={{ color: "var(--ink-soft)" }}>No learners yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="rubric">
              <thead>
                <tr>
                  <th>Learner</th>
                  <th>Grade</th>
                  <th>Parents</th>
                  <th>Facilitators</th>
                  <th>Subscription</th>
                  <th>Progress</th>
                  <th>Status</th>
                  <th>Edit</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((learner) => (
                  <tr key={learner.userId}>
                    <td data-label="Learner">
                      <b>{learner.displayName}</b>
                      <div
                        style={{
                          color: "var(--ink-soft)",
                          fontSize: "0.78rem",
                        }}
                      >
                        {learner.email}
                      </div>
                    </td>
                    <td data-label="Grade">{learner.grade || "-"}</td>
                    <td data-label="Parents">
                      {learner.parents.length
                        ? learner.parents
                            .map((parent) => parent.displayName)
                            .join(", ")
                        : "None"}
                    </td>
                    <td data-label="Facilitators">
                      {learner.facilitators.length
                        ? learner.facilitators
                            .map((facilitator) => facilitator.displayName)
                            .join(", ")
                        : "None"}
                    </td>
                    <td data-label="Subscription">
                      {learner.subscription ? (
                        <span
                          className="levelpill"
                          style={{
                            background: statusColor(
                              learner.subscription.status
                            ),
                          }}
                        >
                          {learner.subscription.plan} /{" "}
                          {learner.subscription.status}
                        </span>
                      ) : (
                        "None"
                      )}
                    </td>
                    <td data-label="Progress">
                      {learner.completed} activities / {learner.stars} stars
                    </td>
                    <td data-label="Status">
                      {learner.isActive ? "Active" : "Disabled"}
                    </td>
                    <td data-label="Edit">
                      <button
                        className="iconbtn"
                        onClick={() => openEdit(learner)}
                      >
                        <span className="lbl">Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="footer-nav">
        <button className="iconbtn" onClick={() => router.push("/")}>
          <Icon name="back" size={22} />
          <span className="lbl">Home</span>
        </button>
      </div>
    </div>
  );
}
