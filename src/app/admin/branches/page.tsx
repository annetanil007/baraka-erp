"use client";

import { useState } from "react";
import { Building2, Plus } from "lucide-react";
import { mockBranches } from "@/lib/mock-data";
import { useLocalStorage } from "@/lib/useLocalStorage";

type Branch = (typeof mockBranches)[number];

export default function BranchesPage() {
  const [branches, setBranches] = useLocalStorage<Branch[]>("baraka:branches", mockBranches);
  const [dialog, setDialog] = useState<"create" | "edit" | "view" | null>(null);
  const [selected, setSelected] = useState<Branch | null>(null);
  const [notice, setNotice] = useState("");

  const openEdit = (branch: Branch) => {
    setSelected(branch);
    setDialog("edit");
  };

  const saveBranch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const location = String(form.get("location") || "").trim();
    const manager = String(form.get("manager") || "").trim();
    const employees = Number(form.get("employees"));
    if (!name || !location || !manager || !Number.isInteger(employees) || employees < 0 || employees > 100000) {
      setNotice("Enter a name, location, manager, and whole number of employees.");
      return;
    }
    if (branches.some((branch) => branch.name.toLowerCase() === name.toLowerCase() && branch.id !== selected?.id)) {
      setNotice("A branch with that name already exists.");
      return;
    }

    if (dialog === "create") {
      const branch: Branch = {
        id: "BR-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
        name,
        location,
        manager,
        employees,
        status: "Under Review",
      };
      setBranches((current) => [branch, ...current]);
      setNotice("Branch draft saved in this browser for review.");
    } else if (dialog === "edit" && selected) {
      setBranches((current) => current.map((branch) =>
        branch.id === selected.id ? { ...branch, name, location, manager, employees } : branch
      ));
      setNotice("Branch details saved in this browser.");
    }
    setDialog(null);
    setSelected(null);
  };

  const closeDialog = () => {
    setDialog(null);
    setSelected(null);
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2 className="page-title">Branches</h2>
          <p className="page-description">Organisation branches, locations and assigned managers.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => { setSelected(null); setDialog("create"); }}>
          <Plus size={13} /> Add branch
        </button>
      </div>

      {notice && <div className="toast" role="status">{notice}<button type="button" onClick={() => setNotice("")}>Dismiss</button></div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
        {branches.map((branch) => (
          <div key={branch.id} className="card">
            <div className="card-body">
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: "var(--radius-md)",
                  background: "var(--color-primary-light)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0,
                }}>
                  <Building2 size={18} style={{ color: "var(--color-primary)" }} />
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{branch.name}</div>
                  <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 2 }}>{branch.location}</div>
                </div>
                <span className={"badge " + (branch.status === "Active" ? "badge-success" : "badge-warning")} style={{ marginLeft: "auto" }}>
                  {branch.status}
                </span>
              </div>
              <div className="divider" />
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="eval-row"><span className="eval-label">Manager</span><span className="eval-value">{branch.manager}</span></div>
                <div className="eval-row"><span className="eval-label">Employees</span><span className="eval-value">{branch.employees}</span></div>
                <div className="eval-row"><span className="eval-label">Branch ID</span><span className="eval-value" style={{ fontFamily: "monospace", fontSize: 12 }}>{branch.id}</span></div>
              </div>
              <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(branch)}>Edit</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSelected(branch); setDialog("view"); }}>View details</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {dialog && (
        <div className="dialog-backdrop" role="presentation" onClick={closeDialog}>
          <div className="dialog" role="dialog" aria-modal="true" aria-label={dialog === "view" ? "Branch details" : dialog === "create" ? "Add branch" : "Edit branch"} onClick={(event) => event.stopPropagation()}>
            <div className="dialog-header">
              <div>
                <div className="card-title">{dialog === "view" ? selected?.name : dialog === "create" ? "Add branch" : "Edit branch"}</div>
                <div className="card-subtitle">{dialog === "view" ? "Branch workspace details" : "Save a browser-only branch record for review."}</div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={closeDialog}>Close</button>
            </div>
            {dialog === "view" && selected ? (
              <div className="dialog-body">
                <div className="eval-row"><span className="eval-label">Location</span><span className="eval-value">{selected.location}</span></div>
                <div className="eval-row"><span className="eval-label">Manager</span><span className="eval-value">{selected.manager}</span></div>
                <div className="eval-row"><span className="eval-label">Employees</span><span className="eval-value">{selected.employees}</span></div>
                <div className="eval-row"><span className="eval-label">Status</span><span className="eval-value">{selected.status}</span></div>
              </div>
            ) : (
              <form className="dialog-body" onSubmit={saveBranch}>
                <div className="form-group"><label className="form-label" htmlFor="branch-name">Branch name</label><input id="branch-name" name="name" className="form-input" defaultValue={selected?.name} required maxLength={100} autoFocus /></div>
                <div className="form-group"><label className="form-label" htmlFor="branch-location">Location</label><input id="branch-location" name="location" className="form-input" defaultValue={selected?.location} required maxLength={160} /></div>
                <div className="grid-2">
                  <div className="form-group"><label className="form-label" htmlFor="branch-manager">Manager</label><input id="branch-manager" name="manager" className="form-input" defaultValue={selected?.manager} required maxLength={120} /></div>
                  <div className="form-group"><label className="form-label" htmlFor="branch-employees">Employees</label><input id="branch-employees" name="employees" className="form-input" type="number" min="0" max="100000" step="1" defaultValue={selected?.employees ?? 0} required /></div>
                </div>
                <p className="form-help">Changes stay in this browser and do not change user access or branch permissions.</p>
                <div className="dialog-actions"><button type="button" className="btn btn-secondary" onClick={closeDialog}>Cancel</button><button type="submit" className="btn btn-primary">{dialog === "create" ? "Save branch draft" : "Save changes"}</button></div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
