"use client";

import { ClipboardList, Clock3, Plus } from "lucide-react";
import ModulePage from "@/components/shared/ModulePage";
import { formatCurrency } from "@/lib/utils";

const requestRows = [
  { id: "PR-2026-00201", requester: "Mariam Al Zaabi", department: "Operations", amount: "AED 95,000", status: "Pending", date: "01 Sep 2026" },
  { id: "PR-2026-00200", requester: "Sara Al Rashidi", department: "Finance", amount: "AED 8,400", status: "Approved", date: "01 Sep 2026" },
  { id: "PR-2026-00199", requester: "Khalid Hassan", department: "Inventory", amount: "AED 42,500", status: "Approved", date: "31 Aug 2026" },
  { id: "PR-2026-00198", requester: "Ahmed Al Mansouri", department: "Procurement", amount: "AED 18,600", status: "Rejected", date: "30 Aug 2026" },
];

export default function Page() {
  return <div className="purchase-request-workspace">
    <header className="request-page-heading"><div><span className="request-eyebrow">PROCUREMENT · INTERNAL SPEND</span><h1>Purchase requests</h1><p>Ask for stock or services, then track who needs to review your request.</p></div><div className="request-heading-actions"><span className="request-cycle-note"><Clock3 size={14} /> Typical review: 1–2 days</span><button type="button" className="btn btn-primary btn-sm" onClick={() => window.dispatchEvent(new CustomEvent("baraka:module-action", { detail: { action: "create" } }))}><Plus size={13} /> New request</button></div></header>
    <section className="request-summary"><div className="request-summary-main"><span><ClipboardList size={14} /> Requests awaiting review</span><strong>8</strong><small>These requests need an approver before an order can be created.</small></div><div><span>Estimated value waiting</span><strong>{formatCurrency(684200)}</strong><small>Across pending requests</small></div><div><span>Approved this month</span><strong>32</strong><small>Ready for purchasing</small></div></section>
    <ModulePage title="Purchase Requests" description="Requests across your organization." actionLabel="New request" stats={[]} columns={[{ key: "id", label: "Request", mono: true }, { key: "requester", label: "Requested by" }, { key: "department", label: "Team" }, { key: "amount", label: "Estimated value", numeric: true }, { key: "status", label: "Status" }, { key: "date", label: "Submitted" }]} rows={requestRows} />
  </div>;
}
