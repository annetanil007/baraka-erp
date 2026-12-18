"use client";

import { useState } from "react";
import { mockSalesOrders } from "@/lib/mock-data";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Plus, AlertCircle, BookOpen, Eye, CheckCircle, MessageSquare, Search, Clock3, CircleCheck, ShoppingBag } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import JournalEntryModal, { JournalLine } from "@/components/finance/JournalEntryModal";
import SmartOrderIngestionDrawer from "@/components/operations/SmartOrderIngestionDrawer";

const RISK_CLASS: Record<string, string> = {
  High: "priority-high", Medium: "priority-medium", Low: "priority-low",
};
const STATUS_CLASS: Record<string, string> = {
  Approved: "badge-success", "Under Review": "badge-warning",
  Pending: "badge-info", Rejected: "badge-danger",
};

export default function SalesPage() {
  const [orders, setOrders] = useLocalStorage("baraka:sales-orders", mockSalesOrders);
  const [dialog, setDialog] = useState<"create" | "view" | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<typeof mockSalesOrders[number] | null>(null);
  const [smartIngestOpen, setSmartIngestOpen] = useState(false);
  const [journalModal, setJournalModal] = useState<{ reference: string; lines: JournalLine[]; description: string } | null>(null);
  const [notification, setNotification] = useState("");
  const [query, setQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | "review" | "approved">("all");
  const visibleOrders = orders.filter((order) => { const matchesText = `${order.id} ${order.customer}`.toLowerCase().includes(query.toLowerCase()); const matchesFilter = orderFilter === "all" || (orderFilter === "review" ? order.status !== "Approved" : order.status === "Approved"); return matchesText && matchesFilter; });
  const orderTotal = orders.reduce((sum, order) => sum + order.amount, 0);

  const flagged = orders.filter((o) => o.riskLevel === "Medium" || o.riskLevel === "High");

  const saveOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const customer = String(form.get("customer") || "").trim();
    const amount = Number(form.get("amount"));
    const items = Number(form.get("items"));
    if (!customer || customer.length > 120 || !Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000 ||
      !Number.isInteger(items) || items < 1 || items > 1000) {
      setNotification("Enter a customer name, a positive amount, and an item count from 1 to 1,000.");
      return;
    }
    const newId = "DRAFT-SO-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const newOrder = {
      id: newId,
      customer,
      amount,
      items,
      status: "Under Review" as const,
      riskLevel: "Not assessed",
      createdAt: new Date().toISOString(),
    };
    setOrders((current) => [newOrder, ...current]);
    setDialog(null);
    setNotification("Sales order draft " + newId + " saved in this browser for review.");
  };

  const handleSmartOrderCreated = (order: { customer: string; amount: number; items: number }) => {
    const customer = order.customer.trim();
    if (!customer || customer.length > 120 || !Number.isFinite(order.amount) || order.amount <= 0 ||
      !Number.isInteger(order.items) || order.items < 1 || order.items > 1000) {
      setNotification("Check the customer, item count, and positive order total before saving.");
      return;
    }
    const newId = "DRAFT-RFQ-" + crypto.randomUUID().slice(0, 8).toUpperCase();
    const created = {
      id: newId,
      customer,
      amount: order.amount,
      items: order.items,
      status: "Under Review" as const,
      riskLevel: "Not assessed",
      createdAt: new Date().toISOString(),
    };
    setOrders((current) => [created, ...current]);
    setSmartIngestOpen(false);
    setNotification("Order draft " + newId + " saved in this browser. No stock, credit, or tax checks were run.");
  };

  const previewGL = (order: typeof mockSalesOrders[number]) => {
    const netRevenue = Math.round(order.amount / 1.05);
    const vatOutput = order.amount - netRevenue;
    const estimatedCOGS = Math.round(netRevenue * 0.65);

    setJournalModal({
      reference: order.id,
      description: `Sales revenue recognition and inventory cost derecognition for ${order.customer}`,
      lines: [
        { accountCode: "1200", accountName: "Accounts Receivable (Trade Debtors)", debit: order.amount, credit: 0 },
        { accountCode: "4010", accountName: "Sales Revenue (Standard Supplies)", debit: 0, credit: netRevenue },
        { accountCode: "2200", accountName: "VAT Output Tax Payable (5%)", debit: 0, credit: vatOutput },
        { accountCode: "5010", accountName: "Cost of Goods Sold (COGS)", debit: estimatedCOGS, credit: 0 },
        { accountCode: "1300", accountName: "Inventory Asset (Warehouse Dispatch)", debit: 0, credit: estimatedCOGS },
      ],
    });
  };

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 className="page-title">Sales orders</h2>
          <p className="page-description">
            Review sales orders and prepare drafts. This workspace does not run stock, credit, tax, or dispatch checks.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSmartIngestOpen(true)}
          >
            <MessageSquare size={13} style={{ color: "#25D366" }} /> WhatsApp / RFQ Ingest
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setDialog("create")}
          >
            <Plus size={13} /> New Order
          </button>
        </div>
      </div>

      {notification && (
        <div className="toast" role="status">
          <CheckCircle size={15} /> {notification}
          <button type="button" onClick={() => setNotification("")}>Dismiss</button>
        </div>
      )}

      {/* Flagged orders notice */}
      {flagged.length > 0 && (
        <div className="alert-banner warning" style={{ marginBottom: 20 }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <div>
            <strong>{flagged.length} sales orders require review.</strong> Some orders have an elevated risk flag. Open an order to review its details before taking action.
          </div>
        </div>
      )}

      <section className="sales-overview">
        <div className="sales-overview-main"><span><ShoppingBag size={14} /> Sales this period</span><strong>{formatCurrency(orderTotal)}</strong><small>Across {orders.length} orders in this workspace</small></div>
        <div><span><Clock3 size={14} /> Waiting for review</span><strong>{orders.filter((order) => order.status !== "Approved").length}</strong><small>Check order details before approval</small></div>
        <div><span><CircleCheck size={14} /> Approved</span><strong>{orders.filter((order) => order.status === "Approved").length}</strong><small>Orders marked approved</small></div>
      </section>
      <div className="sales-list-heading"><div><h3>Orders</h3><p>Find an order, understand its status, and choose the next step.</p></div></div>
      <section className="sales-toolbar"><div className="sales-filter-tabs" role="group" aria-label="Filter sales orders"><button type="button" className={orderFilter === "all" ? "active" : ""} onClick={() => setOrderFilter("all")}>All orders <span>{orders.length}</span></button><button type="button" className={orderFilter === "review" ? "active" : ""} onClick={() => setOrderFilter("review")}>Needs review <span>{orders.filter((order) => order.status !== "Approved").length}</span></button><button type="button" className={orderFilter === "approved" ? "active" : ""} onClick={() => setOrderFilter("approved")}>Approved <span>{orders.filter((order) => order.status === "Approved").length}</span></button></div><div className="search-bar sales-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customer or order number" /></div><span className="sales-count">{visibleOrders.length} orders</span></section>
      <div className="card sales-table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Order Value</th>
                <th>Status</th>
                <th>Risk</th>
                <th>Next step</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((o) => (
                <tr key={o.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600 }}>{o.id}</td>
                  <td><div className="sales-customer-cell"><strong>{o.customer}</strong><small>{o.items} item{o.items === 1 ? "" : "s"} · {formatDateTime(o.createdAt)}</small></div></td>
                  <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{formatCurrency(o.amount)}</td>
                    <td><span className={`badge ${STATUS_CLASS[o.status] ?? "badge-muted"}`}>{o.status}</span></td>
                  <td><span className={`badge ${RISK_CLASS[o.riskLevel] ?? "badge-muted"}`}>{o.riskLevel}</span></td>
                  <td><div className="sales-row-actions"><button type="button" className="btn btn-secondary btn-sm" onClick={() => { setSelectedOrder(o); setDialog("view"); }}><Eye size={12} /> {o.status === "Approved" ? "View order" : "Review order"}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => previewGL(o)} title="Open an illustrative accounting preview"><BookOpen size={12} /> Accounting</button></div></td>
                </tr>
              ))}
              {visibleOrders.length === 0 && <tr><td colSpan={6}><div className="sales-empty"><Search size={18} /><strong>No matching orders</strong><span>Try another search or filter.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Smart Order Ingestion Drawer */}
      {smartIngestOpen && (
        <SmartOrderIngestionDrawer
          onClose={() => setSmartIngestOpen(false)}
          onOrderCreated={handleSmartOrderCreated}
        />
      )}

      {/* Detail or Create Modal */}
      {dialog && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setDialog(null)}>
          {dialog === "create" ? (
            <form className="dialog" role="dialog" aria-modal="true" onSubmit={saveOrder} onClick={(e) => e.stopPropagation()}>
              <div className="dialog-header">
                <div>
                  <div className="card-title">New sales order draft</div>
                  <div className="card-subtitle">Add the customer and estimated total. Checks are not connected here.</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(null)}>Close</button>
              </div>
              <div className="dialog-body">
                <div className="form-group">
                  <label className="form-label" htmlFor="order-customer">Customer name</label>
                  <input id="order-customer" name="customer" className="form-input" placeholder="e.g. Falcon Industrial LLC" required autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="order-amount">Estimated order total (AED)</label>
                  <input id="order-amount" name="amount" className="form-input" type="number" min="0.01" max="1000000000" step="0.01" placeholder="0.00" required />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="order-items">Number of line items</label>
                  <input id="order-items" name="items" className="form-input" type="number" min="1" max="1000" step="1" placeholder="1" required />
                </div>
                <div className="dialog-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setDialog(null)}>Cancel</button>
                  <button className="btn btn-primary" type="submit">Save order draft</button>
                </div>
              </div>
            </form>
          ) : (
            <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
              <div className="dialog-header">
                <div>
                  <div className="card-title">Sales order details — {selectedOrder?.id}</div>
                  <div className="card-subtitle">Review the values saved in this browser. No business checks were run.</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(null)}>Close</button>
              </div>
              <div className="dialog-body">
                {selectedOrder && Object.entries(selectedOrder).map(([key, value]) => (
                  <div className="eval-row" key={key}>
                    <span className="eval-label">{key}</span>
                    <span className="eval-value">{key === "amount" ? formatCurrency(Number(value)) : String(value)}</span>
                  </div>
                ))}
                <div className="dialog-actions">
                  <button type="button" className="btn btn-primary" onClick={() => setDialog(null)}>Close</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* General Ledger Impact Modal */}
      {journalModal && (
        <JournalEntryModal
          reference={journalModal.reference}
          entityType="Commercial Sales Order"
          description={journalModal.description}
          lines={journalModal.lines}
          onClose={() => setJournalModal(null)}
          onPost={() => {
            setNotification(`Illustrative journal preview confirmed for ${journalModal.reference}; no ledger was changed.`);
          }}
        />
      )}
    </div>
  );
}
