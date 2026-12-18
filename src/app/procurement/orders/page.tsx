"use client";

import { useState } from "react";
import { mockPurchaseOrders } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";
import { Plus, Send, CheckCircle, Eye, Search, PackageCheck, AlertTriangle } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import TransactionDispatchModal, { DispatchParty } from "@/components/operations/TransactionDispatchModal";
import { defaultWhatsAppDirectory } from "@/lib/whatsapp-directory";

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useLocalStorage("baraka:purchase-orders", mockPurchaseOrders);
  const [dialog, setDialog] = useState<"create" | "view" | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<typeof mockPurchaseOrders[number] | null>(null);
  const [dispatchModal, setDispatchModal] = useState<{ reference: string; parties: DispatchParty[] } | null>(null);
  const [notification, setNotification] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All orders");
  const filteredOrders = orders.filter((po) => `${po.id} ${po.supplier}`.toLowerCase().includes(query.toLowerCase()) && (statusFilter === "All orders" || po.status === statusFilter));
  const totalOpenValue = orders.filter((po) => po.status !== "Approved").reduce((sum, po) => sum + po.amount, 0);
  const needsAttention = orders.filter((po) => po.status === "Under Review" || po.status === "Restricted").length;

  const preparePODrafts = (po: typeof mockPurchaseOrders[number]) => {
    const supplierContact = defaultWhatsAppDirectory.find(
      (contact) => contact.name.toLowerCase().includes(po.supplier.toLowerCase())
    ) || { phone: "", email: "" };
    const warehouseContact = defaultWhatsAppDirectory.find((contact) => contact.type === "Branch")
      || { phone: "", email: "" };
    const parties: DispatchParty[] = [
      {
        role: "Vendor",
        name: po.supplier,
        phone: supplierContact.phone,
        email: supplierContact.email,
        whatsAppText: [
          "PURCHASE ORDER DRAFT — REVIEW BEFORE USE",
          "",
          "Draft reference: " + po.id,
          "Supplier: " + po.supplier,
          "Example amount: AED " + po.amount.toLocaleString(),
          "Example quantity: " + po.orderedQty + " units",
          "",
          "Confirm the approved order, prices, quantities, tax details, delivery address, and payment terms before sending.",
        ].join("\n"),
        emailSubject: "Purchase order draft for " + po.id,
        emailBody: [
          "PURCHASE ORDER DRAFT — NOT AN AUTHORIZATION",
          "",
          "Supplier: " + po.supplier,
          "Reference: " + po.id,
          "Example amount: AED " + po.amount.toLocaleString(),
          "Example quantity: " + po.orderedQty + " units",
          "",
          "Confirm all commercial terms, delivery details, tax registration information, and approval before issuing an order.",
        ].join("\n"),
      },
      {
        role: "Branch Manager",
        name: "Receiving team",
        phone: warehouseContact.phone,
        email: warehouseContact.email,
        whatsAppText: [
          "RECEIVING NOTICE DRAFT — REVIEW BEFORE USE",
          "",
          "Draft order: " + po.id,
          "Supplier: " + po.supplier,
          "Example quantity: " + po.orderedQty + " units",
          "",
          "Confirm an approved purchase order and delivery schedule before preparing for receipt.",
        ].join("\n"),
        emailSubject: "Receiving notice draft for " + po.id,
        emailBody: [
          "RECEIVING NOTICE DRAFT — NOT A SHIPPING INSTRUCTION",
          "",
          "Draft order: " + po.id,
          "Supplier: " + po.supplier,
          "Example quantity: " + po.orderedQty + " units",
          "",
          "Confirm order approval, receiving location, delivery date, and quantities before acting.",
        ].join("\n"),
      },
    ];
    setDispatchModal({ reference: po.id, parties });
    setNotification("Drafts prepared for " + po.id + ". No message was sent or order authorized.");
  };

  const createDraftOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const supplier = String(form.get("supplier") || "").trim();
    const amount = Number(form.get("amount"));
    const orderedQty = Number(form.get("quantity"));
    if (!supplier || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(orderedQty) || orderedQty <= 0) {
      setNotification("Enter a supplier, a positive amount, and a whole number of units.");
      return;
    }
    const draft: (typeof mockPurchaseOrders)[number] = {
      id: "DRAFT-PO-" + String(Date.now()).slice(-6),
      supplier,
      amount,
      items: 1,
      status: "Under Review",
      riskLevel: "Low",
      createdAt: new Date().toISOString(),
      orderedQty,
      receivedQty: 0,
      invoicedQty: 0,
    };
    setOrders((current) => [draft, ...current]);
    setDialog(null);
    setNotification("Purchase order draft saved in this browser. It is not authorized or sent.");
  };

  return (
    <div>
      <div className="page-header module-header">
        <div>
          <span className="po-eyebrow">PROCUREMENT</span><h2 className="page-title">Purchase orders</h2><p className="page-description">Track what was ordered, what has arrived, and which invoices are ready to check.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setDialog("create")}>
          <Plus size={13} /> Create purchase order
        </button>
      </div>

      {notification && !dispatchModal && (
        <div className="toast" role="status">
          <CheckCircle size={15} /> {notification}
          <button type="button" onClick={() => setNotification("")}>Dismiss</button>
        </div>
      )}

      <section className="po-overview">
        <div className="po-overview-main"><span>Open order value</span><strong>{formatCurrency(totalOpenValue)}</strong><small>Orders awaiting completion or review</small></div>
        <div className="po-overview-stat"><span>Active orders</span><strong>{orders.filter((po) => po.status !== "Approved" && po.status !== "Restricted").length}</strong><small>In progress with suppliers</small></div>
        <div className="po-overview-stat po-attention"><span><AlertTriangle size={13} /> Needs attention</span><strong>{needsAttention}</strong><small>Review before moving forward</small></div>
        <div className="po-overview-stat"><span><PackageCheck size={13} /> Received in full</span><strong>{orders.filter((po) => po.receivedQty >= po.orderedQty).length}</strong><small>Goods received against order</small></div>
      </section>
      <div className="po-list-heading"><div><h3>All purchase orders</h3><p>Each row shows order, receipt, and invoice progress.</p></div></div>
      <section className="po-toolbar"><div className="search-bar po-search"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by supplier or order number" /></div><select className="form-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter purchase orders"><option>All orders</option>{Array.from(new Set(orders.map((po) => po.status))).map((value) => <option key={value}>{value}</option>)}</select><span>{filteredOrders.length} orders</span></section>
      <div className="card po-table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Supplier / Vendor</th>
                <th style={{ textAlign: "right" }}>Contract Amount</th>
                <th>Receipt progress</th><th>Invoice check</th><th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((po) => (
                <tr key={po.id}>
                  <td style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600 }}>{po.id}</td>
                  <td style={{ fontWeight: 600 }}>{po.supplier}</td>
                  <td style={{ textAlign: "right", fontFamily: "monospace", fontWeight: 600 }}>
                    {formatCurrency(po.amount)}
                  </td>
                  <td><div className="po-progress-label"><strong>{po.receivedQty} of {po.orderedQty}</strong><span>{po.receivedQty >= po.orderedQty ? "All items received" : `${po.orderedQty - po.receivedQty} still expected`}</span></div><div className="po-progress"><i style={{ width: `${Math.min(100, po.orderedQty ? po.receivedQty / po.orderedQty * 100 : 0)}%` }} /></div></td>
                  <td><span className={`badge ${po.invoicedQty > po.receivedQty ? "badge-warning" : "badge-muted"}`}>{po.invoicedQty > po.receivedQty ? "Check quantity" : `${po.invoicedQty} invoiced`}</span></td>
                  <td><span className={`badge ${po.status === "Approved" ? "badge-success" : po.status === "Restricted" ? "badge-danger" : "badge-warning"}`}>{po.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ background: "#25D366", color: "#fff", border: "none" }}
                        onClick={() => preparePODrafts(po)}
                        title="Prepare editable WhatsApp and email drafts; nothing is sent automatically"
                      >
                        <Send size={11} /> Message draft
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setSelectedOrder(po); setDialog("view"); }}
                      >
                        <Eye size={12} /> View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && <tr><td colSpan={7}><div className="po-empty"><Search size={18} /><strong>No matching purchase orders</strong><span>Try another search or status.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-Channel Formal Dispatch Modal */}
      {dispatchModal && (
        <TransactionDispatchModal
          transactionType="Purchase Order"
          reference={dispatchModal.reference}
          parties={dispatchModal.parties}
          onClose={() => setDispatchModal(null)}
          onDispatched={() => {
            setNotification(`Draft review completed for ${dispatchModal.reference}. No message was sent.`);
            setDispatchModal(null);
          }}
        />
      )}

      {dialog === "create" && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setDialog(null)}>
          <form className="dialog" role="dialog" aria-modal="true" aria-label="Create purchase order draft" onSubmit={createDraftOrder} onClick={(event) => event.stopPropagation()}>
            <div className="dialog-header">
              <div>
                <div className="card-title">New purchase order draft</div>
                <div className="card-subtitle">Add the basic details for review.</div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(null)} aria-label="Close">Close</button>
            </div>
            <div className="dialog-body">
              <div className="form-group"><label className="form-label" htmlFor="po-supplier">Supplier</label><input id="po-supplier" name="supplier" className="form-input" required maxLength={120} autoFocus /></div>
              <div className="grid-2">
                <div className="form-group"><label className="form-label" htmlFor="po-amount">Estimated amount (AED)</label><input id="po-amount" name="amount" className="form-input" type="number" min="0.01" step="0.01" required /></div>
                <div className="form-group"><label className="form-label" htmlFor="po-quantity">Units</label><input id="po-quantity" name="quantity" className="form-input" type="number" min="1" step="1" required /></div>
              </div>
              <p className="form-help">This saves a browser-only draft. It does not authorize or transmit an order.</p>
              <div className="dialog-actions"><button type="button" className="btn btn-secondary" onClick={() => setDialog(null)}>Cancel</button><button type="submit" className="btn btn-primary">Save draft</button></div>
            </div>
          </form>
        </div>
      )}

      {/* View Details */}
      {dialog === "view" && selectedOrder && (
        <div className="dialog-backdrop" role="presentation" onClick={() => setDialog(null)}>
          <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="dialog-header">
              <div>
                <div className="card-title">Purchase Order Details — {selectedOrder.id}</div>
                <div className="card-subtitle">Contract commitments and fulfillment records</div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDialog(null)}>Close</button>
            </div>
            <div className="dialog-body">
              {Object.entries(selectedOrder).map(([key, value]) => (
                <div className="eval-row" key={key}>
                  <span className="eval-label">{key}</span>
                  <span className="eval-value">{key === "amount" ? formatCurrency(Number(value)) : String(value)}</span>
                </div>
              ))}
              <div className="dialog-actions">
                <button type="button" className="btn btn-primary" onClick={() => setDialog(null)}>Done</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
