"use client";

import { useMemo, useState } from "react";
import { mockExceptions } from "@/lib/mock-data";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";
import { Download, Search } from "lucide-react";

const PRIORITY_CLASS: Record<string, string> = {
  Critical: "priority-critical", High: "priority-high",
  Medium: "priority-medium", Low: "priority-low",
};
const STATUS_CLASS: Record<string, string> = {
  Open: "badge-danger", "Under Review": "badge-warning",
  Monitoring: "badge-info", Resolved: "badge-success", Closed: "badge-muted",
};

export default function ExceptionsPage() {
  const [priority, setPriority] = useState("All priorities");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => mockExceptions.filter((item) =>
    (priority === "All priorities" || item.priority === priority)
    && (item.id + " " + item.summary + " " + item.area + " " + item.assignedTo).toLowerCase().includes(query.toLowerCase())
  ), [priority, query]);

  const exportExceptions = () => {
    const rows = [
      ["Priority", "Exception ID", "Summary", "Area", "Status", "Assigned to", "Created"],
      ...visible.map((item) => [item.priority, item.id, item.summary, item.area, item.status, item.assignedTo, item.createdAt]),
    ];
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "baraka-exceptions-example.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h2 className="page-title">Exceptions</h2>
          <p className="page-description">Review workspace exceptions that may need follow-up.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={exportExceptions}>
          <Download size={13} /> Export visible rows
        </button>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { label: "Critical", count: mockExceptions.filter((item) => item.priority === "Critical").length, cls: "priority-critical" },
          { label: "High", count: mockExceptions.filter((item) => item.priority === "High").length, cls: "priority-high" },
          { label: "Medium", count: mockExceptions.filter((item) => item.priority === "Medium").length, cls: "priority-medium" },
          { label: "Low", count: mockExceptions.filter((item) => item.priority === "Low").length, cls: "priority-low" },
          { label: "Total", count: mockExceptions.length, cls: "badge-muted" },
        ].map((item) => (
          <div key={item.label} className="card" style={{ padding: "10px 18px", display: "flex", alignItems: "center", gap: 10 }}>
            <span className={"badge " + item.cls}>{item.count}</span>
            <span style={{ fontSize: 12.5, color: "var(--color-text-secondary)" }}>{item.label}</span>
          </div>
        ))}
      </div>

      <section className="po-toolbar" aria-label="Filter exceptions" style={{ marginBottom: 16 }}>
        <div className="search-bar po-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search exception, area, or assignee" aria-label="Search exceptions" /></div>
        <select className="form-input" aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
          <option>All priorities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
        </select>
        <span>{visible.length} exceptions</span>
      </section>

      <div className="card">
        <div className="table-container">
          <table className="data-table">
            <thead><tr><th>Priority</th><th>Exception ID</th><th>Summary</th><th>Area</th><th>Status</th><th>Assigned to</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td><span className={"badge " + (PRIORITY_CLASS[item.priority] ?? "badge-muted")}>{item.priority}</span></td>
                  <td><span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--color-text-secondary)" }}>{item.id}</span></td>
                  <td style={{ maxWidth: 300 }}><span className="truncate" title={item.summary}>{item.summary}</span></td>
                  <td><span className="tag">{item.area}</span></td>
                  <td><span className={"badge " + (STATUS_CLASS[item.status] ?? "badge-muted")}>{item.status}</span></td>
                  <td style={{ color: "var(--color-text-secondary)" }}>{item.assignedTo}</td>
                  <td style={{ color: "var(--color-text-muted)", fontSize: 12 }}>{formatDateTime(item.createdAt)}</td>
                  <td><Link href={"/control/exceptions/" + item.id} className="btn btn-secondary btn-sm">Review</Link></td>
                </tr>
              ))}
              {visible.length === 0 && <tr><td colSpan={8}><div className="empty-state"><strong>No matching exceptions</strong><p>Change the search or priority filter.</p></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
