"use client";

import { useState } from "react";
import { mockUsers } from "@/lib/mock-data";
import { formatDateTime } from "@/lib/utils";
import { UserPlus } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";

const USER_ROLES = [
  "Finance Manager",
  "Procurement Manager",
  "Inventory Manager",
  "Operations Employee",
  "Accountant",
] as const;

type WorkspaceUser = Omit<(typeof mockUsers)[number], "status" | "lastLogin"> & {
  status: "Active" | "Inactive" | "Draft";
  lastLogin: string;
};

const initialUsers: WorkspaceUser[] = mockUsers.map((user) => ({
  ...user,
  status: user.status as WorkspaceUser["status"],
}));

export default function UsersPage() {
  const [users, setUsers] = useLocalStorage<WorkspaceUser[]>("baraka:users", initialUsers);
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const selectedUser = users.find((user) => user.id === selectedId);

  const openCreate = () => {
    setSelectedId(null);
    setFormError("");
    setFormMessage("");
    setDialog("create");
  };

  const openEdit = (id: string) => {
    setSelectedId(id);
    setFormError("");
    setFormMessage("");
    setDialog("edit");
  };

  const toggleStatus = (id: string) => {
    setUsers((current) => current.map((user) => user.id === id
      ? { ...user, status: user.status === "Active" ? "Inactive" : "Active" }
      : user));
    setFormMessage("Directory status changed in this browser. Sign-in access was not changed.");
  };

  const saveUser = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const role = String(form.get("role") || "");

    if (!name || name.length > 120 || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Enter a name (up to 120 characters) and a valid work email.");
      return;
    }
    if (!USER_ROLES.includes(role as (typeof USER_ROLES)[number])) {
      setFormError("Choose one of the listed roles.");
      return;
    }
    if (users.some((user) => user.email.toLowerCase() === email && user.id !== selectedId)) {
      setFormError("That email is already in this browser’s directory.");
      return;
    }

    if (dialog === "create") {
      const id = `LOCAL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      setUsers((current) => [{ id, name, email, role, branch: "Not assigned", status: "Draft", lastLogin: "" }, ...current]);
      setFormMessage("User draft saved in this browser. No account, invitation, or access was created.");
    } else if (dialog === "edit" && selectedId) {
      setUsers((current) => current.map((user) => user.id === selectedId ? { ...user, name, email, role } : user));
      setFormMessage("Directory entry updated in this browser. Sign-in access was not changed.");
    }
    setDialog(null);
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2 className="page-title">User directory</h2>
          <p className="page-description">Review people, roles, and branch assignments in this workspace.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><UserPlus size={13} /> Add user draft</button>
      </div>

      <div className="alert-banner warning" role="note" style={{ marginBottom: 16 }}>
        Directory entries and changes are stored in this browser. This page does not invite users or change sign-in access.
      </div>

      {formMessage && <div className="alert-banner success" role="status" style={{ marginBottom: 16 }}>{formMessage}</div>}

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Branch</th>
                <th>Directory status</th>
                <th>Last login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 30, height: 30, borderRadius: "50%",
                        background: "var(--color-primary-light)",
                        color: "var(--color-primary)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 11, fontWeight: 700, flexShrink: 0,
                      }}>
                        {user.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{user.name}</div>
                        <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>{user.id}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{user.email}</td>
                  <td><span className="tag">{user.role}</span></td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{user.branch}</td>
                  <td><span className={`badge ${user.status === "Active" ? "badge-success" : "badge-muted"}`}>{user.status}</span></td>
                  <td style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{user.lastLogin ? formatDateTime(user.lastLogin) : "—"}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(user.id)}>Edit</button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Changes this browser directory only"
                        style={{ color: user.status === "Active" ? "var(--color-danger)" : "var(--color-success)" }}
                        onClick={() => toggleStatus(user.id)}
                      >
                        {user.status === "Active" ? "Mark inactive" : "Mark active"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={7}>No users in this directory yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {dialog && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setDialog(null)}>
          <form
            key={`${dialog}-${selectedId || "new"}`}
            className="dialog"
            role="dialog"
            aria-modal="true"
            onSubmit={saveUser}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dialog-header">
              <div>
                <div className="card-title">{dialog === "create" ? "Add user draft" : "Edit directory entry"}</div>
                <div className="card-subtitle">Save a local directory entry. This does not create a login or grant access.</div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(null)}>Close</button>
            </div>
            <div className="dialog-body">
              <div className="form-group">
                <label className="form-label" htmlFor="user-name">Full name</label>
                <input id="user-name" name="name" className="form-input" maxLength={120} defaultValue={selectedUser?.name} required autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-email">Work email</label>
                <input id="user-email" name="email" type="email" className="form-input" maxLength={254} defaultValue={selectedUser?.email} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-role">Role</label>
                <select id="user-role" name="role" className="form-input" defaultValue={selectedUser?.role || "Operations Employee"}>
                  {USER_ROLES.map((role) => <option key={role}>{role}</option>)}
                </select>
              </div>
              {formError && <div className="auth-error" role="alert">{formError}</div>}
              <div className="dialog-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setDialog(null)}>Cancel</button>
                <button className="btn btn-primary" type="submit">Save directory entry</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
