"use client";

import { useState } from "react";
import { mockApprovals } from "@/lib/mock-data";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { AlertTriangle, ArrowUpRight, CheckCircle, CircleDollarSign, Clock3, Eye, ShieldCheck, XCircle, Search, ListChecks } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";

const RISK_CLASS: Record<string, string> = {
  Critical: "priority-critical", High: "priority-high",
  Elevated: "priority-medium", Medium: "priority-medium", Low: "priority-low",
};

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useLocalStorage("baraka:approvals", mockApprovals);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [queueFilter, setQueueFilter] = useState<"all" | "priority" | "standard">("all");
  const pending = approvals.filter((a) => a.status === "Pending");
  const processed = approvals.filter((a) => a.status !== "Pending");
  const pendingValue = pending.reduce((total, approval) => total + approval.amount, 0);
  const urgent = pending.filter((approval) => ["Critical", "High", "Elevated"].includes(approval.riskLevel));
  const priorityApproval = [...pending].sort((a, b) => b.amount - a.amount)[0];
  const visiblePending = pending.filter((approval) => { const matchesText = `${approval.reference} ${approval.type} ${approval.requestedBy}`.toLowerCase().includes(query.toLowerCase()); const isPriority = ["Critical", "High", "Elevated"].includes(approval.riskLevel); const matchesFilter = queueFilter === "all" || (queueFilter === "priority" ? isPriority : !isPriority); return matchesText && matchesFilter; });
  const updateApproval = (id: string, nextStatus: "Approved" | "Rejected") => {
    setApprovals((current) => current.map((approval) => approval.id === id ? { ...approval, status: nextStatus } : approval));
    setMessage(`Approval ${id} marked ${nextStatus.toLowerCase()}.`);
    window.setTimeout(() => setMessage(""), 3000);
  };

  return (
    <div className="approval-center">
      <div className="page-header">
        <div>
          <div className="eyebrow"><ShieldCheck size={13} /> Decision control</div>
          <h2 className="page-title">Approval center</h2>
        </div>
        <p className="page-description">Review the request, understand why it needs a decision, then approve or send it back.</p>
      </div>

      <div className="approval-summary-grid">
        <div className="approval-summary-featured"><span><ListChecks size={13} /> Waiting for your decision</span><strong>{pending.length} <small>requests</small></strong><p><Clock3 size={12} /> Review these before they can move forward</p></div>
        <div className="approval-summary-card"><span>Financial exposure</span><strong>{formatCurrency(pendingValue)}</strong><small><CircleDollarSign size={12} /> Pending value</small></div>
        <div className="approval-summary-card"><span>Priority reviews</span><strong>{urgent.length}</strong><small className="approval-warning"><AlertTriangle size={12} /> Risk needs a closer look</small></div>
        <div className="approval-summary-card"><span>Already processed</span><strong>{processed.length}</strong><small>Decisions completed</small></div>
      </div>

      <div className="approval-focus">
        <div className="approval-focus-icon"><AlertTriangle size={16} /></div>
        <div><span className="eyebrow">Recommended focus</span><strong>{priorityApproval ? `Review ${priorityApproval.reference} first` : "Your queue is clear"}</strong><p>{priorityApproval ? `${formatCurrency(priorityApproval.amount)} is awaiting a decision. Check the request details and supporting records before deciding.` : "There are no pending requests right now."}</p></div>
        <button className="btn btn-primary btn-sm" onClick={() => priorityApproval && document.getElementById(`approval-${priorityApproval.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}>Open priority <ArrowUpRight size={13} /></button>
      </div>

      <div className="approval-queue-heading"><div><div className="section-heading">Decision queue</div><p>Priority means higher risk. Open details before making a decision.</p></div><span>{visiblePending.length} requests shown</span></div>
      <section className="approval-queue-toolbar"><div className="approval-filter-tabs" role="group" aria-label="Filter approval requests"><button type="button" className={queueFilter === "all" ? "active" : ""} onClick={() => setQueueFilter("all")}>All <span>{pending.length}</span></button><button type="button" className={queueFilter === "priority" ? "active" : ""} onClick={() => setQueueFilter("priority")}>Priority <span>{urgent.length}</span></button><button type="button" className={queueFilter === "standard" ? "active" : ""} onClick={() => setQueueFilter("standard")}>Standard <span>{pending.length - urgent.length}</span></button></div><div className="search-bar approval-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search request, type, or requester" /></div></section>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request</th>
                <th>Requested by</th>
                <th>Amount</th>
                <th>Priority</th>
                <th>Submitted</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {visiblePending.map((apr) => (
                <tr id={`approval-${apr.id}`} key={apr.id}>
                  <td><div className="approval-request-cell"><strong>{apr.type}</strong><small>{apr.reference} · {apr.riskLevel === "Low" ? "Standard check" : "Supporting detail recommended"}</small></div></td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{apr.requestedBy}</td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(apr.amount)}</td>
                  <td>
                    <span className={`badge ${RISK_CLASS[apr.riskLevel] ?? "badge-muted"}`}>
                      {apr.riskLevel}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                    {formatDateTime(apr.submittedAt)}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setMessage(`Open the linked request details for ${apr.reference} before deciding.`)}><Eye size={12} /> Details</button>
                      <button className="btn btn-primary btn-sm" onClick={() => updateApproval(apr.id, "Approved")}><CheckCircle size={12} /> Approve</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => updateApproval(apr.id, "Rejected")}><XCircle size={12} /> Decline</button>
                    </div>
                  </td>
                </tr>
              ))}
              {visiblePending.length === 0 && <tr><td colSpan={6}><div className="approval-empty"><Search size={18} /><strong>No matching requests</strong><span>Adjust your search or filter.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      {message && <div className="toast" role="status">{message}<button onClick={() => setMessage("")}>Dismiss</button></div>}

      <div className="section-heading">Recently processed <span className="section-heading-note">{processed.length} decisions</span></div>
      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Type</th>
                <th>Requested By</th>
                <th>Amount</th>
                <th>Risk Level</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {processed.map((apr) => (
                <tr key={apr.id}>
                  <td>
                    <div style={{ fontFamily: "monospace", fontSize: 12 }}>{apr.reference}</div>
                  </td>
                  <td>{apr.type}</td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{apr.requestedBy}</td>
                  <td>{formatCurrency(apr.amount)}</td>
                  <td>
                    <span className={`badge ${RISK_CLASS[apr.riskLevel] ?? "badge-muted"}`}>
                      {apr.riskLevel}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${apr.status === "Approved" ? "badge-success" : "badge-danger"}`}>
                      {apr.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
